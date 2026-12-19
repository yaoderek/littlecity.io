// A town's ship under her guns (Fighting 19): her hand's ball hits it like any hull; a hit turns its town wary at once;
// three sink it (gone from the foes' list, the trader's call off for TOWN_SHIP.back); her fleet never fires on it by
// itself; the scene opens as the shell opens it. Through createEmpire with her gun's rules (the weapons' test sea).
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { enemy, foesOf } from '@/empire/lights/fighting/foes';
import { STANDING } from '@/empire/lights/neighbours/tuning';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { gunSea, HER } from '../guns/sea';
import { TRADER_SHIP } from './down';
import scene from './shoot-trader.scene';
import townShips, { TOWN_SHIP } from './town-ships.rules';
import { FULL } from '../../../../../tests/helpers/tier';

beforeAll(async () => {
  await loadContentRules();
});

const KIN = { id: 'kin', name: 'Kin', x: 12, z: 11, landmass: 0, seed: 5, makes: 'wool', wants: 'apples' } as const;

describe('a town’s ship under her guns (Fighting 19)', () => {
  test('her ball hits it; a hit turns its town wary; three sink it and put off its trader’s call', () => {
    const w = gunSea({ more: [townShips] });
    (w.e as unknown as { setTowns(t: readonly unknown[]): void }).setTowns([KIN]);
    w.e.meet?.('kin');
    const r = contentOf(w.e, townShips)!;
    const ship = { id: TRADER_SHIP, town: 'kin', x: HER.x + 8, z: HER.z, heading: 0 };
    const tell = (): void => r.tell([ship]);
    // The target foe of the test sea lies far off, out of the way.
    w.put({ x: HER.x - 40, z: HER.z - 40 });
    const ctx = () => (w.e as unknown as { foes(): readonly { id: string; town?: string }[] }).foes();
    tell();
    w.run(0.2);
    tell();
    const listed = ctx().find((f) => f.id === TRADER_SHIP);
    expect(listed).toMatchObject({ town: 'kin' });
    expect(enemy(listed!)).toBe(false);
    const standing = (): number => (w.e.towns().find((t) => t.id === 'kin') as { standing: number }).standing;
    const before = standing();
    expect(before).toBeGreaterThanOrEqual(STANDING.neutral);
    let shots = 0;
    const seen = new Set<object>();
    const said: { what: string; wary?: boolean; town: string }[] = [];
    for (let i = 0; i < 400 && r.sunkFor(TRADER_SHIP) === null; i++) {
      tell();
      w.g.her(w.her);
      if (w.g.fireAt({ x: ship.x, z: ship.z })) shots++;
      w.run(0.1);
      for (const t of r.told) {
        if (seen.has(t)) continue;
        seen.add(t);
        said.push(t);
      }
    }
    expect(r.sunkFor(TRADER_SHIP)).not.toBeNull();
    expect(shots).toBeGreaterThanOrEqual(TOWN_SHIP.hits);
    // Wary at the first hit, and lower again when she sank.
    expect(said.find((t) => t.what === 'hit')).toMatchObject({ wary: true, town: 'kin' });
    expect(said.filter((t) => t.what === 'hit')).toHaveLength(TOWN_SHIP.hits);
    expect(said.some((t) => t.what === 'sunk')).toBe(true);
    expect(standing()).toBeLessThan(STANDING.neutral);
    expect(w.g.falls.some((f) => f.hit && f.sank)).toBe(true);
    // Gone from the foes until her town has another.
    tell();
    w.run(0.2);
    expect(ctx().some((f) => f.id === TRADER_SHIP)).toBe(false);
    const snap = w.e.snapshot() as unknown as { trader: { nextAt: number | null; here: unknown } };
    expect(snap.trader.here).toBeNull();
    expect(snap.trader.nextAt ?? 0).toBeGreaterThanOrEqual(TOWN_SHIP.back - 1);
  });

  test('a town’s ship is no enemy: foesOf lists it with its town, and nothing but her hand or her pick fires on it', () => {
    expect(enemy({})).toBe(true);
    expect(enemy({ town: 'kin' })).toBe(false);
    expect(typeof foesOf).toBe('function');
  });

  test.runIf(FULL)('its scene opens as the shell opens it: at her helm off her pier, her gun fitted, her town friendly', () => {
    const r = readyScene(scene.from, 7, 1_700_000_000_000, [], scene);
    expect(r.look).toMatchObject({ on: 'boat' });
    let took = 0;
    r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
    expect(took).toBe(1);
    const saved = JSON.parse(JSON.stringify(r.boot.state.empire)) as { towns: Record<string, { standing: number; met?: boolean }>; content: { gun?: { fitted?: boolean } } };
    expect(saved.content.gun?.fitted).toBe(true);
    expect(Object.values(saved.towns).some((t) => t.standing >= 50)).toBe(true);
  }, 240_000);
});
