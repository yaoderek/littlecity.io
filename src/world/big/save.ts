// One world's save (design 16; plan Review Focus 4). Owner: Engine.
//
// An empire is kept as one record: the seed its world was generated from (the land, its finds and its
// plan come back from the seed), the player's pieces and reshaped land, what has been seen through the
// mist, and the empire's own state (kept as it is; later stages fill it). Plain data that IndexedDB
// stores as it is. Reading a record never throws: a damaged piece is dropped and counted (the empire
// opens repaired); a record that cannot be read at all, or one made by a newer version, is refused
// (`readRecord` says which) and the caller keeps it untouched.
//
// (World 01.) A record made on a smaller map (an Empire saved before the chart: 256 a side) opens on the map open
// now when that is wider: its pieces keep their cells (a cell's key is the same number on both), and its reshaped
// land and what it had seen are moved to the same columns of the wider map. (World 06: a record of the 512 chart opens on
// the 1024 one the same way; its pieces below 512 keep their keys, @/core/grid `key`.)
//
// (World 06) `ground`: the columns under her own pieces beyond the near sea, as they stood (height and material).
// The world beyond the near sea comes back from the seed, and may be laid anew (./relay.ts); her ground is put back
// over it when the record opens, so nothing of hers ever floats or sinks.

import { cellInGrid, validPlacedKind } from '@/world/world';
import { EDGE_KINDS, FLOOR_KINDS, type EdgeKind, type FloorKind, type PlacedKind } from '@/core/kinds';
import { SIZE_X, SIZE_Z, type CellKey, type EdgeKey } from '@/core/grid';
import { colorsOf } from '@/core/whole';
import type { Block, Front, Rot, World } from '@/core/world';
import { CHART_SIZE_4, NEAR_SIZE } from './chart';
import { RIDGE_TOP } from './geography/ridges';

/** This code reads records of every version up to this one. */
export const RECORD_VERSION = 3;
/**
 * (World 17) The version a record is written as: 2 for an Empire of landing 8 on, whose number a build before it reads as
 * landing 1 (it would lay her town on another world's ground and save it so); at 2 that build leaves it untouched. An
 * older Empire is written as it always was. (Platform 37) 3 from landing 15 on, for the same reason: the build of landing
 * 14 reads up to 2. A build from this one on also refuses a landing it does not know (src/app/lights.ts), so the next
 * number needs no new version.
 */
const versionOf = (state: Record<string, unknown>): number => (typeof state.landing !== 'number' || state.landing < 8 ? 1 : state.landing < 15 ? 2 : 3);

export interface EmpireRecord {
  v: number;
  /** Which empire (one per browser today: 'main'). */
  id: string;
  /** The world's seed (generateEmpireWorld). */
  seed: number;
  size: number;
  nextSeq: number;
  /** [cell, kind, colour, rot, seq, style, ruin] per block. */
  blocks: [number, string, number, number, number, number, number, number?][];
  floors: [number, string][];
  edges: [number, string][];
  /** Reshaped land: [column index, height]. */
  land: [number, number][];
  /** What has been seen through the mist: size × size, 0 not yet, else seen (src/empire/light.ts). */
  seen: Uint8Array;
  /** The empire's own state (later stages): kept as it is. */
  state: Record<string, unknown>;
  /** (World 06) The ground under her pieces beyond the near sea: [column index, height, material]. */
  ground?: [number, number, number][];
  /** When it was written (ms since 1970), for the newer of two copies. */
  saved: number;
}

export function toRecord(id: string, w: World, size: number, seen: Uint8Array, state: Record<string, unknown>, now: number, ground: [number, number, number][] = []): EmpireRecord {
  return {
    v: versionOf(state),
    id,
    seed: w.seed,
    size,
    nextSeq: w.nextSeq,
    blocks: [...w.blocks].map(([c, b]) => [c, b.kind, b.color, b.rot, b.seq, b.style ?? 0, b.ruin ?? 0, ...(b.front ? ([b.front] as [number]) : ([] as []))]),
    floors: [...w.floors],
    edges: [...w.edges],
    land: [...(w.terrainEdits ?? [])],
    seen: seen.slice(),
    state,
    ...(ground.length ? { ground } : {}),
    saved: now,
  };
}

export type ReadResult =
  | { ok: true; world: World; seen: Uint8Array; state: Record<string, unknown>; dropped: number; ground: [number, number, number][] }
  | { ok: false; why: 'newer' | 'damaged' };

const isInt = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n);

