// A landing-3 save from before Sea order 03d (her boat saved where she lay, at the old berth under the shore)
// opens with her boat where the save left her, that being water; a saved pose on land opens at the new berth.
// Never on land, never a throw. The sea opens her as sea/start.ts does: `saved: state.voyage`.
import { describe, expect, test } from 'vitest';
import { maskOf } from '@/empire/light';
import { hullFits } from '@/empire/voyage/sailing';
import { createVoyage, type VoyageRules } from '@/empire/voyage/voyage';
import { layBeach } from '@/life/lights/beach';
import before from './before.json';
import { sized } from '../../../../../tests/helpers/tier';
import { homeBerth, type HomeBerth } from './world';

const BEFORE = (before as Record<string, Record<string, string>>)['3']!;

const rules: VoyageRules = {
  chapter: 3,
  gold: 0,
  boat: { repaired: true, cost: 20 },
  found: () => false,
  relight: () => null,
  finds: () => ({ seen: [], relit: [] }),
};

/** Each seed's world is made once: making it is nearly all the time this takes. */
const homes = new Map<number, HomeBerth>();
const homeOf = (seed: number): HomeBerth => homes.get(seed) ?? homes.set(seed, homeBerth(seed, 3)).get(seed)!;

function opened(seed: number, saved: unknown) {
  const { g, solid, atSea, berth } = homeOf(seed);
  const field = maskOf(g.plan.size, [], new Uint8Array(g.plan.size ** 2));
  const v = createVoyage({ plan: g.plan, height: g.terrain.height, material: g.terrain.material, atSea, field, rules, saved, wreck: layBeach(g.terrain, g.plan.landing, seed).wreck });
  return { v, solid, berth };
}

describe('a landing-3 save from before order 03d', () => {
  test.each(sized([7, 23], [7, 1, 23, 12]))('seed %i: her boat, saved at the old berth, opens where the save left her, on water', (seed) => {
    const [x, z, heading] = BEFORE[seed]!.split(',').map(Number) as [number, number, number];
    const { v, solid, berth } = opened(seed, { x, z, heading });
    expect(v.berth).toEqual(berth);
    expect({ x: v.boat.x, z: v.boat.z, heading: v.boat.heading }).toEqual({ x, z, heading });
    expect(hullFits(solid, v.boat.x, v.boat.z, v.boat.heading)).toBe(true);
  }, 60_000);

  test('seed 7: a saved pose on land (or broken) opens at the new berth', () => {
    const fire = homeOf(7).g.plan.landing.fire;
    for (const saved of [{ x: fire.x + 0.5, z: fire.z + 0.5, heading: 0 }, { x: 'x' }, null]) {
      const { v, solid, berth } = opened(7, saved);
      expect({ x: v.boat.x, z: v.boat.z, heading: v.boat.heading }).toEqual({ x: berth.x, z: berth.z, heading: berth.heading });
      expect(hullFits(solid, v.boat.x, v.boat.z, v.boat.heading)).toBe(true);
    }
  }, 60_000);
});
