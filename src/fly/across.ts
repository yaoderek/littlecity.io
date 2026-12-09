// What is in the way over a sea of islands (Empire, design 8.5). Pure.
//
// Fly mode's solid map (solid.ts) is one island's, its corner at the origin. Over Empire's sea the eye
// flies from island to island: every island it is over is in the way at its own offset in render
// space, the focus or not, drawn in full or not yet (an island with no plans yet is solid as its land
// and its blocks), and everywhere the water's surface is a floor.

import { CELL_H, columnIndex, keyX, keyY, keyZ, SEA_Y, SIZE_X, SIZE_Y, SIZE_Z } from '@/core/grid';
import type { Terrain, World } from '@/core/world';
import type { SolidMap } from './solid';

/** One island's map and where its corner lies in render space. */
export interface PlacedSolid {
  map: SolidMap;
  ox: number;
  oz: number;
}

/**
 * The solid map over the whole sea: `at` gives the island whose region holds a render-space column
 * (null over open water or past the sea's border). Below the sea's surface is in the way everywhere.
 * `top` is the highest thing among the islands it has been asked about so far, and never under `least`.
 */
export function solidAcross(at: (x: number, z: number) => PlacedSolid | null, least = SEA_Y): SolidMap & { readonly top: number } {
  let top = least;
  const seen = new Set<SolidMap>();
  const find = (x: number, z: number): PlacedSolid | null => {
    const p = at(x, z);
    if (p && !seen.has(p.map)) {
      seen.add(p.map);
      top = Math.max(top, p.map.top);
    }
    return p;
  };
  return {
    get top() {
      return top;
    },
    inside(x, y, z) {
      if (y < SEA_Y) return true;
      const p = find(x, z);
      return p ? p.map.inside(x - p.ox, y, z - p.oz) : false;
    },
    hidden(x, y, z) {
      if (y < SEA_Y) return true;
      const p = find(x, z);
      return p ? p.map.hidden(x - p.ox, y, z - p.oz) : false;
    },
  };
}

/**
 * An island whose plans are not worked out yet: solid as its land and every block on it, a whole cell
 * each (roofs and props come with the plans).
 */
export function groundSolid(terrain: Terrain, world: World | null): SolidMap {
  const tall = new Uint8Array(SIZE_X * SIZE_Z);
  let top = SEA_Y;
  for (let z = 0; z < SIZE_Z; z++)
    for (let x = 0; x < SIZE_X; x++) {
      const h = terrain.height[columnIndex(x, z)] ?? 0;
      tall[x + z * SIZE_X] = Math.max(0, Math.min(SIZE_Y, h));
      if (h > 0) top = Math.max(top, h * CELL_H);
    }
  const blocks = new Set<number>();
  for (const c of world?.blocks.keys() ?? []) {
    const x = keyX(c), y = keyY(c), z = keyZ(c);
    if (x < 0 || z < 0 || x >= SIZE_X || z >= SIZE_Z || y >= SIZE_Y) continue;
    blocks.add(x + z * SIZE_X + y * SIZE_X * SIZE_Z);
    top = Math.max(top, (y + 1) * CELL_H + 1);
  }
  const inside = (x: number, y: number, z: number): boolean => {
    if (y < SEA_Y) return true;
    const cx = Math.floor(x), cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= SIZE_X || cz >= SIZE_Z) return false;
    const level = Math.floor(y / CELL_H);
    if (level < tall[cx + cz * SIZE_X]!) return true;
    return level >= 0 && level < SIZE_Y && blocks.has(cx + cz * SIZE_X + level * SIZE_X * SIZE_Z);
  };
  return { top, inside, hidden: inside };
}

/** How far (cells) a point lies outside every one of these squares (corner x, z and side), 0 inside one. */
export function outside(squares: readonly (readonly [number, number])[], side: number, x: number, z: number): number {
  let best = Infinity;
  for (const [sx, sz] of squares) {
    const dx = Math.max(sx - x, 0, x - (sx + side));
    const dz = Math.max(sz - z, 0, z - (sz + side));
    const d = Math.hypot(dx, dz);
    if (d < best) best = d;
    if (best === 0) return 0;
  }
  return best;
}
