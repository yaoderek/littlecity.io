// Content keys and cross-resolve memos (Polish: incremental facts). Not a
// fact file itself; the per-resolve column table is cached on the Facts
// object through `contentKeys`, defined below with defineFact.
//
// A column key is a 64-bit hash (two independent 32-bit lanes) of everything
// the shape-stage base holds in one column: its terrain height and material,
// every block in it (placed kind, colour, rot, house style, resolved kind, block
// structure id), every floor (kind, floor structure id) and every edge piece
// whose canonical (west or north) cell lies in it (kind, run id). Per-item
// hashes are summed, so the key does not depend on map order. The world seed
// salts every column (it seeds structure personalities).
//
// A region key is the XOR of the column keys in a rectangle, read in O(1)
// from a 2D prefix table. Two regions with equal keys hold the same content,
// barring a 64-bit collision.
//
// RegionMemo keeps per-structure results across resolves: a fact computes a
// structure's entry from the columns within some reach of it, keys it by
// that rectangle's region key, and reuses the entry while the key is equal.
// The memo is pure from the outside: same content, same value.

import { columnIndex, keyX, keyZ, SIZE_X, SIZE_Z, type CellKey, type EdgeKey, SCAN_X0, SCAN_Z0, SCAN_X1, SCAN_Z1 } from '@/core/grid';
import type { Terrain } from '@/core/world';
import { OwnLand } from '../own-land';
import { defineFact, type Facts } from './api';

function mix(h: number, k: number): number {
  k = Math.imul(k | 0, 0xcc9e2d51);
  k = (k << 15) | (k >>> 17);
  k = Math.imul(k, 0x1b873593);
  h ^= k;
  h = (h << 13) | (h >>> 19);
  return (Math.imul(h, 5) + 0xe6546b64) | 0;
}
function fmix(h: number): number {
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h | 0;
}

const SEED_A = 0x3c6ef372;
const SEED_B = 0x5be0cd19 | 0;

const stringCodes = new Map<string, number>();
/** A small stable code per string (kind names), the same for the life of the page. */
function code(s: string | undefined): number {
  if (s === undefined) return 0;
  let c = stringCodes.get(s);
  if (c === undefined) stringCodes.set(s, (c = stringCodes.size + 1));
  return c;
}

export interface ContentKeys {
  /** Writes the key of the columns x0..x1 × z0..z1 (clamped to the map) into `out`. */
  region(x0: number, z0: number, x1: number, z1: number, out: RegionKey): RegionKey;
  /** The key of a structure's bounding columns grown by `reach` on every side. */
  around(cells: readonly CellKey[], reach: number, out: RegionKey, edges?: readonly EdgeKey[]): RegionKey;
}

export interface RegionKey {
  a: number;
  b: number;
}

export function regionKey(): RegionKey {
  return { a: 0, b: 0 };
}

/** Folds a number (a tunable the value depends on) into a key. */
export function saltKey(k: RegionKey, n: number): RegionKey {
  k.a = fmix(mix(k.a, n));
  k.b = fmix(mix(k.b ^ 0x2545f491, n));
  return k;
}

/** Lands whose lanes are kept: the district being built in and a few beside it. */
const LANDS_MOST = 4;
let lands: { land: Terrain; box: readonly number[]; seed: number; lanes: readonly [Int32Array, Int32Array] }[] = [];
/**
 * The land's share of the scan box's column keys. (Platform 33) A district's own land is the same object until it is dug,
 * and never written to (../own-land.ts): its share, more than half of the work, is kept for the houses laid on it.
 */
function landLanes(t: Terrain, seed: number): readonly [Int32Array, Int32Array] {
  const box = [SCAN_X0, SCAN_Z0, SCAN_X1, SCAN_Z1];
  const had = lands.find((l) => l.land === t && l.seed === seed && l.box.every((v, i) => v === box[i]));
  if (had) return had.lanes;
  const n = Math.max(0, SCAN_X1 - SCAN_X0) * Math.max(0, SCAN_Z1 - SCAN_Z0), a = new Int32Array(n), b = new Int32Array(n);
  const { height, material } = t;
  for (let z = SCAN_Z0, j = 0; z < SCAN_Z1; z++) {
    for (let x = SCAN_X0; x < SCAN_X1; x++, j++) {
      const col = columnIndex(x, z);
      a[j] = mix(mix(mix(mix(SEED_A, seed), col), height[col]!), material[col]!);
      b[j] = mix(mix(mix(mix(SEED_B, material[col]!), height[col]!), col), seed);
    }
  }
  const lanes = [a, b] as const;
  if (t instanceof OwnLand) lands = [{ land: t, box, seed, lanes }, ...lands.slice(0, LANDS_MOST - 1)];
  return lanes;
}