/** The world in a record (the map must be open at the record's size, or wider). */
export function readRecord(r: unknown): ReadResult {
  try {
    const rec = r as Partial<EmpireRecord> | null;
    if (!rec || typeof rec !== 'object' || !isInt(rec.v) || rec.v < 1) return { ok: false, why: 'damaged' };
    if (rec.v > RECORD_VERSION) return { ok: false, why: 'newer' };
    if (!isInt(rec.seed) || !isInt(rec.size) || (rec.size !== SIZE_X && !((rec.size === NEAR_SIZE || rec.size === CHART_SIZE_4) && SIZE_X > rec.size)) || !Array.isArray(rec.blocks)) return { ok: false, why: 'damaged' };
    let dropped = 0;
    const blocks = new Map<CellKey, Block>();
    let top = 0;
    for (const b of rec.blocks) {
      const [c, kind, color, rot, seq, style, ruin, front] = Array.isArray(b) ? b : [];
      const ok = cellInGrid(c) && validPlacedKind(kind) && isInt(color) && color >= 0 && color < colorsOf(kind) && isInt(rot) && rot >= 0 && rot < 4 && isInt(seq) && seq > 0 && !blocks.has(c);
      if (!ok) {
        dropped++;
        continue;
      }
      const block: Block = { kind: kind as PlacedKind, color, rot: rot as Rot, seq };
      if (isInt(style) && style > 0) block.style = style;
      if (isInt(ruin) && ruin > 0) block.ruin = ruin;
      if (isInt(front) && front >= 1 && front <= 4) block.front = front as Front;
      blocks.set(c, block);
      top = Math.max(top, seq);
    }
    const floors = new Map<CellKey, FloorKind>();
    for (const f of Array.isArray(rec.floors) ? rec.floors : []) {
      const [c, k] = Array.isArray(f) ? f : [];
      if (cellInGrid(c) && FLOOR_KINDS.includes(k as FloorKind)) floors.set(c, k as FloorKind);
      else dropped++;
    }
    const edges = new Map<EdgeKey, EdgeKind>();
    for (const e of Array.isArray(rec.edges) ? rec.edges : []) {
      const [k, kind] = Array.isArray(e) ? e : [];
      if (isInt(k) && k >= 0 && cellInGrid(k >> 1) && EDGE_KINDS.includes(kind as EdgeKind)) edges.set(k, kind as EdgeKind);
      else dropped++;
    }
    const was = rec.size;
    /** A column index of the record's map, on the map open now. */
    const moved = (i: number): number => (i % was) + Math.floor(i / was) * SIZE_X;
    const land = new Map<number, number>();
    for (const l of Array.isArray(rec.land) ? rec.land : []) {
      const [i, h] = Array.isArray(l) ? l : [];
      if (isInt(i) && i >= 0 && i < was * was && isInt(h) && h >= 0 && h <= RIDGE_TOP) land.set(moved(i), h);
      else dropped++;
    }
    const n = SIZE_X * SIZE_Z;
    const sound = rec.seen instanceof Uint8Array && rec.seen.length === was * was;
    let seen: Uint8Array;
    if (!sound) {
      seen = new Uint8Array(n);
      dropped++;
    } else if (was === SIZE_X) seen = (rec.seen as Uint8Array).slice();
    else {
      seen = new Uint8Array(n);
      for (let z = 0; z < was; z++) seen.set((rec.seen as Uint8Array).subarray(z * was, z * was + was), z * SIZE_X);
    }
    const ground: [number, number, number][] = [];
    for (const g of Array.isArray(rec.ground) ? rec.ground : []) {
      const [i, h, m] = Array.isArray(g) ? g : [];
      if (isInt(i) && i >= 0 && i < was * was && isInt(h) && h >= 0 && h <= RIDGE_TOP && isInt(m) && m >= 0 && m < 8) ground.push([moved(i), h, m]);
      else dropped++;
    }
    const nextSeq = isInt(rec.nextSeq) && rec.nextSeq > top ? rec.nextSeq : top + 1;
    const world: World = { version: 1, seed: rec.seed, terrainGen: 2, nextSeq, blocks, floors, edges, ...(land.size ? { terrainEdits: land } : {}) };
    const state = rec.state && typeof rec.state === 'object' ? (rec.state as Record<string, unknown>) : {};
    return { ok: true, world, seen, state, dropped, ground };
  } catch {
    return { ok: false, why: 'damaged' };
  }
}

/**
 * (World 06) The piece numbered `seq` is the world's own, never hers: below the empire's `baseSeq` (what the world held
 * when the empire first saw it), or inside one of the `laid` ranges [from, to) (the sea beyond the near sea laid anew
 * when an old save was moved, ./relay.ts). src/empire/lights/shared/own.ts `isWorlds` asks this.
 */
export function worldsSeq(seq: number, baseSeq: number, laid: readonly (readonly [number, number])[] | undefined): boolean {
  if (seq < baseSeq) return true;
  if (laid) for (const [a, b] of laid) if (seq >= a && seq < b) return true;
  return false;
}
