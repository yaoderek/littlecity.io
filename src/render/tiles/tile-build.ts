// (Tiles 2) What a tile build is, as plain data (docs/performance/05-quadtree-tiles.md §4.8): a job names the tile and
// carries the structures standing in it packed in typed arrays; a result carries the tile's meshes already packed as
// the vertex pool holds them (../pool.ts: position, normal, colour, ink; the slot is filled by the pool), in one
// ArrayBuffer that is transferred, not copied, and given back to the worker after it is uploaded.
//
// The same `runJob` runs in a worker (./tile-build.worker.ts) and, where there is no Worker, on the main thread. It
// calls the very functions the view used to call itself (silhouetteOf, farTerrain, coarseTile), so a tile built in
// a worker is the tile built on the main thread, byte for byte (tile-build.test.ts).

import { chunkAt, inColumnBounds, key, setMapSize, SIZE_X, type CellKey, type Chunk } from '@/core/grid';
import type { StructureKind } from '@/core/kinds';
import { allStyles, setStyle, type StyleValue } from '@/core/style';
import type { Terrain, World } from '@/core/world';
import type { MeshData } from '@/gen/mesh';
import { standsOn, TOWN_REACH } from '@/gen/terrain/crag';
import { terrainRows, type FlatLand } from '@/gen/terrain/terrain.gen';
import type { ShapePlan, Structure } from '@/resolve/plan';
import { steepRock } from '@/terrain/steep';
import { packRange } from '../pool';
import { farRoof, farTerrain, ROW_STRIPS, silhouetteOf, type FarHouse } from '../stream';
import { coarseTile, type Whole } from './coarse';
import { vectorLand, vectorPieces, type VectorLand } from './vector';

/** The structures of a tile, packed: per structure `META` numbers in `meta`, its cells then its edges in `keys`. */
export interface PackedStructures {
  /** id, kind (index into `kinds`), colour, cells, edges, (World 25) its far roof (../stream.ts `farRoof`): per structure. */
  meta: Float64Array;
  keys: Int32Array;
  kinds: string[];
}
const META = 6;

export function packStructures(list: readonly Structure[]): PackedStructures {
  // (Tiles 5) Plain loops and a list of kinds (a handful): the forEach's callback, its iterators and a Map were most of
  // what posting a tile made on the main thread.
  let n = 0;
  for (let i = 0; i < list.length; i++) n += list[i]!.cells.length + list[i]!.edges.length;
  const meta = new Float64Array(list.length * META), keys = new Int32Array(n), kinds: string[] = [];
  let at = 0;
  for (let i = 0; i < list.length; i++) {
    const s = list[i]!;
    let k = kinds.indexOf(s.kind);
    if (k < 0) {
      k = kinds.length;
      kinds.push(s.kind);
    }
    const o = i * META, cells = s.cells, edges = s.edges;
    meta[o] = s.id;
    meta[o + 1] = k;
    meta[o + 2] = s.color;
    meta[o + 3] = cells.length;
    meta[o + 4] = edges.length;
    meta[o + 5] = farRoof(s);
    for (let j = 0; j < cells.length; j++) keys[at++] = cells[j]!;
    for (let j = 0; j < edges.length; j++) keys[at++] = edges[j]!;
  }
  return { meta, keys, kinds };
}

/** Structures as the builders read them (id, kind, colour, cells, edges; the rest is not read). */
export function unpackStructures(p: PackedStructures): Structure[] {
  const out: Structure[] = [];
  let at = 0;
  for (let o = 0; o < p.meta.length; o += META) {
    const nc = p.meta[o + 3]!, ne = p.meta[o + 4]!;
    const cells = Array.from(p.keys.subarray(at, at + nc));
    const edges = Array.from(p.keys.subarray(at + nc, at + nc + ne));
    at += nc + ne;
    const s: FarHouse = { id: p.meta[o]!, kind: p.kinds[p.meta[o + 1]!]! as StructureKind, color: p.meta[o + 2]!, seed: 0, cells, edges, hash: 0, roof: p.meta[o + 5]! };
    out.push(s);
  }
  return out;
}

/**
 * A build. `chunk`: one chunk's silhouette (`sil`: its structures' boxes) and far land (`land`), either or both, as
 * the page's fine pool holds them. `coarse`: a coarse page or block (coarseTile).
 */
