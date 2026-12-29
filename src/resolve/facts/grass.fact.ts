// Wild grass (catalogue part U): bare grass with nothing on it.

import { columnIndex, key, keyX, keyY, keyZ, NO_CELL, type CellKey, SCAN_X0, SCAN_Z0, SCAN_X1, SCAN_Z1, SIZE_X } from '@/core/grid';
import { MAT } from '@/core/world';
import { OwnLand } from '../own-land';
import { defineFact, type Facts } from './api';

export interface WildGrass {
  /**
   * Bare grass: the cell on the terrain top of a grass column (not sand)
   * holding no block and no floor. Ascending.
   */
  cells: readonly CellKey[];
  has(cell: CellKey): boolean;
  /** (Platform 33) The column has such a cell, on its ground: at most one does. */
  at(x: number, z: number): boolean;
}

/**
 * For each column of the scan box, a row of them after another: the level of the bare grass on its ground, 0 where there
 * is none. (Platform 33) Marked for every column, then taken off where something lies on its ground: a district has ten
 * times as many columns as pieces, and both maps were asked about each. (By itself, so that what the fact answers with
 * holds this small table and not the land's own, 1 MB a district on the Empire's chart.)
 */
function bareTops(f: Facts): Uint8Array {
  const X0 = SCAN_X0, Z0 = SCAN_Z0, X1 = SCAN_X1, Z1 = SCAN_Z1, wide = Math.max(0, X1 - X0);
  const tops = new Uint8Array(wide * Math.max(0, Z1 - Z0)), land = f.terrain;
  // (Platform 41) A district's own columns as it holds them: its tables of the whole map were laid out for this alone, 2 MB each time.
  if (land instanceof OwnLand && !land.laidOut)
    for (let k = 0; k < land.own.length; k++) {
      const c = land.own[k]!, x = c % SIZE_X, z = (c - x) / SIZE_X;
      if (land.grounds[k] === MAT.grass && x >= X0 && x < X1 && z >= Z0 && z < Z1) tops[x - X0 + (z - Z0) * wide] = land.heights[k]!;
    }
  else for (let z = Z0, j = 0; z < Z1; z++) for (let x = X0; x < X1; x++, j++) {
    const i = columnIndex(x, z);
    if (land.material[i] === MAT.grass) tops[j] = land.height[i]!;
  }
  const off = (_: unknown, c: CellKey): void => {
    const x = keyX(c), z = keyZ(c), j = x - X0 + (z - Z0) * wide;
    if (x >= X0 && x < X1 && z >= Z0 && z < Z1 && keyY(c) === tops[j]) tops[j] = 0;
  };
  f.kinds.forEach(off);
  f.world.floors.forEach(off);
  return tops;
}

export const wildGrass = defineFact<WildGrass>('wildGrass', (f) => {
  const X0 = SCAN_X0, Z0 = SCAN_Z0, X1 = SCAN_X1, Z1 = SCAN_Z1, wide = Math.max(0, X1 - X0);
  const tops = bareTops(f);
  const top = (x: number, z: number): number => (x >= X0 && x < X1 && z >= Z0 && z < Z1 ? tops[x - X0 + (z - Z0) * wide]! : 0);
  let n = 0;
  for (let i = 0; i < tops.length; i++) if (tops[i]! > 0) n++;
  const keys = new Int32Array(n);
  n = 0;
  for (let z = Z0; z < Z1; z++) for (let x = X0; x < X1; x++) if (top(x, z) > 0) keys[n++] = key(x, top(x, z), z);
  return {
    cells: Array.from(keys.sort()),
    has: (c) => c !== NO_CELL && top(keyX(c), keyZ(c)) > 0 && top(keyX(c), keyZ(c)) === keyY(c),
    at: (x, z) => top(x, z) > 0,
  };
});
