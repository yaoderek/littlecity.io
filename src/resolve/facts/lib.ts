// Shared helpers for the core facts (not a fact file itself). Everything
// here reads only the Facts base (world, terrain, kinds, structures).

import { columnIndex, edgeOf, inColumnBounds, key, keyX, keyY, keyZ, neighbor, NO_CELL, SIZE_X, SIZE_Y, SIZE_Z, type CellKey, type Dir4, SCAN_X0, SCAN_Z0, SCAN_X1, SCAN_Z1 } from '@/core/grid';
import { KINDS } from '@/core/kinds';
import { MAT } from '@/core/world';
import type { Facts } from './api';

export const DIRS: readonly Dir4[] = [0, 1, 2, 3];

/** Terrain height of a column; 0 outside the map. */
export function ground(f: Facts, x: number, z: number): number {
  return inColumnBounds(x, z) ? f.terrain.height[columnIndex(x, z)]! : 0;
}

export function inTerrain(f: Facts, cell: CellKey): boolean {
  return cell !== NO_CELL && keyY(cell) < f.terrain.height[columnIndex(keyX(cell), keyZ(cell))]!;
}

/** Terrain, or a block whose resolved kind is solid. */
export function solid(f: Facts, cell: CellKey): boolean {
  if (cell === NO_CELL) return false;
  if (inTerrain(f, cell)) return true;
  const k = f.kinds.get(cell);
  return k !== undefined && KINDS[k].solid;
}

/** A block that is a structure in its own right for "facing" purposes: solid, or a building (windmill). */
export function bulky(f: Facts, cell: CellKey): boolean {
  const k = f.kinds.get(cell);
  return k !== undefined && (KINDS[k].solid || KINDS[k].building);
}

/** On a walkable top (terrain top of a land column, or the top of a solid block). */
export function onWalkableTop(f: Facts, cell: CellKey): boolean {
  if (cell === NO_CELL) return false;
  const y = keyY(cell);
  const h = f.terrain.height[columnIndex(keyX(cell), keyZ(cell))]!;
  if (y < h) return false;
  if (y === h) return h > 0;
  const under = cell - (1 << 12);
  const k = f.kinds.get(under);
  return k !== undefined && KINDS[k].solid;
}

/** A person can stand here: on a walkable top, and no solid block in the cell. */
export function standable(f: Facts, cell: CellKey): boolean {
  return onWalkableTop(f, cell) && !solid(f, cell);
}

/** The cell lying on the terrain top of a land column (y = height), or NO_CELL for water or off the map. */
export function groundCell(f: Facts, x: number, z: number): CellKey {
  if (!inColumnBounds(x, z)) return NO_CELL;
  const h = f.terrain.height[columnIndex(x, z)]!;
  return h > 0 && h < SIZE_Y ? key(x, h, z) : NO_CELL;
}

/** The column is open water: terrain height 0 and no block at sea level. */
export function openWater(f: Facts, x: number, z: number): boolean {
  if (!inColumnBounds(x, z)) return false;
  return f.terrain.height[columnIndex(x, z)] === 0 && !f.kinds.has(key(x, 0, z));
}

export function isGrass(f: Facts, x: number, z: number): boolean {
  return inColumnBounds(x, z) && f.terrain.height[columnIndex(x, z)]! > 0 && f.terrain.material[columnIndex(x, z)] === MAT.grass;
}

/** The edge piece on side `d` of a cell, if any. */
export function edgeBetween(f: Facts, cell: CellKey, d: Dir4): 'fence' | 'wall' | undefined {
  const e = edgeOf(cell, d);
  return e === NO_CELL ? undefined : f.world.edges.get(e);
}

/** The cell `steps` cells away in direction `d` at the same level, or NO_CELL. */
export function step(cell: CellKey, d: Dir4, steps: number): CellKey {
  let c = cell;
  for (let i = 0; i < steps && c !== NO_CELL; i++) c = neighbor(c, d);
  return c;
}

/** Bounding box of a set of cells (columns and levels, inclusive). */
export interface Box {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  y0: number;
  y1: number;
}
export function boxOf(cells: readonly CellKey[]): Box {
  const b: Box = { x0: Infinity, z0: Infinity, x1: -1, z1: -1, y0: Infinity, y1: -1 }; // (World 06: was 99, a 48 map's)
  for (const c of cells) {
    const x = keyX(c), y = keyY(c), z = keyZ(c);
    if (x < b.x0) b.x0 = x;
    if (x > b.x1) b.x1 = x;
    if (z < b.z0) b.z0 = z;
    if (z > b.z1) b.z1 = z;
    if (y < b.y0) b.y0 = y;
    if (y > b.y1) b.y1 = y;
  }
  return b;
}

