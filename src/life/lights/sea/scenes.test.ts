// Sea's prepared scenes open as the shell opens them (src/app/lights-ready.ts `readyScene`), seed 7.

import { beforeAll, describe, expect, it } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { darkAt } from '@/empire/lights/sea/water';
import { LAMP, TAKING } from '@/empire/lights/sea/tuning';
import { clearAhead, directionOf, hullFits } from '@/empire/voyage/sailing';
import { berthOf, solidOf } from '@/empire/voyage/voyage';
import { DUEL_SCENE } from '@/life/lights/fighting/foes/sloop/duel.scene';
import sloop from '@/life/lights/fighting/foes/sloop/sloop.rules';
import { layBeach } from '@/life/lights/beach';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import boatMend from './boat-mend.scene';
import boatPier from './boat-pier.scene';
import dark from './dark.scene';
import twoFoes, { TWO_FOES } from './two-foes.scene';
import farSail, { FAR_SAIL } from './far-sail.scene';

import { contentOf, loadContentRules } from '@/empire/lights/shared/content';

const NOW = 1_700_000_000_000;
type Lying = { x: number; z: number; heading: number };

function opened(scene: typeof dark) {
  const r = readyScene(scene.from, 7, NOW, [], scene);
  const state = r.boot.state;
  const plan = r.boot.plan;
  const lying = state.voyage as Lying;
  const { solid } = solidOf(EMPIRE_SIZE, r.boot.terrain.height, []);
  const berth = berthOf(plan, solid, layBeach(r.boot.terrain, plan.landing, 7).wreck);
  return { r, state, plan, lying, solid, berth };
}