export type TileJob =
  | { kind: 'chunk'; id: number; cx: number; cz: number; sil: boolean; land: boolean; /** (World 17b) Rock columns built on or dug (src/gen/terrain/crag.ts `taken`). */ taken?: Int32Array; structures: PackedStructures }
  | { kind: 'coarse'; id: number; x0: number; z0: number; side: number; step: number; structures: PackedStructures; /** (Platform 38) Where pieces keep their own shape (./coarse.ts). */ whole?: Whole }
  /**
   * (Tiles 3) A vector tile (./vector.ts): its land's outlines simplified to `tol`, its pieces on a grid of `step`.
   * `key` and `land` (the hash of its land as the view has it) let a worker keep the land it traced: a tile whose
   * land is the same (only its pieces changed) is not traced again.
   */
  | { kind: 'vector'; id: number; key: number; land: number; x0: number; z0: number; side: number; tol: number; step: number; structures: PackedStructures; whole?: Whole }
  /**
   * (Platform 33) A full chunk's land as it comes in, in its strips (terrainRows). `blocks`, `floors`: the cells built on
   * at the steps in its ground (builtAt), all it reads of the town. `flat`: what of it is laid in large pieces.
   */
  | { kind: 'ground'; id: number; cx: number; cz: number; flat: FlatLand; blocks: Int32Array; floors: Int32Array; dug?: Int32Array; structures: PackedStructures };

/** (Platform 33) The rows of each of a chunk's strips: [z0, z1], z1 below z0 for one past its end. */
export function stripRows(c: Chunk, n: number): [number, number] {
  const rows = Math.ceil((c.z1 - c.z0 + 1) / ROW_STRIPS), z0 = c.z0 + n * rows;
  return [z0, Math.min(c.z1, z0 + rows - 1)];
}

/**
 * (Platform 33) The cells with a block, and those with a floor, that a chunk's land may ask about: in its columns and
 * TOWN_REACH round, where the ground steps, from it up to the highest ground beside it (what stands higher, or on the flat,
 * touches no bank: the terrain layer's hash reads the same).
 */
export function builtAt(c: Chunk, terrain: Terrain, world: Pick<World, 'blocks' | 'floors' | 'terrainEdits'>): { blocks: Int32Array; floors: Int32Array; dug: Int32Array } {
  const blocks: CellKey[] = [], floors: CellKey[] = [], dug: number[] = [];
  const h = (x: number, z: number): number => (inColumnBounds(x, z) ? terrain.height[x + z * SIZE_X]! : 0);
  for (let z = c.z0 - TOWN_REACH; z <= c.z1 + TOWN_REACH; z++) for (let x = c.x0 - TOWN_REACH; x <= c.x1 + TOWN_REACH; x++) {
    if (!inColumnBounds(x, z)) continue;
    if (world.terrainEdits?.has(x + z * SIZE_X)) dug.push(x + z * SIZE_X);
    const here = h(x, z);
    let top = here, low = here;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const o = h(x + dx, z + dz);
      if (o > top) top = o;
      if (o < low) low = o;
    }
    if (top === low && !steepRock(terrain, x, z)) continue;
    for (let y = here; y <= top; y++) {
      const k = key(x, y, z);
      if (world.blocks.has(k)) blocks.push(k);
      if (world.floors.has(k)) floors.push(k);
    }
  }
  return { blocks: Int32Array.from(blocks), floors: Int32Array.from(floors), dug: Int32Array.from(dug) };
}

/** One mesh of a result, packed at `at` bytes into the result's buffer (BYTES_PER_VERTEX a vertex). */
export interface PackedPart {
  at: number;
  count: number;
  /** Its beam and mist vertices (the overlay pass's). */
  mist: number;
  min: [number, number, number];
  max: [number, number, number];
}
export interface TileResult {
  id: number;
  buffer: ArrayBuffer;
  /** chunk: [silhouette, land] for what was asked (null for what was not); coarse: [mesh]; vector: [land, pieces or null]. */
  parts: (PackedPart | null)[];
  /** coarse, vector: the error measured (columns). */
  error: number;
  /** vector: whether its land was traced again (false: a kept tracing), and the outlines simplified again because they crossed. */
  traced?: boolean;
  retried?: number;
  /** Milliseconds the build and the packing took. */
  ms: number;
}

/** Bytes a vertex takes in a result: position 12, normal 4, colour 4, ink 4 (the pool's 26 less the slot). */
export const BYTES_PER_VERTEX = 24;

/** (Tiles 3) Traced land kept by a worker, by tile: what it was traced from (the view's land hash, the style values). */
export type LandKeep = Map<number, { land: number; style: number; v: VectorLand }>;
/** Vector tiles' land kept at most (the least recently built go first). */
const LAND_KEEP = 48;

