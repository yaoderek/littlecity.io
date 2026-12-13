// Firstlight's rules (number 1: its gold only, no guard, the keeper's store once) through createEmpire, and its
// prepared scene opened as the shell opens it (src/app/lights-ready.ts `readyScene`, seed 7).
import { describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire, type Empire, type EmpireEvents, type Find } from '@/empire/lights-api';
import { CHAIN } from '@/empire/lights/lighthouses/tuning';
import { contentOf, type ContentRules } from '@/empire/lights/shared/content';
import { hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import dryLamp from '../dry-lamp/dry-lamp.rules';
import fallenTower from '../fallen-tower/fallen-tower.rules';
import lines from './firstlight.lines';
import firstlight, { KEEPERS_STORE } from './firstlight.rules';
import scene, { OFF } from './firstlight.scene';

const FINDS: Find[] = [
  { id: 'beacon', kind: 'beacon', x: 100, z: 100, landmass: 1 },
  { id: 'beacon-2', kind: 'beacon', x: 130, z: 100, landmass: 1 },
  { id: 'beacon-3', kind: 'beacon', x: 160, z: 100, landmass: 1 },
];
const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
/** Chapter 3, the boat mended, every beacon seen, `gold`. */
function opened(over: Record<string, unknown> = {}, content: readonly ContentRules[] = [firstlight]): Empire {
  const e = createEmpire(1, { ...base, chapter: 3, gold: 950, blocksIn: 20, boatRepaired: true, seen: FINDS.map((f) => f.id), ...over }, 0, content);
  e.setFinds(FINDS);
  return e;
}
function heard<K extends keyof EmpireEvents>(e: Empire, k: K): EmpireEvents[K][] {
  const got: EmpireEvents[K][] = [];
  e.on(k, (p) => got.push(p));
  return got;
}

describe('Firstlight', () => {
  test('dead; nothing carried, no guard; the gold taken whole; lit; the keeper\'s store once', () => {
    const e = opened();
    const me = contentOf(e, firstlight)!;
    expect(me.place).toMatchObject({ n: 1, id: 'beacon' });
    expect(me.state()).toBe('dead');
    expect(e.lighthousePrice('beacon')).toEqual({ gold: CHAIN.gold[0] });
    expect(e.owed('beacon')).toEqual({});
    expect(e.relightBlock('beacon')).toBeNull();
    const blocks = heard(e, 'blocks');
    const gifts = heard(e, 'lighthouseGift');
    const had = e.blocks;
    expect(e.relight('beacon')).not.toBeNull();
    expect(e.gold).toBe(950 - CHAIN.gold[0]!);
    expect(me.state()).toBe('lit');
    expect(e.blocks).toBe(had + KEEPERS_STORE);
    expect(blocks.filter((b) => b.why === 'lighthouse')).toMatchObject([{ n: KEEPERS_STORE, at: expect.any(Number) }]);
    expect(gifts).toEqual([{ id: 'beacon', name: 'firstlight' }]);
    expect(e.relight('beacon')).toBeNull();
    expect(e.blocks).toBe(had + KEEPERS_STORE);
    // Reopened from that save: lit, and the store is not given again.
    const again = opened(e.snapshot() as Record<string, unknown>);
    expect(contentOf(again, firstlight)!.state()).toBe('lit');
    expect(again.relight('beacon')).toBeNull();
    expect(again.blocks).toBe(had + KEEPERS_STORE);
  });

  test('short of gold: it waits, and nothing is taken', () => {
    const e = opened({ gold: CHAIN.gold[0]! - 1 });
    expect(e.relightBlock('beacon')).toBe('gold');
    expect(e.relight('beacon')).toBeNull();
    expect(e.gold).toBe(CHAIN.gold[0]! - 1);
    expect(contentOf(e, firstlight)!.state()).toBe('dead');
  });

  test('lit in an old save: lit, never given its store', () => {
    const e = opened({ relit: [{ id: 'beacon', x: 100, z: 100 }] });
    const had = e.blocks;
    expect(contentOf(e, firstlight)!.state()).toBe('lit');
    expect(e.relight('beacon')).toBeNull();
    expect(e.blocks).toBe(had);
  });

  test('a missing or broken bag never throws', () => {
    for (const bag of [undefined, null, 'junk', 7, [], { lit: 'x' }]) {
      expect(() => firstlight.read(bag)).not.toThrow();
      const e = opened({ content: { firstlight: bag } });
      expect(contentOf(e, firstlight)!.state()).toBe('dead');
    }
    expect(() => opened({ content: 'junk' })).not.toThrow();
  });

  test('its gift line', () => {
    expect(lines.byLang.en['firstlight.gift']).toEqual({ one: "The keeper's store: {n} block", other: "The keeper's store: {n} blocks" });
  });
});

describe("Firstlight's scene", () => {
  test('the fitted boat afloat within 6 columns of number 1, 1,000 gold: the relight may be bought now', () => {
    const r = readyScene(scene.from, 7, 1_700_000_000_000, [], scene);
    const { plan, terrain, state } = r.boot;
    const e = createEmpire(7, state.empire, 1_700_000_000_000, [firstlight, dryLamp, fallenTower]);
    e.setFire(plan.landing.fire.x, plan.landing.fire.z);
    e.setFinds(plan.finds);
    e.setLighthouses(plan.lighthouses ?? []);
    const me = contentOf(e, firstlight)!.place!;
    expect(me.n).toBe(1);
    const lying = state.voyage as { x: number; z: number; heading: number };
    expect(Math.hypot(lying.x - (me.x + 0.5), lying.z - (me.z + 0.5))).toBeLessThanOrEqual(OFF);
    expect(hullFits(solidOf(EMPIRE_SIZE, terrain.height, []).solid, lying.x, lying.z, lying.heading)).toBe(true);
    expect(r.look).toMatchObject({ x: lying.x, z: lying.z, on: 'boat' });
    expect(r.up).toBeUndefined(); // the helm not taken: the offer shows
    expect(e.gold).toBe(1000);
    expect(e.kit).toMatchObject({ oil: true, glass: true, grapnel: true });
    expect(e.relightBlock(me.id)).toBeNull();
    expect(e.relight(me.id)).not.toBeNull();
    expect(contentOf(e, firstlight)!.state()).toBe('lit');
  });
});