describe("Sea's prepared scenes", () => {
  beforeAll(async () => void (await loadContentRules()));
  it('dark: the fitted boat just inside lit water, her bow to the next dead lighthouse, the helm taken', () => {
    const { r, plan, lying, solid } = opened(dark);
    expect(lying).toBeTruthy();
    expect(hullFits(solid, lying.x, lying.z, lying.heading)).toBe(true);
    expect(clearAhead(solid, lying.x, lying.z, lying.heading, 40)).toBeGreaterThanOrEqual(14);
    // (The chain's number 1, the next dead lighthouse of a new Empire: its find is `beacon`.)
    const beacon = plan.finds.find((f) => f.id === 'beacon')!;
    const [dx, dz] = directionOf(lying.heading);
    const to = [beacon.x + 0.5 - lying.x, beacon.z + 0.5 - lying.z];
    const d = Math.hypot(to[0]!, to[1]!);
    expect((dx * to[0]! + dz * to[1]!) / d).toBeGreaterThan(0.99);
    expect(d).toBeLessThan(90);
    expect(r.look).toMatchObject({ x: lying.x, z: lying.z, on: 'boat' });
    let took = 0;
    r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
    expect(took).toBe(1);
  });

  it('(Sea 33) far-sail: far out in the unexplored mist, past where she once foundered, bow outward, her lane explored behind her', () => {
    const { r, lying, solid, berth, plan } = opened(farSail);
    expect(lying).toBeTruthy();
    expect({ x: r.look.x, z: r.look.z }).toEqual({ x: lying.x, z: lying.z });
    expect(hullFits(solid, lying.x, lying.z, lying.heading)).toBe(true);
    expect(clearAhead(solid, lying.x, lying.z, lying.heading, 40)).toBeGreaterThanOrEqual(FAR_SAIL.ahead);
    const lights = [{ x: berth.x, z: berth.z }, { x: plan.landing.fire.x + 0.5, z: plan.landing.fire.z + 0.5 }];
    expect(darkAt(lights, lying.x, lying.z)).toBeGreaterThan(LAMP.first + TAKING + 10);
    // Her lane: explored at her, half way home and beside her track; ahead of her bow, mist.
    const seen = (x: number, z: number): boolean => r.boot.seen[Math.floor(x) + Math.floor(z) * plan.size] === 1;
    expect(seen(lying.x, lying.z)).toBe(true);
    expect(seen((lying.x + berth.x) / 2, (lying.z + berth.z) / 2)).toBe(true);
    const [fx, fz] = directionOf(lying.heading);
    expect(seen(lying.x + fx * 25, lying.z + fz * 25)).toBe(false);
    let took = 0;
    r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
    expect(took).toBe(1);
  });

  it('they lie where the rules say: dark at the edge of lit water, far-sail far past it', () => {
    for (const [scene, want] of [[dark, -1], [farSail, FAR_SAIL.dark]] as const) {
      const { plan, lying, berth } = opened(scene);
      const lights = [{ x: berth.x, z: berth.z }, { x: plan.landing.fire.x + 0.5, z: plan.landing.fire.z + 0.5 }];
      const edge = Math.min(...lights.map((l) => Math.hypot(lying.x - l.x, lying.z - l.z) - 30));
      // (far-sail lays her FAR_SAIL.dark past her berth's lit water; home's fire lights a little nearer.)
      expect(Math.abs(edge - want)).toBeLessThanOrEqual(scene === dark ? 1.2 : 6);
      expect(darkAt(lights, lying.x, lying.z)).toBeCloseTo(Math.max(0, edge), 5);
    }
  });

  // (Sea 16) The first boat's scenes (Platform 20: `fitout` and `boat-oil` showed the oil bought on its own, cut by Slice 04). The record's Empire is read as a save is; the shell tells it the sea
  // at boot (the scenes told their own before their last look: a mend is refused with no pier).
  const docksOf = (r: ReturnType<typeof readyScene>): number[] => [...r.boot.world.blocks].filter(([, b]) => (b as { kind?: string }).kind === 'dock').map(([c]) => c as number);
  /** The record's Empire as the shell boots it: read as a save is, then told where the sea is. */
  const booted = (r: ReturnType<typeof readyScene>, state: Record<string, unknown>) => {
    const e = createEmpire(7, JSON.parse(JSON.stringify(state.empire)), NOW);
    const h = r.boot.terrain.height;
    e.setWater((x, z) => x >= 0 && z >= 0 && x < EMPIRE_SIZE && z < EMPIRE_SIZE && h[x + z * EMPIRE_SIZE] === 0);
    return e;
  };
  // (Slice 04) The mend comes first, where she lies on the sand: then casting off, then her pier (Home 32).
  it('boat-pier: chapter 3, the boat mended on the sand, no Dock standing, 250 gold and Blocks for a pier; casting off waits for none', () => {
    const { r, state } = opened(boatPier);
    const e = booted(r, state);
    expect(e.boat.pier).toBe(false);
    expect(e.chapter).toBe(3);
    expect(e.boat.repaired).toBe(true);
    expect(e.gold).toBe(250);
    expect(e.blocks).toBeGreaterThanOrEqual(3);
    expect(docksOf(r)).toHaveLength(0);
    expect(e.boatSteps().map((s) => [s.step, s.done, s.stop])).toEqual([['mend', true, null], ['cast-off', false, null], ['pier', false, null]]);
    expect((state.guide as { taught: string[] }).taught).toContain('chapter-3');
  });

  it('boat-mend: her pier of three Docks in a row (the scene throws if the rules do not count it), the boat wrecked, 250 gold', () => {
    const { r, state } = opened(boatMend);
    // (Her pier is judged at the rules' look, which the page gives at boot; the scene's own look counted it, or it threw.)
    const e = booted(r, state);
    expect(e.boat.repaired).toBe(false);
    expect(e.gold).toBe(250);
    expect(docksOf(r)).toHaveLength(3);
  });

  // (Fighting 26) Back: home's harbour has no ten clear columns inside its light, and `seaSpot` answered null there, so the
  // duel opened with no sloop at all.
  it('duel-two: the duel, and a second sloop on her port quarter on open water', () => {
    const r = readyScene(twoFoes.from, 7, NOW, [], twoFoes);
    const lying = r.boot.state.voyage as Lying;
    expect(lying).toBeTruthy();
    const e = createEmpire(7, JSON.parse(JSON.stringify(r.boot.state.empire)), NOW);
    const ships = contentOf(e, sloop)!.ships;
    const a = ships[DUEL_SCENE.id]!, b = ships[TWO_FOES.id]!;
    expect(a).toBeTruthy();
    expect(b).toBeTruthy();
    expect(Math.hypot(a.x - lying.x, a.z - lying.z)).toBeCloseTo(DUEL_SCENE.ahead, 5);
    expect(Math.hypot(b.x - lying.x, b.z - lying.z)).toBeCloseTo(TWO_FOES.far, 5);
    // (Abaft her beam, to port: behind her and on her left hand.)
    const [fx, fz] = directionOf(lying.heading);
    const to = [b.x - lying.x, b.z - lying.z];
    expect(fx * to[0]! + fz * to[1]!).toBeLessThan(0);
    expect(-fz * to[0]! + fx * to[1]!).not.toBe(0);
    expect(r.boot.terrain.height[Math.floor(b.x) + Math.floor(b.z) * EMPIRE_SIZE]).toBe(0);
  });
});
