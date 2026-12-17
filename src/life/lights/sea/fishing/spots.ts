// Where the fishing shoals are (Life 01): by the seed, one in a cell of the chart where the water suits, more often on
// shelves and reefs (shoal water) than in the deep, always with open water round it to sail through. And what is
// caught in each, by its water: cod in the cold, mackerel in mild water, snapper on warm reefs, tuna in the warm
// open sea. Pure.

import { Residents, type Resident, type ResidentKind } from '@/life/lights/sea/life/residents';
import type { Waters } from '@/life/lights/sea/life/waters';
import type { Catch } from './fishing.rules';

export const SPOTS = {
  /** Columns a cell a side. */
  cell: 30,
  /** Columns of open water round a shoal. */
  open: 3,
  /** Columns from her within which shoals are drawn, and how many. */
  reach: 48,
  cap: 4,
  /** Its radius (columns): sailing within it is sailing through it. */
  radius: 2.4,
} as const;

/** Columns from the chart's edge (the world's own mist) where no shoal lies. */
const EDGE = 32;

/** A column's own little hash: the deep takes a shoal at one column in sixteen. */
const sparse = (x: number, z: number): boolean => ((Math.imul(x, 73856093) ^ Math.imul(z, 19349663)) & 15) === 0;

export const SPOT_KIND: ResidentKind = {
  name: 'fishing',
  cell: SPOTS.cell,
  chance: 0.75,
  tries: 8,
  suits: (w: Waters, x: number, z: number) =>
    x >= EDGE && z >= EDGE && x < w.size - EDGE && z < w.size - EDGE && w.water(x, z) && w.open(x, z, SPOTS.open) && (w.depth(x, z) >= 0.3 || sparse(x, z)),
};

export function spotsOf(seed: number): Residents {
  return new Residents(SPOT_KIND, seed);
}

export function catchOf(w: Waters, s: Pick<Resident, 'x' | 'z'>): Catch {
  const c = w.climate(s.x, s.z);
  if (c === 'cold') return 'cod';
  if (c === 'mild') return 'mackerel';
  return w.band(s.x, s.z) === 'shoal' ? 'snapper' : 'tuna';
}
