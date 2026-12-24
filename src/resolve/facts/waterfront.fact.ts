// Waterfront: where you can stand beside open water.

import { columnIndex, DIR4, inColumnBounds, key, keyX, keyZ, SIZE_Y, type CellKey, type Dir4, SCAN_X0, SCAN_Z0, SCAN_X1, SCAN_Z1 } from '@/core/grid';
import { defineFact } from './api';
import { DIRS, openWater, standable } from './lib';

export interface Waterfront {
  /**
   * Cells a person can stand in (standable) on a land column or on a dock
   * deck, with open water in a side-neighbouring column. Ascending.
   */
  cells: readonly CellKey[];
  /** For each waterfront cell, the sides that face open water. */
  sides: ReadonlyMap<CellKey, readonly Dir4[]>;
  has(cell: CellKey): boolean;
}

export const waterfront = defineFact<Waterfront>('waterfront', (f) => {
  const sides = new Map<CellKey, Dir4[]>();
  /** (Platform 33) A column beside has no land: only then can the water there be open. (Most of the land lies inland.) */
  const byWater = (x: number, z: number): boolean => {
    for (const [dx, dz] of DIR4) if (inColumnBounds(x + dx!, z + dz!) && f.terrain.height[columnIndex(x + dx!, z + dz!)] === 0) return true;
    return false;
  };
  const consider = (cell: CellKey): void => {
    if (!standable(f, cell)) return;
    const x = keyX(cell), z = keyZ(cell);
    const wet = DIRS.filter((d) => openWater(f, x + DIR4[d]![0], z + DIR4[d]![1]));
    if (wet.length) sides.set(cell, wet);
  };
  for (let z = SCAN_Z0; z < SCAN_Z1; z++) {
    for (let x = SCAN_X0; x < SCAN_X1; x++) {
      const h = f.terrain.height[columnIndex(x, z)]!;
      if (h > 0) {
        if (h < SIZE_Y && byWater(x, z)) consider(key(x, h, z));
      } else if (h === 0 && f.kinds.get(key(x, 0, z)) === 'dock') consider(key(x, 1, z));
    }
  }
  const cells = [...sides.keys()].sort((a, b) => a - b);
  return { cells, sides, has: (c) => sides.has(c) };
});
