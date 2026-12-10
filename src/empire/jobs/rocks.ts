// The rocks at the landing (design 4, chapter 2: "fish from the rocks yourself"): the shore column near
// the landing's fire to fish from before any pier exists. Owner: Jobs. Pure.
//
// The Town owner's settler who fishes from the shore stands here (docs/lights/requests/jobs.md); the hand
// button sits over them, or over the rock itself while nobody is there.

import { MAT, type Terrain } from '@/core/world';

export interface ShoreRock {
  /** The column, and the way to look out over the water from it (a person's heading: 0 along +z). */
  x: number;
  z: number;
  heading: number;
}

/** Shore columns this far from the fire at most are looked at. */
const REACH = 16;
/** No fishing rock this near the cove's head (the wreck lies there). */
const COVE_CLEAR = 5;
/** Squares of open water looked for in front: far enough that a stream's mouth or a cove's far bank is not "open water" (art-1 fix 6). */
const OUT = 12;

/**
 * The shore column to fish from near (`from`): land beside open water, with the most open water in front
 * of it, rock before sand before grass, and nearer the fire the better; never beside the `cove` (where the
 * wreck lies). Null when no shore lies in reach.
 */
export function shoreRock(terrain: Terrain, size: number, from: { x: number; z: number }, cove?: { x: number; z: number }): ShoreRock | null {
  const h = terrain.height;
  const wet = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < size && z < size && h[x + z * size] === 0;
  let best: (ShoreRock & { score: number }) | null = null;
  for (let z = Math.max(0, from.z - REACH); z <= Math.min(size - 1, from.z + REACH); z++) {
    for (let x = Math.max(0, from.x - REACH); x <= Math.min(size - 1, from.x + REACH); x++) {
      const c = x + z * size;
      if (h[c] === 0) continue;
      const d = Math.hypot(x - from.x, z - from.z);
      if (d > REACH) continue;
      // Not beside the cove where the wreck lies: its hull would fill the fisher's view.
      if (cove && Math.hypot(x - cove.x, z - cove.z) < COVE_CLEAR) continue;
      if (!wet(x - 1, z) && !wet(x + 1, z) && !wet(x, z - 1) && !wet(x, z + 1)) continue;
      // The way with the most water straight out in front (of sixteen ways round; the middle of those that tie).
      const counts: number[] = [];
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        let n = 0;
        for (let s = 1; s <= OUT; s++) if (wet(Math.floor(x + 0.5 + Math.sin(a) * s), Math.floor(z + 0.5 + Math.cos(a) * s))) n++;
        counts.push(n);
      }
      const most = Math.max(...counts);
      let sx = 0, sz = 0;
      counts.forEach((n, k) => {
        if (n < most) return;
        sx += Math.sin((k / 16) * Math.PI * 2);
        sz += Math.cos((k / 16) * Math.PI * 2);
      });
      const heading = Math.atan2(sx, sz);
      if (most < OUT - 2) continue;
      const m = terrain.material[c];
      const kind = m === MAT.rock ? 3 : m === MAT.sand ? 1.5 : 0;
      // A low shore (height 1) is one the line reaches the water from.
      const low = h[c]! <= 1 ? 1 : 0;
      const score = most + kind + low - d * 0.35;
      if (!best || score > best.score) best = { x, z, heading, score };
    }
  }
  return best ? { x: best.x, z: best.z, heading: best.heading } : null;
}
