// Landfall's small rules (Sea, order 04), pure: which column of ground a click's ray comes down on, and whether
// that ground still lies under the mist (a click there is answered "Light it first", by ./start.ts).

import { CELL_H } from '@/core/grid';

type V3 = { x: number; y: number; z: number };

/** What the ground is: `height` in cells for each column (0: water), `size` columns a side. */
export interface Ground {
  size: number;
  height: ArrayLike<number>;
}

/**
 * The land column a ray from the eye comes down on: the first column whose top the ray passes under, tried from
 * the highest level down. Null: it meets no land (the sea, the sky, off the world).
 */
export function groundUnder(o: V3, d: V3, g: Ground, highest = 12): { x: number; z: number; y: number; t: number } | null {
  if (!(d.y < -1e-4)) return null;
  for (let h = highest; h >= 1; h--) {
    const t = (h * CELL_H - o.y) / d.y;
    if (!(t > 0)) continue;
    const x = Math.floor(o.x + d.x * t), z = Math.floor(o.z + d.z * t);
    if (x < 0 || z < 0 || x >= g.size || z >= g.size) continue;
    if ((g.height[x + z * g.size] ?? 0) >= h) return { x, z, y: h * CELL_H, t };
  }
  return null;
}

/** Ground no light reaches yet (the mist's 0 unknown or 1 seen; 2 is clear): it must be lit before it is built on. */
export function underMist(mist: number): boolean {
  return mist < 2;
}