/** The meshes a job builds (before packing). `keep`, `style`: a worker's kept land and its style values' generation. */
export function buildJob(job: TileJob, terrain: Terrain, keep?: LandKeep, style = 0): { meshes: (MeshData | null)[]; error: number; traced?: boolean; retried?: number } {
  if (job.kind === 'chunk') {
    const chunk: Chunk = chunkAt(job.cx, job.cz);
    const sil = job.sil ? silhouetteOf(unpackStructures(job.structures), terrain) : null;
    const land = job.land ? farTerrain(chunk, terrain, job.taken && standsOn(job.taken)) : null;
    return { meshes: [sil, land], error: 0 };
  }
  if (job.kind === 'ground') {
    const chunk = chunkAt(job.cx, job.cz);
    // (The land reads the terrain, and of the town only whether a cell is built on.)
    const plan = { terrain, world: { blocks: new Set(job.blocks), floors: new Set(job.floors), ...(job.dug?.length ? { terrainEdits: new Map(Array.from(job.dug, (c) => [c, 0])) } : {}) } } as unknown as ShapePlan;
    const meshes: (MeshData | null)[] = [];
    for (let n = 0; n < ROW_STRIPS; n++) {
      const [z0, z1] = stripRows(chunk, n);
      meshes.push(z0 > z1 ? null : terrainRows(chunk, plan, z0, z1, job.flat));
    }
    return { meshes, error: 0 };
  }
  if (job.kind === 'vector') {
    const kept = keep?.get(job.key);
    let land: VectorLand, traced = false;
    if (kept && kept.land === job.land && kept.style === style && !Number.isNaN(job.land)) {
      land = kept.v;
      // (Most recently used last.)
      keep!.delete(job.key);
      keep!.set(job.key, kept);
    } else {
      land = vectorLand(job.x0, job.z0, job.side, job.tol, terrain);
      traced = true;
      if (keep) {
        keep.delete(job.key);
        keep.set(job.key, { land: job.land, style, v: land });
        if (keep.size > LAND_KEEP) keep.delete(keep.keys().next().value!);
      }
    }
    const p = vectorPieces(job.x0, job.z0, job.side, job.step, terrain, unpackStructures(job.structures), job.whole);
    return { meshes: [land.mesh, p.mesh], error: Math.max(land.error, p.error), traced, retried: traced ? land.retried : 0 };
  }
  const t = coarseTile(job.x0, job.z0, job.side, job.step, terrain, unpackStructures(job.structures), job.whole);
  return { meshes: [t.mesh], error: t.error };
}

/**
 * Packs meshes into one buffer, part after part: `take(bytes)` gives a buffer given back that is big enough, or null,
 * and then a new one is made. Returns the buffer and the parts.
 */
export function packMeshes(meshes: readonly (MeshData | null)[], take: (bytes: number) => ArrayBuffer | null = () => null): { buffer: ArrayBuffer; parts: (PackedPart | null)[] } {
  let bytes = 0;
  for (const m of meshes) if (m) bytes += (m.position.length / 3) * BYTES_PER_VERTEX;
  const buffer = take(bytes) ?? new ArrayBuffer(Math.max(bytes, 1024));
  const parts: (PackedPart | null)[] = [];
  let at = 0;
  for (const m of meshes) {
    if (!m) {
      parts.push(null);
      continue;
    }
    const n = m.position.length / 3;
    const v = partViews(buffer, at, n);
    v.position.set(m.position);
    const mist = packRange(v, 0, m, 0, n);
    const min: [number, number, number] = [Infinity, Infinity, Infinity], max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
    const p = m.position;
    for (let i = 0; i < p.length; i += 3) {
      for (let a = 0; a < 3; a++) {
        const x = p[i + a]!;
        if (x < min[a]!) min[a] = x;
        if (x > max[a]!) max[a] = x;
      }
    }
    parts.push({ at, count: n, mist, min, max });
    at += n * BYTES_PER_VERTEX;
  }
  return { buffer, parts };
}

/** The arrays of a packed part, as views on the buffer (what VertexPool.putPacked copies from). */
export function partViews(buffer: ArrayBuffer, at: number, n: number): { position: Float32Array; normal: Int8Array; color: Uint8Array; ink: Uint16Array } {
  return {
    position: new Float32Array(buffer, at, n * 3),
    normal: new Int8Array(buffer, at + n * 12, n * 4),
    color: new Uint8Array(buffer, at + n * 16, n * 4),
    ink: new Uint16Array(buffer, at + n * 20, n * 2),
  };
}

