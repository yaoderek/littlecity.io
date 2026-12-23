// Wild grass (catalogue part U): bare grass with nothing on it.

import { columnIndex, key, keyX, keyY, keyZ, NO_CELL, type CellKey, SCAN_X0, SCAN_Z0, SCAN_X1, SCAN_Z1 } from '@/core/grid';
import { MAT } from '@/core/world';
import { defineFact } from './api';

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

export const wildGrass = defineFact<WildGrass>('wildGrass', (f) => {
  // (Platform 33) A mark for every column of the scan box, taken off where something lies on its ground: a district has
  // ten times as many columns as pieces, and both maps were asked about each.
  const X0 = SCAN_X0, Z0 = SCAN_Z0, X1 = SCAN_X1, Z1 = SCAN_Z1, wide = Math.max(0, X1 - X0);
  const { height, material } = f.terrain;
  const bare = new Uint8Array(wide * Math.max(0, Z1 - Z0));
  for (let z = Z0; z < Z1; z++) for (let x = X0; x < X1; x++) {
    const i = columnIndex(x, z);
    if (height[i]! > 0 && material[i] === MAT.grass) bare[x - X0 + (z - Z0) * wide] = 1;
  }
  const off = (_: unknown, c: CellKey): void => {
    const x = keyX(c), z = keyZ(c);
    if (x >= X0 && x < X1 && z >= Z0 && z < Z1 && keyY(c) === height[columnIndex(x, z)]) bare[x - X0 + (z - Z0) * wide] = 0;
  };
  f.kinds.forEach(off);
  f.world.floors.forEach(off);
  let n = 0;
  for (let i = 0; i < bare.length; i++) n += bare[i]!;
  const keys = new Int32Array(n);
  n = 0;
  for (let z = Z0; z < Z1; z++) for (let x = X0; x < X1; x++) if (bare[x - X0 + (z - Z0) * wide] === 1) keys[n++] = key(x, height[columnIndex(x, z)]!, z);
  const at = (x: number, z: number): boolean => x >= X0 && x < X1 && z >= Z0 && z < Z1 && bare[x - X0 + (z - Z0) * wide] === 1;
  return {
    cells: Array.from(keys.sort()),
    has: (c) => {
      if (c === NO_CELL) return false;
      const x = keyX(c), z = keyZ(c);
      return at(x, z) && keyY(c) === height[columnIndex(x, z)];
    },
    at,
  };
});
