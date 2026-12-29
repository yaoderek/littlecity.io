// (Tiles T4) The chart as a pyramid of image tiles (docs/performance/05-quadtree-tiles.md, levels 5–6 and the map).
//
// The map's picture (./worldmap.ts, 4096 pixels a side on the 1024 chart) is cut into tiles of TILE × TILE pixels: the
// finest depth is the map's own pixels, each depth above it half as many pixels a column (a parent is its four children
// averaged, as a mipmap is), the root one tile for all of the chart. Pure: the worker (../worldmap.worker.ts) runs an
// ImageHost, which paints the finest tiles with the map's own painter and makes the coarser ones from them; the page
// (../worldmap-pass.ts) uploads a tile into a layer of a texture array and points a small indirection texture (a texel a
// finest tile) at the finest tile it holds.
//
//   wanted     what a view needs: the depth whose pixels are no larger than a CSS pixel, the tiles of it the view
//              sees, and every tile on the way down from the root with its three siblings (a parent gives way only
//              to all four of its children), coarsest first.
//   resolve    the indirection: from the root down, a tile gives way to its children only once all four are held, so
//              the map never shows a hole and never a patchwork inside one parent.
//   layers     an LRU over the texture array's layers that never drops the root or a tile in use.
//   host       the painting: a tile not yet worked out below is painted at its own size at once (`quick`, a sample a
//              pixel) and made again from its children once they are all painted; an edit makes the tiles over its
//              dirty rect stale, which keep showing until painted again.

import { chartPainter, chartWorld, dirtyRect, mapScale, type ChartWorld, type WorldMapInput } from '../worldmap';

/** A tile's pixels a side. */
export const TILE = 256;
/** Mip levels of a tile (256 down to 1). */
export const TILE_MIPS = Math.log2(TILE) + 1;
/** Bytes of a tile with all its mips (RGBA): what a worker sends, what the page uploads. */
export const TILE_BYTES = mipOffset(TILE_MIPS);
/** Tiles in flight from the host at most (their buffers come back after upload). */
export const IN_FLIGHT = 4;

/** Byte offset of mip level `m` in a tile's buffer (level 0 the tile's own pixels). */
export function mipOffset(m: number): number {
  let o = 0;
  for (let i = 0; i < m; i++) o += (TILE >> i) * (TILE >> i) * 4;
  return o;
}

export interface Pyramid {
  /** The chart's columns a side. */
  readonly size: number;
  /** Pixels a column at the finest depth (the map's own). */
  readonly scale: number;
  /** The finest depth (the root is 0). */
  readonly depth: number;
  /** Finest tiles a side (2^depth): the indirection's texels a side. */
  readonly grid: number;
  /** Columns a finest tile a side. */
  readonly cell: number;
}

export function pyramidOf(size: number): Pyramid {
  const scale = mapScale(size), cell = TILE / scale;
  let depth = 0;
  while (cell << depth < size) depth++;
  return { size, scale, depth, grid: 1 << depth, cell };
}

export const tileKey = (d: number, x: number, z: number): number => (d << 20) | (z << 10) | x;
export const keyDepth = (k: number): number => k >>> 20;
export const keyX = (k: number): number => k & 1023;
export const keyZ = (k: number): number => (k >>> 10) & 1023;
/** Columns a tile at depth `d` covers a side. */
export const spanAt = (p: Pyramid, d: number): number => p.cell << (p.depth - d);
/** Pixels a column of a tile at depth `d`. */
export const scaleAt = (p: Pyramid, d: number): number => TILE / spanAt(p, d);
/** The tile's columns (x0, z0, x1, z1, end exclusive), clipped to the chart; null if it lies wholly outside. */
export function tileRect(p: Pyramid, k: number): [number, number, number, number] | null {
  const s = spanAt(p, keyDepth(k)), x0 = keyX(k) * s, z0 = keyZ(k) * s;
  if (x0 >= p.size || z0 >= p.size) return null;
  return [x0, z0, Math.min(p.size, x0 + s), Math.min(p.size, z0 + s)];
}
export const parentOf = (k: number): number => tileKey(keyDepth(k) - 1, keyX(k) >> 1, keyZ(k) >> 1);
export function childrenOf(k: number): [number, number, number, number] {
  const d = keyDepth(k) + 1, x = keyX(k) * 2, z = keyZ(k) * 2;
  return [tileKey(d, x, z), tileKey(d, x + 1, z), tileKey(d, x, z + 1), tileKey(d, x + 1, z + 1)];
}

/** What a view shows: the columns it sees (end exclusive) and CSS pixels a column there. */
export interface MapView {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  css: number;
}

