// Sea's prepared scenes open as the shell opens them (src/app/lights-ready.ts `readyScene`), seed 7.

import { describe, expect, it } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { darkAt, lampOf } from '@/empire/lights/sea/water';
import { clearAhead, directionOf, hullFits } from '@/empire/voyage/sailing';
import { berthOf, solidOf } from '@/empire/voyage/voyage';
import { layBeach } from '@/life/lights/beach';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import dark from './dark.scene';
import fitout from './fitout.scene';
import heavy from './heavy.scene';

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

  it("heavy: one column inside her lamp's end, bow outward, water to run on into the dark", () => {
    const { r, lying, solid } = opened(heavy);
    expect(lying).toBeTruthy();
    expect({ x: r.look.x, z: r.look.z }).toEqual({ x: lying.x, z: lying.z });
    expect(hullFits(solid, lying.x, lying.z, lying.heading)).toBe(true);
    expect(clearAhead(solid, lying.x, lying.z, lying.heading, 40)).toBeGreaterThanOrEqual(14);
    expect(lampOf('first')).toBe(45);
    let took = 0;
    r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
    expect(took).toBe(1);
  });

  it('both lie where the rules say: dark at the edge of lit water, heavy a column short of the lamp', () => {
    for (const [scene, want] of [[dark, -1], [heavy, lampOf('first') - 1]] as const) {
      const { plan, lying, berth } = opened(scene);
      const lights = [{ x: berth.x, z: berth.z }, { x: plan.landing.fire.x + 0.5, z: plan.landing.fire.z + 0.5 }];
      const edge = Math.min(...lights.map((l) => Math.hypot(lying.x - l.x, lying.z - l.z) - 30));
      expect(Math.abs(edge - want)).toBeLessThanOrEqual(1.2);
      expect(darkAt(lights, lying.x, lying.z)).toBeCloseTo(Math.max(0, edge), 5);
    }
  });

  it('fitout: mended at her berth with nothing aboard and 400 gold; the three are bought, and no more than once', () => {
    const { state, lying } = opened(fitout);
    // (The shell makes the Empire from the record's saved state, through JSON as a save is read.)
    const e = createEmpire(7, JSON.parse(JSON.stringify(state.empire)), NOW);
    expect(e.boat.repaired).toBe(true);
    expect(e.kit).toEqual({ oil: false, glass: false, grapnel: false });
    expect(e.gold).toBe(400);
    // (She lies at her berth: the scene moved her nowhere.)
    expect(lying ?? null).toBeNull();
    expect(e.castOff()).toBe('no-oil');
    for (const [piece, gold] of [['oil', 60], ['glass', 80], ['grapnel', 80]] as const) {
      const had = e.gold;
      expect(e.fitOut(piece)).toBe(true);
      expect(had - e.gold).toBe(gold);
      expect(e.fitOut(piece)).toBe(false);
    }
    expect(e.kit).toEqual({ oil: true, glass: true, grapnel: true });
    expect(e.gold).toBe(180);
    expect(e.castOff()).toBeNull();
  });
});
