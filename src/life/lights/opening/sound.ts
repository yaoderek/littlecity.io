// Is a landing sound? (Home 04.) Pure: read by the 500-seed test and by the prepared scenes.
//
//   the wreck   lies on sand (its whole bed), with no river within a column of the hull: never on grass,
//               never across the stream's mouth
//   the fire    stands on level ground (its four neighbours at its height), with a free level patch of
//               3 by 3 within three columns of it
//   the roof    the guide's `roofSpot` finds a square (handed in: the guide is a later layer than this)
//
// `faults` answers what is wrong with a landing, in words (empty: sound).

import { columnIndex, inColumnBounds, keyX, keyZ } from '@/core/grid';
import { layBeach, lies, type Beach, type Ground } from '../beach';

export interface LandingWorld {
  terrain: Ground;
  landing: { fire: { x: number; z: number }; cove: { x: number; z: number }; wreck?: { x: number; z: number; yaw: number } | null };
  /** The cells of everything standing in the world (trees, the finds). */
  blocks: Iterable<number>;
  seed: number;
}

/** The guide's `roofSpot` (src/ui/lights/guide/spot.ts), by its shape. */
export type RoofSpot = (o: {
  fire: { x: number; z: number };
  wreck: { x: number; z: number };
  level: (x: number, z: number) => number;
  free: (x: number, z: number) => boolean;
}) => unknown;

export function faults(w: LandingWorld, roofSpot: RoofSpot, beach: Beach = layBeach(w.terrain, w.landing, w.seed)): string[] {
  const out: string[] = [];
  const g = w.terrain;
  const h = (x: number, z: number): number => (inColumnBounds(x, z) ? (g.height[columnIndex(x, z)] ?? 0) : 0);
  const taken = new Set<number>();
  for (const k of w.blocks) taken.add(columnIndex(keyX(k), keyZ(k)));
  const fx = w.landing.fire.x, fz = w.landing.fire.z;
  const fh = h(fx, fz);

  // The wreck's bed.
  const wr = beach.wreck;
  const on = lies(g, wr);
  if (on.grass > 0) out.push('the wreck lies on grass');
  if (on.wet > 0) out.push('the wreck lies in the water');
  if (on.river > 0) out.push('the wreck lies across the stream');

  // The fire's ground.
  if (fh <= 0) out.push('the fire stands in the water');
  if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ax, az]) => h(fx + ax!, fz + az!) !== fh)) out.push('the fire stands on a slope');
  let patch = false;
  for (let cz = fz - 3; cz <= fz + 3 && !patch; cz++) {
    for (let cx = fx - 3; cx <= fx + 3 && !patch; cx++) {
      let ok = true;
      for (let az = -1; az <= 1 && ok; az++) for (let ax = -1; ax <= 1 && ok; ax++) {
        const x = cx + ax, z = cz + az;
        if (h(x, z) !== fh || taken.has(columnIndex(x, z)) || (x === fx && z === fz)) ok = false;
      }
      patch = ok;
    }
  }
  if (!patch) out.push('no free level patch of 3 by 3 within three columns of the fire');

  // The first roof's square.
  const spot = roofSpot({ fire: w.landing.fire, wreck: { x: wr.x, z: wr.z }, level: h, free: (x, z) => !taken.has(columnIndex(x, z)) });
  if (!spot) out.push('no square for the first roof');
  return out;
}