export const contentKeys = defineFact<ContentKeys>('contentKeys', (f) => buildContentKeys(f));

function buildContentKeys(f: Facts): ContentKeys {
  // (Platform 18) Every table is the scan box's, not the map's: on the big world's 1024 chart each district's
  // facts made four whole-map tables (16 MB) for the few thousand columns they read. Read outside the box the
  // tables answer what the whole-map ones held there: nothing (0).
  const X0 = SCAN_X0, Z0 = SCAN_Z0, X1 = SCAN_X1, Z1 = SCAN_Z1;
  const bw = Math.max(0, X1 - X0), bh = Math.max(0, Z1 - Z0);
  const accA = new Int32Array(bw * bh);
  const accB = new Int32Array(bw * bh);
  const add = (x: number, z: number, x1: number, x2: number, x3: number, x4: number, x5: number, x6: number): void => {
    if (x < X0 || x >= X1 || z < Z0 || z >= Z1) return; // never read
    let a = mix(mix(mix(mix(mix(mix(SEED_A, x1), x2), x3), x4), x5), x6);
    let b = mix(mix(mix(mix(mix(mix(SEED_B, x6), x5), x4), x3), x2), x1);
    a = fmix(a);
    b = fmix(b);
    const j = (z - Z0) * bw + (x - X0);
    accA[j] = (accA[j]! + a) | 0;
    accB[j] = (accB[j]! + b) | 0;
  };
  const { world, kinds, structureAt, floorAt, edgeAt } = f;
  for (const [c, block] of world.blocks) {
    const sid = structureAt.get(c);
    add(keyX(c), keyZ(c), 1, c, code(block.kind) * 64 + block.color, block.rot + (block.style ?? 0) * 8 + (block.ruin ?? 0) * 128 + (block.front ?? 0) * 65536, code(kinds.get(c)), sid === undefined ? -1 : sid);
  }
  // Resolved kinds of cells with no placed block (none today; cheap insurance).
  if (kinds.size !== world.blocks.size) {
    for (const [c, k] of kinds) if (!world.blocks.has(c)) add(keyX(c), keyZ(c), 2, c, code(k), structureAt.get(c) ?? -1, 0, 0);
  }
  for (const [c, k] of world.floors) add(keyX(c), keyZ(c), 3, c, code(k), floorAt.get(c) ?? -1, 0, 0);
  for (const [e, k] of world.edges) {
    const c = e >> 1;
    add(keyX(c), keyZ(c), 4, e, code(k), edgeAt.get(e) ?? -1, 0, 0);
  }
  const t = f.terrain;
  const seed = world.seed | 0;
  // Prefix XOR tables: prefix row z + 1 and column x + 1 hold column (x, z). Only prefix columns X0..X1 and rows
  // Z0..Z1 are kept (W wide); every other entry of the whole-map table stayed 0.
  const W = bw + 1;
  const pa = new Int32Array(W * (bh + 1));
  const pb = new Int32Array(W * (bh + 1));
  const [la, lb] = landLanes(t, seed);
  for (let z = 0, j = 0, i = W + 1; z < bh; z++, i++) {
    // (`ra`, `rb`: the row's own columns so far.)
    for (let x = 0, ra = 0, rb = 0; x < bw; x++, j++, i++) {
      pa[i] = (ra ^= fmix(mix(la[j]!, accA[j]!))) ^ pa[i - W]!;
      pb[i] = (rb ^= fmix(mix(lb[j]!, accB[j]!))) ^ pb[i - W]!;
    }
  }
  /**
   * The table's entry at prefix column px, row pz. (Platform 42) Past the box's edge it is the edge's: the columns out there
   * add nothing. It answered 0, so a structure whose reach went over its district's edge lost corners of its rectangle and
   * had one key whatever was done to it: a wonder shot at kept the hash of an earlier hit (and the page, finding the
   * worker's true one another, worked every town out itself from then on). Free's box is its whole map: no edge is passed.
   */
  const at = (p: Int32Array, px: number, pz: number): number => p[(Math.min(Z1, Math.max(Z0, pz)) - Z0) * W + Math.min(X1, Math.max(X0, px)) - X0]!;
  const keys: ContentKeys = {
    region(x0, z0, x1, z1, out) {
      x0 = Math.max(0, x0);
      z0 = Math.max(0, z0);
      x1 = Math.min(SIZE_X - 1, x1);
      z1 = Math.min(SIZE_Z - 1, z1);
      if (x1 < x0 || z1 < z0) {
        out.a = out.b = 0;
        return out;
      }
      out.a = at(pa, x1 + 1, z1 + 1) ^ at(pa, x0, z1 + 1) ^ at(pa, x1 + 1, z0) ^ at(pa, x0, z0);
      out.b = at(pb, x1 + 1, z1 + 1) ^ at(pb, x0, z1 + 1) ^ at(pb, x1 + 1, z0) ^ at(pb, x0, z0);
      return out;
    },
    around(cells, reach, out, edges) {
      let x0 = 1e9,
        z0 = 1e9,
        x1 = -1,
        z1 = -1;
      for (const c of cells) {
        const x = keyX(c);
        const z = keyZ(c);
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (z < z0) z0 = z;
        if (z > z1) z1 = z;
      }
      // An edge piece lies between its canonical (west or north) cell and the one east or south of it.
      if (edges) {
        for (const e of edges) {
          const x = keyX(e >> 1);
          const z = keyZ(e >> 1);
          if (x < x0) x0 = x;
          if (z < z0) z0 = z;
          if (x + (e & 1 ? 0 : 1) > x1) x1 = x + (e & 1 ? 0 : 1);
          if (z + (e & 1 ? 1 : 0) > z1) z1 = z + (e & 1 ? 1 : 0);
        }
      }
      return keys.region(x0 - reach, z0 - reach, x1 + reach, z1 + reach, out);
    },
  };
  return keys;
}

