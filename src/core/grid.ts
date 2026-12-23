// FROZEN CONTRACT (Stage 0); changed for one world (docs/empire/requests/oneworld.md): the map's size
// is a property of the world open now, 48 by default, up to MAP_MAX. See docs/swarm/CONTRACTS.md.
//
// The grid. A cell (x, y, z) has y up and occupies the world-space box
//   [x, x + 1] × [y * CELL_H, (y + 1) * CELL_H] × [z, z + 1].
// A terrain column of height h fills cells y < h, so its top is at h * CELL_H.

/**
 * The map open now, in columns a side. Live bindings set by setMapSize (one world is open at a time):
 * never copy them into a module-level constant, read them where they are used.
 */
export let SIZE_X = 48;
export let SIZE_Z = 48;
export const SIZE_Y = 64;
/** The island every Free build town stands on. */
export const MAP_DEFAULT = 48;
/** The largest map the keys can name (ten bits an axis: the Empire's hand-made chart, 1024 a side since World 06). */
export const MAP_MAX = 1024;
/** SIZE_X × SIZE_Z. */
export let COLUMNS = 48 * 48;
/** Bumped whenever setMapSize changes the size (the view rebuilds its pools on a change). */
export let mapSizeVersion = 0;
/**
 * Every cell key on the map open now is below this (the length of a key-indexed array). On maps up to
 * 64 wide it is SIZE_Y << 12, as it always was.
 */
export let KEY_LIMIT = SIZE_Y << 12;
/** Opens a map of n × n columns (16–1024): every size-reading function follows from here on. */
export function setMapSize(n: number): void {
  if (!Number.isInteger(n) || n < 16 || n > MAP_MAX) throw new Error(`setMapSize: ${n} is not a map size (16–${MAP_MAX})`);
  if (n === SIZE_X && n === SIZE_Z) return;
  SIZE_X = n;
  SIZE_Z = n;
  COLUMNS = n * n;
  CHUNKS_X = Math.ceil(n / CHUNK);
  CHUNKS_Z = Math.ceil(n / CHUNK);
  KEY_LIMIT = n <= 64 ? SIZE_Y << 12 : key(n - 1, SIZE_Y - 1, n - 1) + 1;
  SCAN_X0 = SCAN_Z0 = 0;
  SCAN_X1 = SCAN_Z1 = n;
  mapSizeVersion++;
}

/**
 * The part of the map a resolve works over (columns x0 ≤ x < x1, z0 ≤ z < z1): the whole map, except
 * while one district of a big world is resolved on its own (src/resolve/districts.ts). Rules and facts
 * that scan the map, or treat its edge as where ships come from and go, read these. Live bindings.
 */
export let SCAN_X0 = 0;
export let SCAN_Z0 = 0;
export let SCAN_X1 = 48;
export let SCAN_Z1 = 48;
/** Runs fn with the scan box set to these columns (clamped to the map), then puts the whole map back. */
export function withScanBox<T>(x0: number, z0: number, x1: number, z1: number, fn: () => T): T {
  const was = [SCAN_X0, SCAN_Z0, SCAN_X1, SCAN_Z1] as const;
  SCAN_X0 = Math.max(0, x0);
  SCAN_Z0 = Math.max(0, z0);
  SCAN_X1 = Math.min(SIZE_X, x1);
  SCAN_Z1 = Math.min(SIZE_Z, z1);
  try {
    return fn();
  } finally {
    [SCAN_X0, SCAN_Z0, SCAN_X1, SCAN_Z1] = was;
  }
}
/** The column is inside the scan box. */
export function inScan(x: number, z: number): boolean {
  return x >= SCAN_X0 && z >= SCAN_Z0 && x < SCAN_X1 && z < SCAN_Z1;
}
/** World height of one cell (one storey). */
export const CELL_H = 0.8;
/** World y of the sea surface: partway up level 0, below a beach top (h = 1). */
export const SEA_Y = 0.5 * CELL_H;
/** Geometry is chunked by column in CHUNK × CHUNK squares. */
export const CHUNK = 16;

export interface Cell {
  x: number;
  y: number;
  z: number;
}