/** The depth a view needs: the coarsest whose pixels are no larger than a CSS pixel (the finest at most). */
export function depthFor(p: Pyramid, css: number): number {
  for (let d = 0; d < p.depth; d++) if (scaleAt(p, d) >= css) return d;
  return p.depth;
}

/**
 * The tiles the views need, in the order they should come: coarsest first, then nearest a view's middle. Each seen
 * tile at the view's depth, and every tile on the way down to it with its siblings (a parent gives way only to all
 * four children). If more than `budget`, the views ask one depth coarser.
 */
export function wantedTiles(p: Pyramid, views: readonly MapView[], budget: number): number[] {
  const root = tileKey(0, 0, 0);
  let drop = 0;
  for (;;) {
    const dist = new Map<number, number>([[root, 0]]);
    for (const v of views) {
      const d = Math.max(0, depthFor(p, v.css) - drop);
      const s = spanAt(p, d);
      const x0 = Math.max(0, Math.floor(Math.max(0, v.x0) / s)), z0 = Math.max(0, Math.floor(Math.max(0, v.z0) / s));
      const x1 = Math.min(Math.ceil(p.size / s), Math.ceil(Math.min(p.size, v.x1) / s)), z1 = Math.min(Math.ceil(p.size / s), Math.ceil(Math.min(p.size, v.z1) / s));
      const mx = (v.x0 + v.x1) / 2, mz = (v.z0 + v.z1) / 2;
      for (let tz = z0; tz < z1; tz++) {
        for (let tx = x0; tx < x1; tx++) {
          for (let k = tileKey(d, tx, tz); keyDepth(k) > 0; k = parentOf(k)) {
            // (Tiles 5) The four siblings worked out in place: childrenOf's and tileRect's arrays, a pair of them for
            // every tile on every way down, were most of what the map made a frame while it moved.
            const cd = keyDepth(k), cs = spanAt(p, cd), bx = keyX(k) & ~1, bz = keyZ(k) & ~1;
            for (let j = 0; j < 4; j++) {
              const cx = bx + (j & 1), cz = bz + (j >> 1);
              if (cx * cs >= p.size || cz * cs >= p.size) continue;
              const c = tileKey(cd, cx, cz);
              const ex = (cx + 0.5) * cs - mx, ez = (cz + 0.5) * cs - mz;
              const dd = Math.sqrt(ex * ex + ez * ez);
              const was = dist.get(c);
              if (was === undefined || dd < was) dist.set(c, dd);
            }
          }
        }
      }
    }
    const all = [...dist.keys()];
    if (all.length <= budget || drop >= p.depth) {
      return all.sort((a, b) => keyDepth(a) - keyDepth(b) || dist.get(a)! - dist.get(b)! || a - b);
    }
    drop++;
  }
}

/**
 * The indirection (RGBA, `grid` × `grid`, a texel a finest tile): the layer of the finest tile held over it, its depth,
 * and 255 in alpha (0: nothing held yet). From the root down, a tile gives way only to all four of its children.
 * `layerOf` is a held tile's layer, or −1. True if anything in `out` changed.
 */
export function resolveIndirection(p: Pyramid, layerOf: (k: number) => number, out: Uint8Array): boolean {
  let changed = false;
  const fill = (k: number, layer: number, have: boolean): void => {
    const d = keyDepth(k), n = 1 << (p.depth - d), x0 = keyX(k) * n, z0 = keyZ(k) * n;
    for (let z = z0; z < Math.min(p.grid, z0 + n); z++) {
      for (let x = x0; x < Math.min(p.grid, x0 + n); x++) {
        const o = (x + z * p.grid) * 4;
        const a = have ? 255 : 0, l = have ? layer : 0, dd = have ? d : 0;
        if (out[o] !== l || out[o + 1] !== dd || out[o + 3] !== a) changed = true;
        out[o] = l;
        out[o + 1] = dd;
        out[o + 2] = 0;
        out[o + 3] = a;
      }
    }
  };
  const go = (k: number, layer: number): void => {
    if (keyDepth(k) < p.depth) {
      const cs = childrenOf(k).filter((c) => tileRect(p, c) !== null);
      const ls = cs.map(layerOf);
      if (ls.every((l) => l >= 0)) {
        cs.forEach((c, i) => go(c, ls[i]!));
        return;
      }
    }
    fill(k, layer, true);
  };
  const root = tileKey(0, 0, 0), rl = layerOf(root);
  if (rl < 0) fill(root, 0, false);
  else go(root, rl);
  return changed;
}