/** The largest k such that a k × k square of `cells` lies at one level. */
export function largestSquare(cells: readonly CellKey[]): number {
  if (!cells.length) return 0;
  // Dynamic programming over the cells' bounding columns only, one level at a time.
  const box = boxOf(cells);
  const w = box.x1 - box.x0 + 1;
  const d = box.z1 - box.z0 + 1;
  const levels = box.y1 - box.y0 + 1;
  const at = new Uint8Array(w * d * levels);
  for (const c of cells) at[(keyY(c) - box.y0) * w * d + (keyZ(c) - box.z0) * w + keyX(c) - box.x0] = 1;
  let best = 0;
  const dp = new Uint8Array(w * d);
  for (let y = 0; y < levels; y++) {
    const base = y * w * d;
    for (let z = 0; z < d; z++) {
      for (let x = 0; x < w; x++) {
        const i = z * w + x;
        if (!at[base + i]) {
          dp[i] = 0;
          continue;
        }
        const v = x > 0 && z > 0 ? 1 + Math.min(dp[i - 1]!, dp[i - w]!, dp[i - 1 - w]!) : 1;
        dp[i] = v;
        if (v > best) best = v;
      }
    }
  }
  return best;
}

/** Cells of a region with a side neighbour (same level) outside the region. */
export function edgeCellsOf(cells: readonly CellKey[]): CellKey[] {
  const set = new Set(cells);
  return cells.filter((c) => DIRS.some((d) => !set.has(neighbor(c, d))));
}

/** A per-column distance field (4-connected steps). NONE where no source is reachable. */
export interface ColumnDistance {
  /** Steps from column (x, z) to the nearest source column; NONE off the map or with no source. */
  at(x: number, z: number): number;
}
export const NONE = 0xffff;

/** columnDistance's queues, one per depth of call (see there). */
const queues: Int32Array[] = [];
let queueDepth = 0;

export function columnDistance(isSource: (x: number, z: number) => boolean): ColumnDistance {
  // (Platform 18) The grid is the scan box's, not the map's: a district of the big world's 1024 chart made a 2 MB
  // grid (filled, so all of it touched) for each distance, five or more a district. Outside the box the map's
  // grid only ever held NONE, and so does `at`.
  const X0 = SCAN_X0, Z0 = SCAN_Z0, X1 = SCAN_X1, Z1 = SCAN_Z1;
  const bw = Math.max(0, X1 - X0), bh = Math.max(0, Z1 - Z0);
  const n = bw * bh;
  const grid = new Uint16Array(n).fill(NONE);
  // (Perf, Lights: the queue is a typed array kept between calls, and nothing is made per column: on a 256
  // world this made about 8 MB of garbage an edit. A column is queued once at most, so n is room enough; one
  // kept per depth of call, for an isSource that asks another distance.)
  let queue = queues[queueDepth];
  if (!queue || queue.length < n) queue = queues[queueDepth] = new Int32Array(n);
  queueDepth++;
  let tail = 0;
  try {
    for (let z = Z0; z < Z1; z++) {
      for (let x = X0; x < X1; x++) {
        if (isSource(x, z)) {
          const j = (z - Z0) * bw + (x - X0);
          grid[j] = 0;
          queue[tail++] = j;
        }
      }
    }
  } finally {
    queueDepth--;
  }
  for (let q = 0; q < tail; q++) {
    const i = queue[q]!;
    const x = i % bw;
    const z = (i / bw) | 0;
    const d = grid[i]! + 1;
    // Within the scan box (the whole map, or one district of a big world).
    if (x > 0 && grid[i - 1]! > d) {
      grid[i - 1] = d;
      queue[tail++] = i - 1;
    }
    if (x < bw - 1 && grid[i + 1]! > d) {
      grid[i + 1] = d;
      queue[tail++] = i + 1;
    }
    if (z > 0 && grid[i - bw]! > d) {
      grid[i - bw] = d;
      queue[tail++] = i - bw;
    }
    if (z < bh - 1 && grid[i + bw]! > d) {
      grid[i + bw] = d;
      queue[tail++] = i + bw;
    }
  }
  return { at: (x, z) => (x >= X0 && x < X1 && z >= Z0 && z < Z1 ? grid[(z - Z0) * bw + (x - X0)]! : NONE) };
}

/** Groups items into a Map of lists. */
export function pushTo<K, V>(m: Map<K, V[]>, k: K, v: V): void {
  const list = m.get(k);
  if (list) list.push(v);
  else m.set(k, [v]);
}
