// The chart's waters as the sea's life reads them (Life 01): at a column, land or water, how deep (World 09's shelf:
// 0 the deep, 1 a shoal just under the surface) and how warm (World 10's waters: -1 the cold north and east, 0 mild,
// 1 the warm west and south; src/render/worldmap.ts `waterWarmth`). Every kind of life near her asks it where it
// may be: dolphins on warm and mild shelves, whales in the deep, seals and floes in the cold, turtles on warm shoals.
// Pure: a reader over the terrain the town is given (its shelf is the Empire chart's; without one, all is shelf).

import { MAT, type Terrain } from '@/core/world';
import { waterWarmth } from '@/render/worldmap';

export type Climate = 'cold' | 'mild' | 'warm';
export type Band = 'deep' | 'shelf' | 'shoal';

/** Where a water's climate and depth band begin (World 10's own map bands: worldmap.ts DEPTH_BANDS 0.3 and 0.84). */
export const WATERS = {
  /** Warmth below this: the cold waters; above `warm`: the warm. */
  cold: -0.35,
  warm: 0.35,
  /** Depth (0 deep, 1 surface) below `shelf`: the deep sea; from `shoal`: shoals and reefs. */
  shelf: 0.3,
  shoal: 0.84,
} as const;

export const climateOf = (w: number): Climate => (w < WATERS.cold ? 'cold' : w > WATERS.warm ? 'warm' : 'mild');
export const bandOf = (d: number): Band => (d < WATERS.shelf ? 'deep' : d >= WATERS.shoal ? 'shoal' : 'shelf');

export interface Waters {
  readonly size: number;
  /** The ground's level at a column (0: water; outside the chart: 0). */
  level(x: number, z: number): number;
  /** The ground's material (MAT) at a column. */
  material(x: number, z: number): number;
  water(x: number, z: number): boolean;
  /** 0 the deep to 1 a shoal (1 off the chart's shelf: none known). */
  depth(x: number, z: number): number;
  /** -1 cold to 1 warm. */
  warmth(x: number, z: number): number;
  climate(x: number, z: number): Climate;
  band(x: number, z: number): Band;
  /** No land within `r` columns of (x, z). */
  open(x: number, z: number, r: number): boolean;
  /** A land column with water beside it (one of its four). */
  coast(x: number, z: number): boolean;
}

/** Warmth is read a block of 16 columns at a time (it changes over hundreds), kept as it is read. */
const WARM_CELL = 16;

export function watersOf(terrain: Pick<Terrain, 'height' | 'material' | 'shelf'>): Waters {
  const { height, material, shelf } = terrain;
  const size = Math.round(Math.sqrt(height.length));
  const warmCells = new Map<number, number>();
  const inside = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < size && z < size;
  const level = (x: number, z: number): number => {
    const cx = Math.floor(x), cz = Math.floor(z);
    return inside(cx, cz) ? height[cx + cz * size]! : 0;
  };
  const water = (x: number, z: number): boolean => level(x, z) === 0;
  const depth = (x: number, z: number): number => {
    const cx = Math.floor(x), cz = Math.floor(z);
    if (!shelf || !inside(cx, cz)) return 1;
    return shelf[cx + cz * size]! / 255;
  };
  const warmth = (x: number, z: number): number => {
    const i = Math.floor(x / WARM_CELL), j = Math.floor(z / WARM_CELL);
    const k = i * 4096 + j;
    let w = warmCells.get(k);
    if (w === undefined) warmCells.set(k, (w = waterWarmth((i + 0.5) * WARM_CELL, (j + 0.5) * WARM_CELL)));
    return w;
  };
  return {
    size,
    level,
    material: (x, z) => {
      const cx = Math.floor(x), cz = Math.floor(z);
      return inside(cx, cz) ? material[cx + cz * size]! : MAT.water;
    },
    water,
    depth,
    warmth,
    climate: (x, z) => climateOf(warmth(x, z)),
    band: (x, z) => bandOf(depth(x, z)),
    open(x, z, r) {
      const cx = Math.floor(x), cz = Math.floor(z);
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dz * dz <= r * r + r && !water(cx + dx, cz + dz)) return false;
      return true;
    },
    coast(x, z) {
      if (water(x, z)) return false;
      return water(x + 1, z) || water(x - 1, z) || water(x, z + 1) || water(x, z - 1);
    },
  };
}
