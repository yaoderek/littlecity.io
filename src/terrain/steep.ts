// (World 17b, 19) Which land is steep bare rock: drawn as square-cut rock (src/gen/terrain/crag.ts), with nothing strewn on it.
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

/**
 * steepRock of a box of columns at once (x0, z0, w by d; 1 where it is), or null where there is none: the lowest and
 * the highest level round each are found along the rows, then down them, not in a square of 49 for every column.
 */
export function steepBox(t: Terrain, x0: number, z0: number, w: number, d: number): Uint8Array | null {
  if (!cragMap()) return null;
  const out = new Uint8Array(w * d);
  let any = false;
  for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) {
    if (!inColumnBounds(x0 + x, z0 + z)) continue;
    const i = columnIndex(x0 + x, z0 + z);
    if (t.material[i] === MAT.rock && t.height[i]! >= 1) any = (out[x + z * w] = 1) === 1;
  }
  if (!any) return null;
  const D = d + 2 * REACH, lo = new Uint8Array(w * D), hi = new Uint8Array(w * D), row = new Uint8Array(w + 2 * REACH);
  for (let z = 0; z < D; z++) {
    for (let x = 0; x < row.length; x++) row[x] = levelAt(t, x0 - REACH + x, z0 - REACH + z);
    for (let x = 0; x < w; x++) {
      let l = 255, h = 0;
      for (let k = 0; k <= 2 * REACH; k++) {
        const v = row[x + k]!;
        if (v < l) l = v;
        if (v > h) h = v;
      }
      lo[x + z * w] = l;
      hi[x + z * w] = h;
    }
  }
  any = false;
  for (let i = 0; i < out.length; i++) {
    if (out[i] === 0) continue;
    let l = 255, h = 0;
    for (let k = 0, j = i; k <= 2 * REACH; k++, j += w) {
      if (lo[j]! < l) l = lo[j]!;
      if (hi[j]! > h) h = hi[j]!;
    }
    if (h - l >= 2) any = true;
    else out[i] = 0;
  }
  return any ? out : null;
}
