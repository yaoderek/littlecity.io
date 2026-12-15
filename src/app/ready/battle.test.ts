// The fleet's prepared scenes (./battle.ts): each built headlessly and opened as the shell opens an empire (runLights
// over the boot, with every content's rules), and checked for what its line in the list promises. Since order 06d
// deleted the old fight, `fleet` opens at the helm with her ships astern at her own pier, and the old fight's
// `seafight` and `relight` open as the new fight's `fleet-fort` and `red-fort-won`; `landing` (Slice 03) opens `red-fort`.
// And an old save taken mid-expedition opens through the shell with the fight forgotten.

import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import type { Empire } from '@/empire/lights-api';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import fleetRules from '@/life/lights/fighting/fleet/fleet.rules';
import { quayLie } from '@/life/lights/ships/fleet.system';
import { landingFor } from '@/life/lights/towns/landing';
import { FORTS, ASSAULT } from '@/empire/lights/tuning';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { setBuildGate } from '@/world/world';
import { readyBoot, SCENES } from '../lights-ready';
import { runLights, type LightsBoot } from '../lights';
import { BATTLE_AS, FLEET_AT, type BattleSceneId } from './battle';

beforeAll(async () => {
  await loadContentRules();
});

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

/** Opened as the shell opens it. */
function open(boot: LightsBoot): Empire {
  const clock = NOW + 300;
  const shape = resolveShape(boot.world, boot.terrain);
  const run = runLights(boot, boot.world, shape, () => {}, () => clock);
  run.dressed(boot.world, shape, resolveDressing(shape));
  return run.empire;
}

const scene = (id: string): LightsBoot => readyBoot(new URLSearchParams(`empire=new&ready=${id}`), NOW, []);

