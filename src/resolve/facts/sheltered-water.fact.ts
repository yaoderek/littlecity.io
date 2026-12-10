// Sheltered water: open water with land or dock on two or more sides.

import { columnIndex, DIR4, inColumnBounds, key, type CellKey, SCAN_X0, SCAN_Z0, SCAN_X1, SCAN_Z1 } from '@/core/grid';
import { defineFact } from './api';
import { openWater } from './lib';

export interface ShelteredWater {
  /** Sea-level cells (y = 0) of open-water columns with land or a dock on 2+ sides. Ascending. */
  cells: readonly CellKey[];
  /** How many of the four sides are land or dock, per sheltered cell. */
  sides: ReadonlyMap<CellKey, number>;
  has(cell: CellKey): boolean;
}

export const shelteredWater = defineFact<ShelteredWater>('shelteredWater', (f) => {
  const sides = new Map<CellKey, number>();
  const firm = (x: number, z: number): boolean =>
    inColumnBounds(x, z) && (f.terrain.height[columnIndex(x, z)]! > 0 || f.kinds.get(key(x, 0, z)) === 'dock');
  for (let z = SCAN_Z0; z < SCAN_Z1; z++) {
    for (let x = SCAN_X0; x < SCAN_X1; x++) {
      if (!openWater(f, x, z)) continue;
      let n = 0;
      for (const [dx, dz] of DIR4) if (firm(x + dx!, z + dz!)) n++;
      if (n >= 2) sides.set(key(x, 0, z), n);
    }
  }
  const cells = [...sides.keys()].sort((a, b) => a - b);
  return { cells, sides, has: (c) => sides.has(c) };
});
