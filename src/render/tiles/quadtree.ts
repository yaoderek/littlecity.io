// (Tiles 1) The global view as a quadtree of tiles (docs/performance/05-quadtree-tiles.md §4.1–4.2). A tile is
// (level, x, y) over the chart. Level 0 is one chunk (CHUNK columns a side), and level L is 2^L chunks a side. Each
// frame the view picks a cut through the tree by screen-space error: a tile is drawn when the error it would show
// is at most TAU CSS pixels, and is refined into its children otherwise. A tile stays drawn until ALL its visible
// children can show (3D Tiles' REPLACE refinement), so zooming and panning never leave a hole. The same rule run
// the other way coarsens: children stay drawn until their parent is ready.
//
// This file is pure. It has no three.js and nothing of the view. The source (TileSource) says what is built, what
// is seen, and what a tile's error is. The view (../index.ts) draws `drawn` and builds `wanted`. A frame's selection
// allocates nothing: the state lives in typed arrays indexed by tile, and the outputs are reused arrays.

import { CHUNK } from '@/core/grid';

/** A tile's integer key: `(level << 20) | (y << 10) | x` (no strings per frame). */
export const tileKey = (level: number, x: number, y: number): number => (level << 20) | (y << 10) | x;
export const tileLevel = (k: number): number => k >>> 20;
export const tileX = (k: number): number => k & 1023;
export const tileY = (k: number): number => (k >>> 10) & 1023;
/** Columns a side of a tile of this level. */
export const tileSide = (level: number): number => CHUNK << level;

/** Refine above this many CSS pixels of projected error. */
export const TAU = 1.5;
/** Coarsen only below TAU / HYSTERESIS (the same 1.33 as the stream's NEAR / FAR, 72 / 96). */
export const HYSTERESIS = 1.33;

/** Projected error, perspective: ε columns seen from `d` columns by an eye of `focal` CSS pixels a unit at one unit. */
export const rhoPerspective = (eps: number, focal: number, d: number): number => (eps <= 0 ? 0 : d <= 1e-6 ? Infinity : (eps * focal) / d);
/** Projected error, orthographic: ε columns at `pxPerCol` CSS pixels a column (the builder's view, the map). */
export const rhoOrtho = (eps: number, pxPerCol: number): number => eps * pxPerCol;

