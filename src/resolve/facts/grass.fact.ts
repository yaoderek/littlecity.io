// Wild grass (catalogue part U): bare grass with nothing on it.

import { key, type CellKey, SCAN_X0, SCAN_Z0, SCAN_X1, SCAN_Z1 } from '@/core/grid';
import { defineFact } from './api';
import { ground, isGrass } from './lib';

export interface WildGrass {
  /**
   * Bare grass: the cell on the terrain top of a grass column (not sand)
   * holding no block and no floor. Ascending.
   */
  cells: readonly CellKey[];
  has(cell: CellKey): boolean;
}

export const wildGrass = defineFact<WildGrass>('wildGrass', (f) => {
  const cells: CellKey[] = [];
  for (let z = SCAN_Z0; z < SCAN_Z1; z++) {
    for (let x = SCAN_X0; x < SCAN_X1; x++) {
      if (!isGrass(f, x, z)) continue;
      const c = key(x, ground(f, x, z), z);
      if (!f.kinds.has(c) && !f.world.floors.has(c)) cells.push(c);
    }
  }
  cells.sort((a, b) => a - b);
  const set = new Set(cells);
  return { cells, has: (c) => set.has(c) };
});
