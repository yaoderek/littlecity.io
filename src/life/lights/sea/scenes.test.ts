// Sea's prepared scenes open as the shell opens them (src/app/lights-ready.ts `readyScene`), seed 7.

import { describe, expect, it } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { darkAt, lampOf } from '@/empire/lights/sea/water';
import { clearAhead, directionOf, hullFits } from '@/empire/voyage/sailing';
import { berthOf, solidOf } from '@/empire/voyage/voyage';
import { layBeach } from '@/life/lights/beach';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import dark from './dark.scene';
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
  it('dark: the fitted boat just inside lit water, her bow to the nearest dead beacon, the helm taken', () => {
    const { r, plan, lying, solid } = opened(dark);
    expect(lying).toBeTruthy();
    expect(hullFits(solid, lying.x, lying.z, lying.heading)).toBe(true);
    expect(clearAhead(solid, lying.x, lying.z, lying.heading, 40)).toBeGreaterThanOrEqual(14);
    const beacon = plan.finds.filter((f) => f.kind === 'beacon').sort((a, b) => Math.hypot(a.x - lying.x, a.z - lying.z) - Math.hypot(b.x - lying.x, b.z - lying.z))[0]!;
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
});