interface MemoEntry<V> {
  a: number;
  b: number;
  value: V;
}

/**
 * Per-structure values kept across resolves, keyed by a region key. Call
 * `begin()` once at the start of each computation; `get` finds an entry
 * from the last two computations (so a ghost preview between two edits
 * does not flush the town's entries); `put` stores one for the next.
 */
export class RegionMemo<V> {
  private cur = new Map<number, MemoEntry<V>>();
  private prev = new Map<number, MemoEntry<V>>();
  private prev2 = new Map<number, MemoEntry<V>>();

  begin(): void {
    if (!enabled) return;
    this.prev2 = this.prev;
    this.prev = this.cur;
    this.cur = new Map();
  }

  get(id: number, k: RegionKey): V | undefined {
    if (!enabled) return undefined;
    let e = this.prev.get(id);
    if (!e || e.a !== k.a || e.b !== k.b) e = this.prev2.get(id);
    if (!e || e.a !== k.a || e.b !== k.b) return undefined;
    this.cur.set(id, e);
    return e.value;
  }

  put(id: number, k: RegionKey, value: V): void {
    if (!enabled) return;
    this.cur.set(id, { a: k.a, b: k.b, value });
  }

  /** Forgets everything (tests compare against a cold resolve). */
  clear(): void {
    this.cur = new Map();
    this.prev = new Map();
    this.prev2 = new Map();
  }
}

/** Every memo, so tests can resolve cold. */
const memos: { clear(): void }[] = [];
let enabled = true;
/** False inside withoutMemos (the engine's apply() reuse checks it too). */
export function memosOn(): boolean {
  return enabled;
}
/**
 * Runs `fn` with every cross-resolve memo switched off (nothing read, nothing
 * stored, the warm entries left as they were): a from-scratch resolve.
 */
export function withoutMemos<T>(fn: () => T): T {
  const was = enabled;
  enabled = false;
  try {
    return fn();
  } finally {
    enabled = was;
  }
}
export function registerMemo<T extends { clear(): void }>(m: T): T {
  memos.push(m);
  return m;
}
/** Clears every cross-resolve memo: the next resolve computes everything from scratch. */
export function clearResolveMemos(): void {
  for (const m of memos) m.clear();
}