/**
 * The texture array's layers: a tile held takes one; when all are taken the least recently used tile not pinned gives
 * its up (the root and the tiles in use are pinned).
 */
export class TileLayers {
  private readonly at = new Map<number, number>();
  private readonly used = new Map<number, number>();
  private readonly free: number[] = [];
  private clock = 0;
  private room = 0;
  constructor(capacity: number) {
    this.grow(capacity);
  }
  get capacity(): number {
    return this.room;
  }
  /** (Platform 39) So many layers from now on; what is held keeps its own. */
  grow(to: number): void {
    for (let i = to - 1; i >= this.room; i--) this.free.push(i);
    this.room = Math.max(this.room, to);
  }
  get size(): number {
    return this.at.size;
  }
  layerOf(k: number): number {
    return this.at.get(k) ?? -1;
  }
  keys(): IterableIterator<number> {
    return this.at.keys();
  }
  /** Marks these tiles used now. */
  touch(keys: Iterable<number>): void {
    this.clock++;
    for (const k of keys) if (this.at.has(k)) this.used.set(k, this.clock);
  }
  /**
   * A layer for `k` (its own if held). `evicted` gets the tile that gave its layer up. −1 if every layer is pinned.
   */
  take(k: number, pinned: (k: number) => boolean, evicted?: (k: number) => void): number {
    const had = this.at.get(k);
    if (had !== undefined) {
      this.used.set(k, ++this.clock);
      return had;
    }
    let layer = this.free.pop();
    if (layer === undefined) {
      let worst = -1, when = Infinity;
      for (const [o, t] of this.used) {
        if (t < when && !pinned(o)) {
          when = t;
          worst = o;
        }
      }
      if (worst < 0) return -1;
      layer = this.at.get(worst)!;
      this.at.delete(worst);
      this.used.delete(worst);
      evicted?.(worst);
    }
    this.at.set(k, layer);
    this.used.set(k, ++this.clock);
    return layer;
  }
  clear(): void {
    for (const l of this.at.values()) this.free.push(l);
    this.at.clear();
    this.used.clear();
  }
}

/** Fills a tile buffer's mips (levels 1 on) from its level 0, each the mean of the 2 × 2 pixels above it. */
export function fillMips(buf: Uint8Array | Uint8ClampedArray): void {
  for (let m = 1; m < TILE_MIPS; m++) {
    const n = TILE >> m, src = mipOffset(m - 1), dst = mipOffset(m), sw = n * 2;
    for (let z = 0; z < n; z++) {
      for (let x = 0; x < n; x++) {
        const a = src + ((z * 2) * sw + x * 2) * 4, b = a + sw * 4, o = dst + (z * n + x) * 4;
        for (let c = 0; c < 4; c++) buf[o + c] = (buf[a + c]! + buf[a + 4 + c]! + buf[b + c]! + buf[b + 4 + c]! + 2) >> 2;
      }
    }
  }
}

/** A child's pixels halved (2 × 2 means) into its quarter (qx, qz) of its parent's. */
export function halveInto(child: Uint8ClampedArray, parent: Uint8ClampedArray, qx: number, qz: number): void {
  const n = TILE / 2;
  for (let z = 0; z < n; z++) {
    for (let x = 0; x < n; x++) {
      const a = ((z * 2) * TILE + x * 2) * 4, b = a + TILE * 4, o = ((qz * n + z) * TILE + qx * n + x) * 4;
      for (let c = 0; c < 4; c++) parent[o + c] = (child[a + c]! + child[a + 4 + c]! + child[b + c]! + child[b + 4 + c]! + 2) >> 2;
    }
  }
}

/** A painted tile sent to the page: its key, the painting it is of, whether made from its children, its pixels and mips. */
export interface TileOut {
  key: number;
  epoch: number;
  exact: boolean;
  buf: ArrayBuffer;
}

interface Held {
  /**
   * Its pixels; null once let go. (Platform 33) A finest tile is let go when its parent is made from it and the page has
   * it, if it wants it: all 256 of the big chart's were kept for good, 67 MB, and nearly none is ever asked for again.
   * One wanted later, or changed, is painted again.
   */
  px: Uint8ClampedArray | null;
  epoch: number;
  /** Painted from the land (finest) or made from its four children: not a quick stand-in. */
  exact: boolean;
}

/** Counts, for the stutter tool. */
export interface HostCounts {
  painted: number;
  quick: number;
  halved: number;
  sent: number;
  paintMs: number;
  /** Tiles whose pixels are held now, and the most there were at once. */
  kept: number;
  keptMost: number;
}