/** Distance from a point to an axis-aligned box. */
export function boxDistance(px: number, py: number, pz: number, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): number {
  const dx = Math.max(x0 - px, 0, px - x1);
  const dy = Math.max(y0 - py, 0, py - y1);
  const dz = Math.max(z0 - pz, 0, pz - z1);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/** How the view looks this frame. */
export interface TileView {
  /** Perspective (an eye: fly, the helm, a glide) or orthographic (the builder's view, the map). */
  perspective: boolean;
  /** The eye (perspective) or the point looked at (orthographic: only for the build order), in columns. */
  x: number;
  y: number;
  z: number;
  /** Perspective: CSS pixels a unit at one unit away (EyeFrame.focal). */
  focal: number;
  /** Orthographic: CSS pixels a column. */
  pxPerCol: number;
}

/**
 * What the view knows about each tile, by key and by flat index (Quadtree.index: the same index the view's typed
 * arrays use). Called many times a frame: each answer should be a typed-array read.
 */
export interface TileSource {
  /** Drawn at all (on the chart, not wholly under the mist). A tile not visible holds nothing back. */
  visible(key: number, idx: number): boolean;
  /** Its content is built (a stale tile is still ready: it keeps drawing until its rebuild is in). */
  ready(key: number, idx: number): boolean;
  /** Built, but from an old picture of the world: rebuilt when drawn. */
  stale(key: number, idx: number): boolean;
  /** May not be drawn itself (a full 3D chunk lies under it): always refined. Never true at level 0. */
  mustRefine(key: number, idx: number): boolean;
  /** Its geometric error, in columns (measured once built, a guess before). */
  error(key: number, idx: number): number;
}

/**
 * Priorities of the requests (higher first): what is missing from the cut, then stale tiles drawn, then prefetch; within
 * each, ancestors before descendants, then the larger error on screen, then the nearer.
 */
/** A drawn tile's parent is built ahead when its error is within this many τ (a zoom out by half would draw it). */
const PREFETCH = 2;
const PRIO_NEED = 2e8, PRIO_STALE = 1e8, PRIO_LEVEL = 1e7, PRIO_ERR = 1e3;

export class Quadtree {
  /** Content levels, coarsest first, the last 0 (e.g. [4, 2, 0]: a level between two is skipped). */
  readonly levels: readonly number[];
  /** Tiles a side at each content level. */
  readonly side: readonly number[];
  private readonly offset: number[];
  /** Per content level: tiles across, down, and the first flat index (precomputed: the cut reads them thousands of times). */
  private readonly nx: Int32Array;
  private readonly nz: Int32Array;
  private readonly off: Int32Array;
  /** Content level index by level (−1: not a content level). */
  private readonly levelIdx = new Int8Array(32).fill(-1);
  /** Tiles in all. */
  readonly total: number;
  /** The keys by flat index (index()). */
  readonly keys: Int32Array;
  /** Was refined last frame (the hysteresis). */
  private readonly refined: Uint8Array;
  private readonly memo: Uint32Array;
  private readonly memoVal: Uint8Array;
  /** Parents looked at for prefetch this frame. */
  private readonly memo2: Uint32Array;
  private readonly asked: Uint32Array;
  /** Where each tile asked for this frame sits in `wanted` (so asking again is one lookup, not a search). */
  private readonly askedAt: Int32Array;
  private stamp = 0;
  private src: TileSource | null = null;
  private view: TileView | null = null;
  /** This frame's tiles to draw (`drawnCount` of them). */
  readonly drawn: Int32Array;
  drawnCount = 0;
  /** This frame's tiles to build or rebuild (`wantedCount` of them), with their priorities (higher first). */
  readonly wanted: Int32Array;
  readonly priority: Float64Array;
  wantedCount = 0;
  /** Level-0 tiles drawn this frame though not ready (a hole: only when a tile must refine and could not wait). */
  holes = 0;
  /** (Platform 39) Those tiles: drawn though not built, for a full chunk beside them leaves no coarser one to stand in. */
  readonly missing: number[] = [];

  constructor(
    levels: readonly number[],
    /** Chunks a side of the chart. */
    readonly chunksX: number,
    readonly chunksZ: number,
    /** The tiles' height range for the perspective distance (columns). */
    readonly yLo = 0,
    readonly yHi = 16,
  ) {
    if (levels.length === 0 || levels[levels.length - 1] !== 0) throw new Error('the last level must be 0');
    for (let i = 1; i < levels.length; i++) if (levels[i]! >= levels[i - 1]!) throw new Error('levels go coarsest first');
    this.levels = levels;
    const side: number[] = [], offset: number[] = [];
    let total = 0;
    for (const L of levels) {
      const nx = Math.ceil(chunksX / (1 << L)), nz = Math.ceil(chunksZ / (1 << L));
      side.push(Math.max(nx, nz));
      offset.push(total);
      total += nx * nz;
    }
    this.side = side;
    this.offset = offset;
    this.total = total;
    this.nx = new Int32Array(levels.map((L) => Math.ceil(chunksX / (1 << L))));
    this.nz = new Int32Array(levels.map((L) => Math.ceil(chunksZ / (1 << L))));
    this.off = new Int32Array(offset);
    levels.forEach((L, i) => (this.levelIdx[L] = i));
    this.keys = new Int32Array(total);
    for (let i = 0; i < levels.length; i++) {
      const L = levels[i]!, nx = this.countX(i), nz = this.countZ(i);
      for (let y = 0; y < nz; y++) for (let x = 0; x < nx; x++) this.keys[offset[i]! + y * nx + x] = tileKey(L, x, y);
    }
    this.refined = new Uint8Array(total);
    this.memo = new Uint32Array(total);
    this.memoVal = new Uint8Array(total);
    this.memo2 = new Uint32Array(total);
    this.asked = new Uint32Array(total);
    this.askedAt = new Int32Array(total);
    this.drawn = new Int32Array(total);
    this.wanted = new Int32Array(total);
    this.priority = new Float64Array(total);
  }

  /** Tiles across (x) and down (z) at the content level of index `i`. */
  countX(i: number): number {
    return this.nx[i] ?? Math.ceil(this.chunksX / (1 << this.levels[i]!));
  }
  countZ(i: number): number {
    return this.nz[i] ?? Math.ceil(this.chunksZ / (1 << this.levels[i]!));
  }
  /** The content level index of a level (-1: not a content level). */
  levelIndex(level: number): number {
    return level >= 0 && level < 32 ? this.levelIdx[level]! : -1;
  }
  /** A tile's flat index (0 … total − 1), or −1 when it is not one of this tree's. */
  index(key: number): number {
    const i = this.levelIdx[tileLevel(key) & 31]!;
    if (i < 0) return -1;
    const x = tileX(key), y = tileY(key), nx = this.nx[i]!;
    if (x >= nx || y >= this.nz[i]!) return -1;
    return this.off[i]! + y * nx + x;
  }
  /** The tile one content level up that holds this one (−1 for the root level). */
  parent(key: number): number {
    const L = tileLevel(key);
    const i = this.levelIndex(L);
    if (i <= 0) return -1;
    const P = this.levels[i - 1]!, s = P - L;
    return tileKey(P, tileX(key) >> s, tileY(key) >> s);
  }
  /** The tile at content level `level` that holds this one (this one if the same level). */
  ancestorAt(key: number, level: number): number {
    const s = level - tileLevel(key);
    return s <= 0 ? key : tileKey(level, tileX(key) >> s, tileY(key) >> s);
  }
  /** The tile's square in columns: [x0, z0, x1, z1) (x1, z1 exclusive, clipped to the chart). */
  bounds(key: number, out: Float64Array | number[]): void {
    const side = tileSide(tileLevel(key));
    out[0] = tileX(key) * side;
    out[1] = tileY(key) * side;
    out[2] = Math.min(out[0] + side, this.chunksX * CHUNK);
    out[3] = Math.min(out[1] + side, this.chunksZ * CHUNK);
  }

  /** The projected error of drawing this tile, in CSS pixels. */
  rho(key: number, src: TileSource, view: TileView, idx = this.index(key)): number {
    const eps = src.error(key, idx);
    if (!view.perspective) return rhoOrtho(eps, view.pxPerCol);
    return rhoPerspective(eps, view.focal, this.distance(key, view));
  }
  /** Distance (columns) from the view's point to the tile's box. */
  distance(key: number, view: TileView): number {
    const side = tileSide(tileLevel(key));
    const x0 = tileX(key) * side, z0 = tileY(key) * side;
    if (!view.perspective) return boxDistance(view.x, 0, view.z, x0, 0, z0, x0 + side, 0, z0 + side);
    return boxDistance(view.x, view.y, view.z, x0, this.yLo, z0, x0 + side, this.yHi, z0 + side);
  }

  /**
   * This frame's cut through the tree: `drawn` (what to draw) and `wanted` (what to build, with `priority`). Never
   * drops a tile while one of its visible children cannot show. Allocates nothing.
   */
  select(src: TileSource, view: TileView): void {
    this.stamp = (this.stamp + 1) >>> 0 || 1;
    this.src = src;
    this.view = view;
    this.drawnCount = 0;
    this.wantedCount = 0;
    this.holes = 0;
    const nx = this.countX(0), nz = this.countZ(0);
    for (let y = 0; y < nz; y++) for (let x = 0; x < nx; x++) this.visit(0, x, y);
    this.missing.length = this.holes;
    this.src = null;
    this.view = null;
  }

  /** The children of the tile (i, x, y) one content level down, as a range of tile coordinates (inclusive). */
  private kids(i: number, x: number, y: number, out: Int32Array): void {
    const f = 1 << (this.levels[i]! - this.levels[i + 1]!);
    out[0] = x * f;
    out[1] = y * f;
    out[2] = Math.min(x * f + f, this.nx[i + 1]!) - 1;
    out[3] = Math.min(y * f + f, this.nz[i + 1]!) - 1;
  }
  private readonly range: Int32Array[] = [];
  private rangeAt(i: number): Int32Array {
    while (this.range.length <= i) this.range.push(new Int32Array(4));
    return this.range[i]!;
  }

  /** Whether the tile can be shown this frame: drawn itself, or covered by children that can all show. */
  private canShow(i: number, x: number, y: number): boolean {
    const idx = this.off[i]! + y * this.nx[i]! + x;
    if (this.memo[idx] === this.stamp) return this.memoVal[idx] === 1;
    const src = this.src!, k = this.keys[idx]!;
    let v: boolean;
    if (!src.visible(k, idx)) v = true;
    else if (i === this.levels.length - 1) v = src.ready(k, idx);
    else if (src.ready(k, idx) && !src.mustRefine(k, idx)) v = true;
    else v = this.kidsShow(i, x, y);
    this.memo[idx] = this.stamp;
    this.memoVal[idx] = v ? 1 : 0;
    return v;
  }
  private kidsShow(i: number, x: number, y: number): boolean {
    const r = this.rangeAt(i);
    this.kids(i, x, y, r);
    const x0 = r[0]!, y0 = r[1]!, x1 = r[2]!, y1 = r[3]!;
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) if (!this.canShow(i + 1, cx, cy)) return false;
    return true;
  }

  /** (Platform 36) How many times TAU an error may be, as the graphics level has it (../levels.ts). */
  coarse = 1;
  /** The rho worked out by the last wants(). */
  private wantRho = 0;
  /** Whether the tile would refine now (with the hysteresis); its rho is left in wantRho. */
  private wants(idx: number, k: number): boolean {
    const src = this.src!;
    if (src.mustRefine(k, idx)) {
      this.wantRho = Infinity;
      return true;
    }
    const rho = (this.wantRho = this.rho(k, src, this.view!, idx));
    const most = TAU * this.coarse;
    return rho > (this.refined[idx] ? most / HYSTERESIS : most);
  }

  private visit(i: number, x: number, y: number): void {
    const idx = this.off[i]! + y * this.nx[i]! + x;
    const src = this.src!, k = this.keys[idx]!;
    if (!src.visible(k, idx)) return;
    if (i === this.levels.length - 1) {
      this.draw(i, k, idx, x, y);
      return;
    }
    const must = src.mustRefine(k, idx);
    const want = this.wants(idx, k);
    const rho = this.wantRho;
    const ready = src.ready(k, idx);
    if (want) {
      if (this.kidsShow(i, x, y)) {
        this.refined[idx] = 1;
        this.visitKids(i, x, y);
        return;
      }
      // The parent stays drawn until all its visible children can show; meanwhile they are asked for.
      this.need(i, x, y, rho);
      if (ready && !must) {
        this.refined[idx] = 0;
        this.draw(i, k, idx, x, y);
        return;
      }
      // Must refine and cannot wait (a full chunk under it): what can show, shows.
      this.refined[idx] = 1;
      this.visitKids(i, x, y);
      return;
    }
    this.refined[idx] = 0;
    if (ready) {
      this.draw(i, k, idx, x, y);
      return;
    }
    // Coarsening onto a tile not built yet: its children stay drawn until it is.
    this.ask(i, k, idx, rho, false);
    this.visitKids(i, x, y);
  }
  private visitKids(i: number, x: number, y: number): void {
    const r = this.rangeAt(i);
    this.kids(i, x, y, r);
    const x0 = r[0]!, y0 = r[1]!, x1 = r[2]!, y1 = r[3]!;
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) this.visit(i + 1, cx, cy);
  }

  /** Asks for what the tile (i, x, y) needs to refine: each visible child that cannot show, or (skipping a level) its own children. */
  private need(i: number, x: number, y: number, rho: number): void {
    const r = this.rangeAt(i);
    this.kids(i, x, y, r);
    const x0 = r[0]!, y0 = r[1]!, x1 = r[2]!, y1 = r[3]!;
    const j = i + 1, nx = this.nx[j]!;
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        if (this.canShow(j, cx, cy)) continue;
        const cIdx = this.off[j]! + cy * nx + cx, ck = this.keys[cIdx]!;
        if (j === this.levels.length - 1) {
          this.ask(j, ck, cIdx, rho, false);
          continue;
        }
        if (!this.wants(cIdx, ck)) {
          this.ask(j, ck, cIdx, this.wantRho, false);
          continue;
        }
        // (Skipping a level: a child that would refine at once is not built for nothing; its own children are.)
        this.need(j, cx, cy, this.wantRho);
      }
    }
  }

  private draw(i: number, k: number, idx: number, x: number, y: number): void {
    const src = this.src!;
    this.drawn[this.drawnCount++] = k;
    if (i === this.levels.length - 1 && !src.ready(k, idx)) this.missing[this.holes++] = k;
    if (src.stale(k, idx)) this.ask(i, k, idx, 0, false, PRIO_STALE);
    // Prefetch: the parent of a drawn tile when zooming out by half would draw it, so that zooming out finds it built.
    if (i > 0) {
      const s = this.levels[i - 1]! - this.levels[i]!, px = x >> s, py = y >> s;
      const pIdx = this.off[i - 1]! + py * this.nx[i - 1]! + px;
      // (Looked at once a frame: its children all lead here.)
      if (this.memo2[pIdx] === this.stamp) return;
      this.memo2[pIdx] = this.stamp;
      const p = this.keys[pIdx]!;
      if (!src.ready(p, pIdx) && src.visible(p, pIdx) && !src.mustRefine(p, pIdx)) {
        const rho = this.rho(p, src, this.view!, pIdx);
        if (rho <= PREFETCH * TAU * this.coarse) this.ask(i - 1, p, pIdx, rho, true);
      }
    }
  }

  /** Adds a request (once a frame per tile; the highest priority asked wins). */
  private ask(i: number, k: number, idx: number, rho: number, prefetch: boolean, kind = PRIO_NEED): void {
    if (idx < 0) return;
    const view = this.view!;
    const near = 1 - Math.min(1, this.distance(k, view) / 4096);
    const prio = (this.levels.length - i) * PRIO_LEVEL + (prefetch ? 0 : kind) + Math.min(99, Number.isFinite(rho) ? rho / TAU : 99) * PRIO_ERR + near * 999;
    if (this.asked[idx] === this.stamp) {
      const n = this.askedAt[idx]!;
      if (n >= 0 && n < this.wantedCount && this.wanted[n] === k && prio > this.priority[n]!) this.priority[n] = prio;
      return;
    }
    this.asked[idx] = this.stamp;
    this.askedAt[idx] = this.wantedCount;
    this.wanted[this.wantedCount] = k;
    this.priority[this.wantedCount] = prio;
    this.wantedCount++;
  }

  /** Takes the highest-priority request out of `wanted` (−1 when none is left). Linear: there are few. */
  takeBest(): number {
    let best = -1, bp = -Infinity;
    for (let n = 0; n < this.wantedCount; n++) {
      if (this.priority[n]! > bp) {
        bp = this.priority[n]!;
        best = n;
      }
    }
    if (best < 0) return -1;
    const k = this.wanted[best]!;
    this.wantedCount--;
    const moved = this.wanted[this.wantedCount]!;
    this.wanted[best] = moved;
    this.priority[best] = this.priority[this.wantedCount]!;
    const mi = this.index(moved);
    if (mi >= 0) this.askedAt[mi] = best;
    const ki = this.index(k);
    if (ki >= 0) this.askedAt[ki] = -1;
    return k;
  }
}
