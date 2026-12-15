// A region of the chart, as data (World 07; docs/studio/areas/world/WORLD-PLAN.md §4 and §7). Owner: World.
//
// The chart is sixteen blocks of 256 (../chart.ts `BLOCK`); block (0,0) is the near sea, each other block a region.
// A region is one file, `<id>.region.ts` in this folder, found by its name (./index.ts): nobody edits a list. It
// says its block, its wonder (a slot's id, or null), the wall colours its houses take, and its places, every one
// picked by hand and checked by ./places.test.ts (WORLD-PLAN §2 and §6):
//   - land and pieces at least 12 columns from a block line;
//   - places at least 40 apart middle to middle and 10 edge to edge;
//   - nothing within 24 of a wonder's box;
//   - at most 3,000 place blocks in a region, every structure under 150 cells but the signature place's.
// Its name and its places' names are said by the life layer (src/life/lights/places/regions/<id>.lines.ts), keyed
// `<region>.<place id>`. Road lights and bell buoys (World 06's step 6) are not made yet: `roads` and `buoys` are
// kept for them, empty. Pure data.

import type { RegionPlace } from '../places';

export interface RoadLight {
  id: string;
  x: number;
  z: number;
}

export interface Region {
  /** Its id: the file's name. */
  id: string;
  /** Its block: [column, row] of blocks (../chart.ts `blockOf`). */
  block: [number, number];
  /** The wonder in it (a slot's id), or null. */
  wonder: string | null;
  /** The wall colours (RAMPS.wall indices) its houses take. */
  palette: readonly number[];
  places: readonly RegionPlace[];
  /** Its road lights (none yet). */
  roads: readonly RoadLight[];
  /** Its bell buoys (none yet). */
  buoys: readonly { x: number; z: number }[];
  /** (World 08) Where its name is written on the map (chart columns), clear of its places' names; absent: its block's middle. */
  title?: { x: number; z: number };
}

export const defineRegion = (r: Region): Region => Object.freeze(r);