export interface ImageHost {
  readonly counts: HostCounts;
  /** The world to paint (the tiles over where it differs from the last made stale; all of them if the size changed). */
  setWorld(input: WorldMapInput): void;
  /** The tiles the page needs now, in order. */
  want(keys: readonly number[]): void;
  /** The page let a tile go (sent again if wanted again). */
  drop(key: number): void;
  /** A buffer back from the page, to be used again. */
  back(buf: ArrayBuffer): void;
  /** One piece of work (a tile painted or made) and the tiles ready to go to the page; `more` while any is left. */
  pump(): { out: TileOut[]; more: boolean; wantedDone: boolean };
}

export function createImageHost(): ImageHost {
  let p: Pyramid | null = null;
  let world: ChartWorld | null = null;
  let input: WorldMapInput | null = null;
  const held = new Map<number, Held>();
  const epoch = new Map<number, number>();
  /** What the page holds of each tile (key → epoch × 2 + exact). */
  const sent = new Map<number, number>();
  let wanted: number[] = [];
  let wantedSet = new Set<number>();
  let inFlight = 0;
  const spare: ArrayBuffer[] = [];
  let order: number[] = [];
  let coarse: number[] = [];
  const counts: HostCounts = { painted: 0, quick: 0, halved: 0, sent: 0, paintMs: 0, kept: 0, keptMost: 0 };

  const ep = (k: number): number => epoch.get(k) ?? 0;
  const complete = (k: number): boolean => {
    const h = held.get(k);
    return h !== undefined && h.epoch === ep(k) && h.exact;
  };
  const real = (k: number): boolean => p !== null && tileRect(p, k) !== null;
  const kids = (k: number): number[] => childrenOf(k).filter(real);
  /** Every finest tile, nearest the wanted's middle first; every coarser tile, deepest first. */
  const reorder = (): void => {
    if (!p) return;
    const P = p;
    let mx = P.size / 2, mz = P.size / 2;
    const deep = wanted.filter((k) => keyDepth(k) === Math.max(...wanted.map(keyDepth)));
    if (deep.length > 0) {
      const s = spanAt(P, keyDepth(deep[0]!));
      mx = (keyX(deep[0]!) + 0.5) * s;
      mz = (keyZ(deep[0]!) + 0.5) * s;
    }
    order = [];
    coarse = [];
    for (let d = P.depth; d >= 0; d--) {
      const n = 1 << d;
      for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) if (real(tileKey(d, x, z))) (d === P.depth ? order : coarse).push(tileKey(d, x, z));
    }
    const s = P.cell;
    const dist = (k: number): number => Math.hypot((keyX(k) + 0.5) * s - mx, (keyZ(k) + 0.5) * s - mz);
    order.sort((a, b) => dist(a) - dist(b));
  };
  const paint = (k: number, quick: boolean): void => {
    const t0 = performance.now();
    const P = p!, r = tileRect(P, k)!;
    const h = held.get(k);
    const px = h?.px ?? new Uint8ClampedArray(TILE * TILE * 4);
    // A tile at the chart's edge covers columns past it: they stay as they are (never seen: the view is clipped there).
    const s = scaleAt(P, keyDepth(k));
    const tmp = r[2] - r[0] === spanAt(P, keyDepth(k)) && r[3] - r[1] === spanAt(P, keyDepth(k)) ? px : undefined;
    const pt = chartPainter(world!, tmp, r, true, s, quick ? 1 : Infinity);
    while (!pt.step(1 << 20));
    if (!tmp) {
      const w = (r[2] - r[0]) * s;
      for (let y = 0; y < (r[3] - r[1]) * s; y++) px.set(pt.out.subarray(y * w * 4, (y + 1) * w * 4), y * TILE * 4);
    }
    held.set(k, { px, epoch: ep(k), exact: !quick });
    counts.paintMs += performance.now() - t0;
    if (quick) counts.quick++;
    else counts.painted++;
  };
  const halve = (k: number): void => {
    const h = held.get(k);
    const px = h?.px ?? new Uint8ClampedArray(TILE * TILE * 4);
    const cs = childrenOf(k);
    // (One let go has not changed since this tile was last made: its quarter is here.)
    for (let i = 0; i < 4; i++) {
      const c = held.get(cs[i]!)?.px;
      if (c) halveInto(c, px, i & 1, i >> 1);
    }
    held.set(k, { px, epoch: ep(k), exact: true });
    counts.halved++;
  };
  /** Let go, and the page is to have it. */
  const lacking = (k: number): boolean => held.get(k)?.px === null && (wantedSet.has(k) || sent.has(k)) && sent.get(k) !== sig(k);
  /** Lets go the pixels of every finest tile that has done its part. */
  const letGo = (): void => {
    let n = 0;
    for (const [k, h] of held) {
      if (h.px && keyDepth(k) === p!.depth && complete(k) && complete(parentOf(k)) && !sendable(k)) h.px = null;
      if (h.px) n++;
    }
    counts.kept = n;
    counts.keptMost = Math.max(counts.keptMost, n);
  };
  /** Works on `k`: true if anything was done. */
  const produce = (k: number, isWanted: boolean): boolean => {
    if (complete(k) && !lacking(k)) return false;
    if (keyDepth(k) === p!.depth) {
      paint(k, false);
      return true;
    }
    if (kids(k).every(complete)) {
      halve(k);
      return true;
    }
    // (A stale tile keeps its old pixels until its children are painted again: only a tile never painted is quick.)
    if (isWanted && !held.has(k)) {
      paint(k, true);
      return true;
    }
    return false;
  };
  const sig = (k: number): number => {
    const h = held.get(k)!;
    return h.epoch * 2 + (h.exact ? 1 : 0);
  };
  const sendable = (k: number): boolean => !!held.get(k)?.px && (wantedSet.has(k) || sent.has(k)) && sent.get(k) !== sig(k);
  const ship = (k: number): TileOut => {
    const h = held.get(k)!;
    let buf = spare.pop();
    if (!buf || buf.byteLength !== TILE_BYTES) buf = new ArrayBuffer(TILE_BYTES);
    const u = new Uint8Array(buf);
    u.set(h.px!);
    fillMips(u);
    sent.set(k, sig(k));
    inFlight++;
    counts.sent++;
    return { key: k, epoch: h.epoch, exact: h.exact, buf };
  };

  return {
    counts,
    setWorld(next) {
      if (!p || p.size !== next.size) {
        p = pyramidOf(next.size);
        held.clear();
        epoch.clear();
        // (The page starts its layers afresh with a new size.)
        sent.clear();
        world = chartWorld(next, null);
        input = next;
        reorder();
        return;
      }
      const rect = input ? dirtyRect(input, next) : [0, 0, next.size, next.size];
      world = chartWorld(next, world);
      input = next;
      if (!rect) return;
      const [x0, z0, x1, z1] = rect;
      for (let d = 0; d <= p.depth; d++) {
        const s = spanAt(p, d);
        for (let z = Math.floor(z0 / s); z < Math.ceil(z1 / s); z++) {
          for (let x = Math.floor(x0 / s); x < Math.ceil(x1 / s); x++) {
            const k = tileKey(d, x, z);
            epoch.set(k, ep(k) + 1);
          }
        }
      }
    },
    want(keys) {
      wanted = [...keys];
      wantedSet = new Set(wanted);
      reorder();
    },
    drop(key) {
      sent.delete(key);
    },
    back(buf) {
      inFlight = Math.max(0, inFlight - 1);
      if (buf.byteLength === TILE_BYTES && spare.length < IN_FLIGHT * 2) spare.push(buf);
    },
    pump() {
      const out: TileOut[] = [];
      if (!p || !world) return { out, more: false, wantedDone: true };
      const root = tileKey(0, 0, 0);
      // The root first, at once (a quick one if nothing is painted yet): the map has something to show.
      if (!held.has(root)) produce(root, true);
      const ready = (): void => {
        for (const k of wanted) {
          if (inFlight >= IN_FLIGHT) return;
          if (sendable(k)) out.push(ship(k));
        }
        for (const k of [...sent.keys()]) {
          if (inFlight >= IN_FLIGHT) return;
          if (!wantedSet.has(k) && sendable(k)) out.push(ship(k));
        }
      };
      ready();
      let did = false;
      for (const k of wanted) if (!did && produce(k, true)) did = true;
      // (A parent as soon as its four are painted, so they can be let go: few are ever held at once.)
      if (!did) for (const k of coarse) if (!did && produce(k, false)) did = true;
      if (!did) for (const k of order) if (!did && produce(k, false)) did = true;
      ready();
      if (p.depth > 0) letGo();
      const wantedDone = wanted.every((k) => held.has(k) && sent.get(k) === sig(k) && (complete(k) || (keyDepth(k) < p!.depth && !kids(k).every(complete))));
      const waiting = [...wanted, ...sent.keys()].some((k) => held.has(k) && sendable(k));
      return { out, more: did || (waiting && inFlight < IN_FLIGHT), wantedDone };
    },
  };
}
