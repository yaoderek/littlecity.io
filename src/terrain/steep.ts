// (World 17b) Which land is steep bare rock: drawn as slanted rock (src/gen/terrain/crag.ts), with nothing strewn on it.
// The Empire's big charts only; a Free island has none.

import { columnIndex, inColumnBounds, SIZE_X } from '@/core/grid';
import { MAT, type Terrain } from '@/core/world';

/** Whether the map is one whose steep land is drawn as rock (the Empire's; a Free island is not this big). */
export const cragMap = (): boolean => SIZE_X >= 512;

export const levelAt = (t: Terrain, x: number, z: number): number => (inColumnBounds(x, z) ? t.height[columnIndex(x, z)]! : 0);

const REACH = 3;

/** Rock ground on a slope: two levels of difference within REACH columns, so a shelf of up to five or so between two
 * steps is part of the slope (the old domes are made of those); a broader bare flat is ground. Never on a Free island. */
export function steepRock(t: Terrain, x: number, z: number): boolean {
  if (!cragMap() || !inColumnBounds(x, z)) return false;
  const i = columnIndex(x, z);
  if (t.material[i] !== MAT.rock || t.height[i]! < 1) return false;
  let lo = 99, hi = 0;
  for (let dz = -REACH; dz <= REACH; dz++) {
    for (let dx = -REACH; dx <= REACH; dx++) {
      const h = levelAt(t, x + dx, z + dz);
      if (h < lo) lo = h;
      if (h > hi) hi = h;
      if (hi - lo >= 2) return true;
    }
  }
  return false;
}
