// Landfall's small rules (Sea, order 04), pure: which column of ground a click's ray comes down on, and whether
// that ground still lies under the mist (a click there is answered "Light it first", by ./start.ts), and where a
// lighthouse's landing is (its steps and ring bolt, drawn by ./landfall.show.ts).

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

/**
 * A lighthouse's landing: the beach-high column at the water's edge nearest `from` (the way she comes) beside
 * which she can lie and be offered its relight: the water a column and a half off it (off an edge or a corner)
 * is open sea (not a creek), within `reach` of the lamp, and nearer the lamp than any of `others` (the other finds, whose acts
 * would be offered instead). `yaw` is the way its steps go down. Null: its rock has no such shore.
 */
export function landingFor(lamp: { x: number; z: number }, from: { x: number; z: number }, g: Ground, reach = 6, others: readonly { x: number; z: number }[] = []): { x: number; z: number; y: number; yaw: number } | null {
  const at = (x: number, z: number): number => (x < 0 || z < 0 || x >= g.size || z >= g.size ? -1 : g.height[x + z * g.size] ?? 0);
  const cx = Math.floor(lamp.x), cz = Math.floor(lamp.z);
  const r = Math.ceil(reach);
  let best: { x: number; z: number; y: number; yaw: number } | null = null;
  let bestD = Infinity;
  for (let z = cz - r; z <= cz + r; z++) {
    for (let x = cx - r; x <= cx + r; x++) {
      if (at(x, z) !== 1) continue;
      // (Water straight off an edge is liked a little better than water off a corner.)
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
        if (at(x + dx, z + dz) !== 0 || at(x + 2 * dx, z + 2 * dz) !== 0) continue;
        // Open water, not a creek through the rock: most of the nine columns round where she would lie are sea.
        let open = 0;
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (at(x + 2 * dx + a, z + 2 * dz + b) === 0) open++;
        if (open < 7) continue;
        // Where she would lie.
        const lx = x + 0.5 + dx * 1.5, lz = z + 0.5 + dz * 1.5;
        const toLamp = Math.hypot(lx - lamp.x, lz - lamp.z);
        if (toLamp > reach - 0.5 || others.some((o) => Math.hypot(lx - o.x, lz - o.z) < toLamp + 0.5)) continue;
        const d = Math.hypot(lx - from.x, lz - from.z) + (dx !== 0 && dz !== 0 ? 1.5 : 0);
        if (d < bestD) {
          bestD = d;
          best = { x: x + 0.5, z: z + 0.5, y: CELL_H, yaw: Math.atan2(dx, dz) };
        }
      }
    }
  }
  return best;
}