/**
 * (x & 63) | (z & 63) << 6 | y << 12 | (x >> 6 & 3) << 18 | (z >> 6 & 3) << 20 | (x >> 8 & 1) << 22 | (z >> 8 & 1) << 23
 * | (x >> 9) << 24 | (z >> 9) << 25.
 * Bits 0–17 are the old layout x | z << 6 | y << 12, so on a map up to 64 wide every key is the number it
 * always was (ids, seeds, saves unchanged); bits 0–21 are the one-world layout, so on a map up to 256 wide
 * every key is too (World 01: bits 22 and 23 name the far half of a 512 map), and on a map up to 512 wide every key
 * is the number it was on the 512 chart (World 06: bits 24 and 25 name the far half of a 1024 map). Sorting keys ascending sorts
 * by y, then z, then x within one 64 × 64 quarter; within one column always by y. Adding or taking 1 << 12
 * steps one level up or down.
 */
export type CellKey = number;
/** Returned by neighbour helpers when the neighbour is outside the grid. */
export const NO_CELL: CellKey = -1;

export function key(x: number, y: number, z: number): CellKey {
  return (x & 63) | ((z & 63) << 6) | (y << 12) | (((x >> 6) & 3) << 18) | (((z >> 6) & 3) << 20) | (((x >> 8) & 1) << 22) | (((z >> 8) & 1) << 23) | ((x >> 9) << 24) | ((z >> 9) << 25);
}
export function unkey(k: CellKey): Cell {
  return { x: keyX(k), y: keyY(k), z: keyZ(k) };
}
export function keyX(k: CellKey): number {
  return (k & 63) | ((k >> 12) & 0xc0) | ((k >> 14) & 0x100) | ((k >> 15) & 0x200);
}
export function keyY(k: CellKey): number {
  return (k >> 12) & 63;
}
export function keyZ(k: CellKey): number {
  return ((k >> 6) & 63) | ((k >> 14) & 0xc0) | ((k >> 15) & 0x100) | ((k >> 16) & 0x200);
}
/**
 * A key for a column (x, z), for column sets and maps; not a cell key. Under COL_LIMIT. (The same number as always below
 * 256; bits 16 and 17 name the far half of a 512 map, and bits 18 and 19 the far half of a 1024 map, World 06.)
 */
export function colKey(x: number, z: number): number {
  return x < 256 && z < 256 ? x | (z << 8) : (x & 255) | ((z & 255) << 8) | (((x >> 8) & 1) << 16) | (((z >> 8) & 1) << 17) | ((x >> 9) << 18) | ((z >> 9) << 19);
}
export const COL_LIMIT = 1 << 20;
export function inBounds(x: number, y: number, z: number): boolean {
  return x >= 0 && x < SIZE_X && z >= 0 && z < SIZE_Z && y >= 0 && y < SIZE_Y;
}
export function inColumnBounds(x: number, z: number): boolean {
  return x >= 0 && x < SIZE_X && z >= 0 && z < SIZE_Z;
}
/** Index into per-column arrays (Terrain.height, Terrain.material). */
export function columnIndex(x: number, z: number): number {
  return x + z * SIZE_X;
}
/**
 * A column's (or a grid corner's) own number for a set or a map, on every map and a step beyond its edges: what
 * numbered them x + z * 64 ran columns together on the Empire's chart, and read them back somewhere else.
 */
export function columnKey(x: number, z: number): number {
  return x + z * COLUMN_KEYS;
}
export const columnKeyX = (k: number): number => k % COLUMN_KEYS;
export const columnKeyZ = (k: number): number => Math.floor(k / COLUMN_KEYS);
const COLUMN_KEYS = 4096;