describe('the fleet’s prepared scenes', () => {
  test('listed once each, none removed', () => {
    for (const id of ['fleet', 'seafight', 'relight']) expect(SCENES.filter((s) => s.id === id).length).toBe(1);
  });

  test('fleet: chapter 6, three cogs, the flagship and two with her, the Red Sails weakened, at their real fort', { timeout: 120_000 }, () => {
    const boot = scene('fleet');
    const e = open(boot);
    expect(e.chapter).toBe(6);
    const ships = e.ships().filter((s) => s.kind === 'cog' && s.state === 'idle');
    expect(ships.length).toBe(3);
    expect(e.flagship).toBe(ships[0]!.id);
    expect(e.fleet().length).toBeGreaterThanOrEqual(2);
    const n = e.nations().find((x) => x.id === 'red-sails')!;
    expect(n).toMatchObject({ noticed: true, strength: FORTS['red-sails'].ships - ASSAULT.weakenShips, garrison: FORTS['red-sails'].garrison - ASSAULT.weakenGarrison });
    // No stand-in fort: the rules' fort of theirs is the world's.
    const real = boot.plan.nations.find((x) => x.id === 'red-sails')!;
    const forts = (boot.state.empire as { forts: { id: string; x: number; z: number }[] }).forts;
    expect(forts.find((f) => f.id === 'red-sails')).toEqual({ id: 'red-sails', x: real.x, z: real.z });
    expect(e.expedition()).toBeNull();
  });

  test('fleet: at the helm just off her own pier, her three cogs in her line astern of her, each on clear water', { timeout: 120_000 }, () => {
    const boot = scene('fleet');
    const voyage = boot.state.voyage as { x: number; z: number; heading: number };
    expect(voyage).toBeTruthy();
    const e = open(boot);
    const f = contentOf(e, fleetRules)!;
    const pier = (boot.state.empire as { content: { fleet: { home: { x: number; z: number } | null } } }).content.fleet.home!;
    expect(Math.hypot(voyage.x - pier.x, voyage.z - pier.z)).toBeLessThan(FLEET_AT.out + 3);
    const cogs = f.ships().filter((s) => s.kind === 'cog');
    expect(cogs).toHaveLength(3);
    const [dx, dz] = directionOf(voyage.heading);
    const size = boot.plan.size;
    for (const c of cogs) {
      expect(c.out).toBe(true);
      // Astern of her: behind her bow's line, within her line's length.
      expect((c.x - voyage.x) * dx + (c.z - voyage.z) * dz).toBeLessThan(0);
      expect(Math.hypot(c.x - voyage.x, c.z - voyage.z)).toBeLessThan(FLEET_AT.back + 2 * FLEET_AT.rows);
      expect(boot.terrain.height[Math.floor(c.x) + Math.floor(c.z) * size]).toBe(0);
      expect(Math.hypot(c.x - voyage.x, c.z - voyage.z)).toBeGreaterThanOrEqual(3);
    }
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) expect(Math.hypot(cogs[i]!.x - cogs[j]!.x, cogs[i]!.z - cogs[j]!.z)).toBeGreaterThanOrEqual(3);
  });

  test('the base the scene files start from: the three cogs lie apart at the quay, each on clear water (never three in one hull)', () => {
    const boot = scene('fleet');
    const size = boot.plan.size;
    const shape = resolveShape(boot.world, boot.terrain);
    const atSea = new Set<number>(), docks = new Set<number>();
    for (const [c, b] of boot.world.blocks) {
      if (keyY(c) !== 0) continue;
      atSea.add(keyX(c) + keyZ(c) * size);
      if (b.kind === 'dock') docks.add(keyX(c) + keyZ(c) * size);
    }
    const q = landingFor(boot.plan, boot.terrain.height, atSea, () => true, docks)!;
    expect(q.pier).toBe(true);
    const lie = [1, 2, 3].map((k) => quayLie(shape, q, size, 'cog', k, () => true));
    for (let i = 0; i < 3; i++) {
      expect(boot.terrain.height[Math.floor(lie[i]!.x) + Math.floor(lie[i]!.z) * size]).toBe(0);
      for (let j = i + 1; j < 3; j++) expect(Math.hypot(lie[i]!.x - lie[j]!.x, lie[i]!.z - lie[j]!.z)).toBeGreaterThan(4);
    }
    for (const p of lie) expect(Math.hypot(p.x - lie[0]!.x, p.z - lie[0]!.z)).toBeLessThan(16);
  });

  test.each(Object.entries(BATTLE_AS) as [BattleSceneId, string][])('%s opens as %s does (the old fight is gone)', { timeout: 120_000 }, (old, now) => {
    const a = scene(old), b = scene(now);
    expect(a.state).toEqual(b.state);
    expect(a.state.battle).toBeUndefined();
    expect((a.state.empire as { expedition: unknown }).expedition).toBeNull();
  });

  test('an old save taken mid-landing opens through the shell with the fight forgotten: her ships at home, whole, its squads dropped', { timeout: 120_000 }, () => {
    const boot = scene('fleet');
    const snap = boot.state.empire as { ships: { id: number }[]; squads?: unknown; nextSquad?: number; expedition: unknown };
    // The old fight's fields (before order 06d deleted it, and the squads before Slice 03): the expedition under way,
    // its squads ashore, and the shell's record of a prepared moment it took up once.
    snap.squads = [1, 2].map((id, i) => ({ id, barracks: 'barracks', town: 'landing', state: 'ashore', ship: snap.ships[i + 1]?.id ?? null, startedAt: 0 }));
    snap.nextSquad = 3;
    snap.expedition = { nation: 'red-sails', ships: snap.ships.map((s) => s.id), squads: [1, 2], phase: 'landing' };
    boot.state.battle = { ready: 'landing' };
    const e = open(boot);
    expect(e.expedition()).toBeNull();
    expect(e.ships().filter((s) => s.kind === 'cog').map((s) => s.state)).toEqual(['idle', 'idle', 'idle']);
    const back = e.snapshot() as Record<string, unknown>;
    expect(back.squads).toBeUndefined();
    expect(back.nextSquad).toBeUndefined();
    expect(e.setFleet(e.ships()[1]!.id, true)).toBe(true);
  });
});