/** A job built and packed: what a worker sends back. */
export function runJob(job: TileJob, terrain: Terrain, take?: (bytes: number) => ArrayBuffer | null, keep?: LandKeep, style = 0): TileResult {
  const t0 = performance.now();
  const { meshes, error, traced, retried } = buildJob(job, terrain, keep, style);
  const { buffer, parts } = packMeshes(meshes, take);
  const r: TileResult = { id: job.id, buffer, parts, error, ms: performance.now() - t0 };
  if (traced !== undefined) {
    r.traced = traced;
    r.retried = retried;
  }
  return r;
}

// ── the worker's side (./tile-build.worker.ts posts what `handle` answers; tests call it directly) ──────────────

/** What the main thread sends a worker. */
export type ToWorker =
  /** The whole chart (a new one, or the first): its size, heights and grounds. */
  | { t: 'terrain'; size: number; seed: number; height: Uint8Array; material: Uint8Array }
  /** A rectangle of it changed (an edit): x0, z0, its width and depth, its heights and grounds row by row. */
  | { t: 'patch'; x0: number; z0: number; w: number; d: number; height: Uint8Array; material: Uint8Array }
  /** The style values as they are on the main thread (sent again when styleVersion() moves). */
  | { t: 'style'; values: [string, Record<string, StyleValue>][] }
  | { t: 'job'; job: TileJob }
  /** A result's buffer given back after its upload. */
  | { t: 'recycle'; buffer: ArrayBuffer };

/** The style values to send (every module's live values, by name). */
export function styleSnapshot(): [string, Record<string, StyleValue>][] {
  return allStyles().map((m) => [m.name, { ...m.values }]);
}

/** A worker's style values made those sent (styleSnapshot). True if any was another. */
export function applyStyles(sent: readonly [string, Record<string, StyleValue>][]): boolean {
  const live = new Map(allStyles().map((m) => [m.name, m.values] as const));
  let changed = false;
  for (const [name, values] of sent) {
    const mine = live.get(name);
    if (!mine) continue;
    for (const k in values)
      if (k in mine && mine[k] !== values[k]) {
        setStyle(name, k, values[k]!);
        changed = true;
      }
  }
  return changed;
}

/** Buffers a worker keeps for reuse (the smallest few; the largest are let go). */
const SPARE_KEEP = 8;
/** (Platform 33) And bytes of them at most: eight of a big world's chunks were 16 MB a worker, at rest. */
const SPARE_BYTES = 4 << 20;

/** A worker's state and its answer to each message: a result (with the buffer to transfer) or nothing. */
export function createTileHost(): { handle(msg: ToWorker): TileResult | null; terrain(): Terrain | null } {
  let terrain: Terrain | null = null;
  const spares: ArrayBuffer[] = [];
  /** (Tiles 3) Vector tiles' land as traced, and the generation of the style values it was coloured with. */
  const keep: LandKeep = new Map();
  let style = 0;
  return {
    terrain: () => terrain,
    handle(msg) {
      switch (msg.t) {
        case 'terrain':
          if (SIZE_X !== msg.size) setMapSize(msg.size);
          terrain = { seed: msg.seed, height: msg.height, material: msg.material };
          keep.clear();
          return null;
        case 'patch': {
          if (!terrain) return null;
          for (let z = 0; z < msg.d; z++) {
            const at = (msg.z0 + z) * SIZE_X + msg.x0;
            terrain.height.set(msg.height.subarray(z * msg.w, (z + 1) * msg.w), at);
            terrain.material.set(msg.material.subarray(z * msg.w, (z + 1) * msg.w), at);
          }
          // (Platform 33) Another terrain to what is kept by it (the river field).
          terrain = { ...terrain };
          return null;
        }
        case 'style':
          if (applyStyles(msg.values)) style++;
          return null;
        case 'recycle':
          // Smallest first; the largest let go when there are too many.
          spares.push(msg.buffer);
          spares.sort((a, b) => a.byteLength - b.byteLength);
          spares.length = Math.min(spares.length, SPARE_KEEP);
          for (let i = 0, sum = 0; i < spares.length; i++) if ((sum += spares[i]!.byteLength) > SPARE_BYTES) spares.length = i;
          return null;
        case 'job': {
          if (!terrain) throw new Error('tile job before the terrain');
          // The smallest spare that holds the result, and not one more than twice its size: what crosses to the main
          // thread is about what it needs (a page's 700 KB buffer carrying a chunk's 20 KB counts as 700 KB there).
          return runJob(msg.job, terrain, (bytes) => {
            const i = spares.findIndex((b) => b.byteLength >= bytes);
            if (i < 0 || spares[i]!.byteLength > 2 * Math.max(bytes, 1024)) return null;
            return spares.splice(i, 1)[0]!;
          }, keep, style);
        }
      }
    },
  };
}