/** 0 N (−z), 1 E (+x), 2 S (+z), 3 W (−x). Quarter turns clockwise seen from above. */
export type Dir4 = 0 | 1 | 2 | 3;
export const N: Dir4 = 0;
export const E: Dir4 = 1;
export const S: Dir4 = 2;
export const W: Dir4 = 3;
/** [dx, dz] per Dir4. */
export const DIR4: readonly (readonly [number, number])[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
export const DIR4_NAMES = ['n', 'e', 's', 'w'] as const;
export function opposite(d: Dir4): Dir4 {
  return ((d + 2) & 3) as Dir4;
}
export function turn(d: Dir4, quarterTurns: number): Dir4 {
  return ((((d + quarterTurns) % 4) + 4) % 4) as Dir4;
}

/** The side neighbour of a cell at the same level, or NO_CELL outside the grid. */
export function neighbor(k: CellKey, d: Dir4): CellKey {
  const x = keyX(k) + DIR4[d]![0];
  const z = keyZ(k) + DIR4[d]![1];
  if (x < 0 || x >= SIZE_X || z < 0 || z >= SIZE_Z) return NO_CELL;
  return key(x, keyY(k), z);
}
/** The cell above, or NO_CELL at the top of the grid. */
export function above(k: CellKey): CellKey {
  return keyY(k) >= SIZE_Y - 1 ? NO_CELL : k + (1 << 12);
}
/** The cell below, or NO_CELL at y = 0. */
export function below(k: CellKey): CellKey {
  return keyY(k) <= 0 ? NO_CELL : k - (1 << 12);
}

/**
 * An edge piece sits on the boundary between two columns at one level.
 * Canonical form: the cell on the west or north of the boundary, plus which
 * of its sides: EdgeKey = CellKey * 2 + (0 = its E side, 1 = its S side).
 */
export type EdgeKey = number;
export function edgeKey(x: number, y: number, z: number, side: 'E' | 'S'): EdgeKey {
  return key(x, y, z) * 2 + (side === 'S' ? 1 : 0);
}
export function unedge(e: EdgeKey): { cell: CellKey; side: 'E' | 'S' } {
  return { cell: e >> 1, side: e & 1 ? 'S' : 'E' };
}
/**
 * The canonical edge on side `d` of a cell (N and W sides belong to the
 * neighbour's S and E). NO_CELL if that would name a cell outside the grid.
 */
export function edgeOf(cell: CellKey, d: Dir4): EdgeKey {
  if (d === E) return cell * 2;
  if (d === S) return cell * 2 + 1;
  const n = neighbor(cell, d);
  if (n === NO_CELL) return NO_CELL;
  return d === W ? n * 2 : n * 2 + 1;
}
/** The two cells an edge separates: [west or north cell, east or south cell (NO_CELL if outside)]. */
export function edgeCells(e: EdgeKey): readonly [CellKey, CellKey] {
  const cell = e >> 1;
  return [cell, neighbor(cell, e & 1 ? S : E)];
}

/** World-space position of a cell's minimum corner. */
export function cellOrigin(k: CellKey): [number, number, number] {
  return [keyX(k), keyY(k) * CELL_H, keyZ(k)];
}
/** World-space centre of a cell's floor (bottom face). */
export function cellFloorCenter(k: CellKey): [number, number, number] {
  return [keyX(k) + 0.5, keyY(k) * CELL_H, keyZ(k) + 0.5];
}

export interface Chunk {
  /** Chunk coordinates (column / CHUNK). */
  cx: number;
  cz: number;
  /** Inclusive column range. */
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}
export let CHUNKS_X = Math.ceil(SIZE_X / CHUNK);
export let CHUNKS_Z = Math.ceil(SIZE_Z / CHUNK);
export function chunkOf(x: number, z: number): Chunk {
  return chunkAt(Math.floor(x / CHUNK), Math.floor(z / CHUNK));
}
export function chunkAt(cx: number, cz: number): Chunk {
  return {
    cx,
    cz,
    x0: cx * CHUNK,
    z0: cz * CHUNK,
    x1: Math.min(SIZE_X, (cx + 1) * CHUNK) - 1,
    z1: Math.min(SIZE_Z, (cz + 1) * CHUNK) - 1,
  };
}
export function allChunks(): Chunk[] {
  const out: Chunk[] = [];
  for (let cz = 0; cz < CHUNKS_Z; cz++) for (let cx = 0; cx < CHUNKS_X; cx++) out.push(chunkAt(cx, cz));
  return out;
}
