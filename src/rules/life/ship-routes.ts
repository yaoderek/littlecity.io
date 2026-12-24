// Ways for the big ships (L38–L42): how far every point of the sea is from
// anything a hull must not touch, whether a hull fits at a pose, and routes
// from the edge of the map to a berth and away again that a whole hull can
// sail, bow first, round gentle curves. Pure: it reads a terrain and the
// columns that hold anything, and nothing else, so the rules (is there a
// way in?) and the harbour system (sail it) agree by construction.
//
// HOW.
//   1. Obstacles are columns: land (terrain above the sea), anything built in
//      a column (a dock, a pier, a bridge over the water, a house on stilts),
//      and whatever the caller adds (a moored ship, the small boats'
//      moorings). A distance field on a half-column grid says how far each
//      point is from the nearest obstacle column.
//   2. A hull is a line of discs from stern to bow, narrower at the ends. It
//      fits at a pose if each disc's centre is at least its radius (plus a
//      margin) from every obstacle: `hullClear`.
//   3. A route is a shortest way over column centres where a hull fits
//      (Dijkstra; a little dearer where the water is tight), its corners cut
//      where the straight run between two points is clear, then rounded
//      (Chaikin) where the rounding stays clear. A whole path is then swept
//      with the hull, heading along its tangent: `pathClear`.
//   4. An arrival comes up over an edge of the map, sails the route to a
//      point astern of the berth, lines up with the quay and glides along it
//      to lie a little off; the mooring lines take it the last stretch. A
//      departure glides on ahead and turns away to another edge.

import { hyp } from '@/core/hyp';
import { columnIndex, keyX, keyZ, SIZE_X, SIZE_Z, type CellKey, SCAN_X0, SCAN_Z0, SCAN_X1, SCAN_Z1, inScan, MAP_DEFAULT, withScanBox } from '@/core/grid';
import { markColumns } from '@/resolve/layers';
import type { Kind } from '@/core/kinds';
import type { Terrain } from '@/core/world';
import { TERRAIN } from '@/style/terrain';

export type Pt = readonly [number, number];

/** Samples per column of the distance field. */
const FINE = 2;
/** The sample at a column's middle, from its corner (FINE is even). */
const MID = FINE >> 1;
/** The fine grid's size, for the map open now (set by fine()). */
let NX = 0,
  NZ = 0;
const fine = (): void => {
  NX = SIZE_X * FINE + 1;
  NZ = SIZE_Z * FINE + 1;
};
/** Distances are worked out this far; anything further is "far". */
const REACH = 6;

export interface SeaField {
  /** Obstacle columns, one byte each (1 = blocked). */
  blocked: Uint8Array;
  /** Distance from each half-column sample to the nearest obstacle column, capped at REACH (a big map's: put together when asked, for the tests). */
  readonly dist: Float32Array;
  /** Distance at any point (bilinear between samples; off the map: from the nearest sample). */
  at(x: number, z: number): number;
  /**
   * (Platform 09) The distance at the middle of column (x, z) of the map: the very number `at(x + 0.5, z + 0.5)`
   * gives (the middle is a sample, so the blend there is that sample), read straight off it.
   */
  col(x: number, z: number): number;
}

/** The obstacle columns of a town: land, and every column with anything built in it. */
export function obstacleColumns(terrain: Terrain, kinds: ReadonlyMap<CellKey, Kind> | Iterable<CellKey>): Uint8Array {
  const m = landMask(terrain.height, SIZE_X * SIZE_Z);
  // (A joined plan's kinds are a map, and no `Map`: src/resolve/layers.ts.)
  if ('get' in kinds) markColumns(kinds, m, 1);
  else for (const k of kinds) m[columnIndex(keyX(k), keyZ(k))] = 1;
  return m;
}

/**
 * (Platform 19b) 1 for each of the first `n` columns above the sea. Four columns at a time where the table allows: a
 * district's own land on the big chart is a few thousand columns of its million, the rest sea.
 */
export function landMask(height: Uint8Array, n: number): Uint8Array {
  const m = new Uint8Array(n);
  const words = height.byteOffset % 4 === 0 ? Math.min(n, height.length) >> 2 : 0;
  if (words) {
    const h4 = new Uint32Array(height.buffer, height.byteOffset, words);
    for (let w = 0; w < words; w++) {
      if (h4[w] === 0) continue;
      for (let i = w * 4; i < w * 4 + 4; i++) if (height[i]! > 0) m[i] = 1;
    }
  }
  for (let i = words * 4; i < n; i++) if (height[i]! > 0) m[i] = 1;
  return m;
}

/** Fields worked out lately, newest first. Callers share them and none writes to `blocked` or `dist`. */
const recent: { hash: number; box: string; key: Uint8Array; field: SeaField }[] = [];
const RECENT = 4;
/** (Platform 09) The big map's field that lent the last one its tiles: kept to lend again. */
let lender: SeaField | null = null;

/** Two masks hold the same bytes (four at a time where both are aligned to it). */
export function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let i = 0;
  if (a.byteOffset % 4 === 0 && b.byteOffset % 4 === 0) {
    const n = a.length >> 2;
    const wa = new Uint32Array(a.buffer, a.byteOffset, n), wb = new Uint32Array(b.buffer, b.byteOffset, n);
    for (let k = 0; k < n; k++) if (wa[k] !== wb[k]) return false;
    i = n << 2;
  }
  for (; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

/** (World 06) A mask's hash for the caches, four bytes at a time where it is aligned to it (the wide chart's is a million). */
export function maskHash(m: Uint8Array): number {
  let hash = 2166136261, i = 0;
  if (m.byteOffset % 4 === 0) {
    const n = m.length >> 2;
    const w = new Uint32Array(m.buffer, m.byteOffset, n);
    for (let k = 0; k < n; k++) hash = Math.imul(hash ^ w[k]!, 16777619);
    i = n << 2;
  }
  for (; i < m.length; i++) hash = Math.imul(hash ^ m[i]!, 16777619);
  return hash;
}

/** The field for a mask, worked out once per shape of shore: nearly every resolve asks again with the same columns. */
export function seaField(blocked: Uint8Array): SeaField {
  const hash = maskHash(blocked);
  // (Perf, Lights: compared four bytes at a time, without a call per byte: a 256 world's mask is 65,536.)
  // (Platform 14c) And in the same scan box: a field counts only what lies in the box it was made in, so one made
  // for a harbour's window is not another's, nor the whole map's.
  const box = `${SIZE_X},${SIZE_Z},${SCAN_X0},${SCAN_Z0},${SCAN_X1},${SCAN_Z1}`;
  const at = recent.findIndex((r) => r.hash === hash && r.box === box && sameBytes(r.key, blocked));
  if (at >= 0) {
    const [hit] = recent.splice(at, 1);
    recent.unshift(hit!);
    return hit!.field;
  }
  // The key is a private copy: a caller reuses and edits its own mask after asking.
  const key = blocked.slice();
  // (Platform 09) A big map's new field borrows the tiles a recent one has already worked out wherever no
  // column near them differs: another ship moved alongside changes a few columns, not the whole sea.
  // Of the recent ones in the same scan box, and the one lent from last time, the one with the most tiles
  // worked out (a harbour's quick checks make fields that read one tile, and push out the one a whole
  // voyage was planned in).
  fine();
  let like: SeaField | undefined, most = 0;
  for (const f of [lender, ...recent.map((r) => r.field)]) {
    const p = f && lazyParts.get(f);
    if (!p || p.box !== box) continue;
    let n = 0;
    for (let t = 0; t < p.done.length; t++) n += p.done[t]!;
    if (n > most) {
      most = n;
      like = f;
    }
  }
  const field = SIZE_X > MAP_DEFAULT ? lazySeaField(key, like) : eagerSeaField(key);
  recent.unshift({ hash, box, key, field });
  if (recent.length > RECENT) recent.pop();
  return field;
}

export function seaFieldUncached(blocked: Uint8Array): SeaField {
  fine();
  return SIZE_X > MAP_DEFAULT ? lazySeaField(blocked) : eagerSeaField(blocked);
}

/** The whole field at once (the island's way; exported for the test that the lazy one matches it). */
export function eagerSeaField(blocked: Uint8Array): SeaField {
  fine();
  const dist = new Float32Array(NX * NZ).fill(REACH);
  const is = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < SIZE_X && z < SIZE_Z && blocked[columnIndex(x, z)] === 1;
  for (let z = SCAN_Z0; z < SCAN_Z1; z++) {
    for (let x = SCAN_X0; x < SCAN_X1; x++) {
      if (!is(x, z)) continue;
      let edge = false;
      for (let dz = -1; dz <= 1 && !edge; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          const ax = x + dx, az = z + dz;
          if (ax < 0 || az < 0 || ax >= SIZE_X || az >= SIZE_Z) continue;
          if (!is(ax, az)) {
            edge = true;
            break;
          }
        }
      }
      if (!edge) {
        for (let j = z * FINE; j <= (z + 1) * FINE; j++) for (let i = x * FINE; i <= (x + 1) * FINE; i++) dist[i + j * NX] = 0;
        continue;
      }
      const i0 = Math.max(0, Math.floor((x - REACH) * FINE)), i1 = Math.min(NX - 1, Math.ceil((x + 1 + REACH) * FINE));
      const j0 = Math.max(0, Math.floor((z - REACH) * FINE)), j1 = Math.min(NZ - 1, Math.ceil((z + 1 + REACH) * FINE));
      for (let j = j0; j <= j1; j++) {
        const pz = j / FINE;
        const ez = pz < z ? z - pz : pz > z + 1 ? pz - z - 1 : 0;
        for (let i = i0; i <= i1; i++) {
          const px = i / FINE;
          const ex = px < x ? x - px : px > x + 1 ? px - x - 1 : 0;
          const d = hyp(ex, ez);
          if (d < dist[i + j * NX]!) dist[i + j * NX] = d;
        }
      }
    }
  }
  return {
    blocked,
    dist,
    at(x, z) {
      const fx = Math.min(NX - 1.001, Math.max(0, x * FINE)), fz = Math.min(NZ - 1.001, Math.max(0, z * FINE));
      const i = Math.floor(fx), j = Math.floor(fz);
      const tx = fx - i, tz = fz - j;
      const a = dist[i + j * NX]!, b = dist[i + 1 + j * NX]!, c = dist[i + (j + 1) * NX]!, d = dist[i + 1 + (j + 1) * NX]!;
      // Bilinear reading can overstate the distance a little between samples round a corner: take a bit off.
      return (a + (b - a) * tx) * (1 - tz) + (c + (d - c) * tx) * tz - 0.04;
    },
    col(x, z) {
      return dist[x * FINE + MID + (z * FINE + MID) * NX]! - 0.04;
    },
  };
}

/** Columns a side of the tiles a big map's sea field is worked out in, as ships first ask about them. */
const TILE = 16;
/** (Platform 33) Samples a side of a tile, and of the page it is kept in (the map's last tiles own one sample more). */
const TILE_SAMPLES = TILE * FINE, PAGE_SIDE = TILE_SAMPLES + 1;
/** (Platform 33) Columns a side of the pages of what each column is (a power of two), as bits. */
const KIND_BITS = 6;

/**
 * One world: the same field on a big map, worked out a tile at a time when something first reads it
 * (a ship plans across the water near its own harbour, not the whole sea). Every sample is the least
 * distance to any obstacle column, so working it out by tiles gives the very same numbers.
 */
export function lazySeaField(blocked: Uint8Array, like?: SeaField): SeaField {
  fine();
  const nx = NX, nz = NZ;
  const tilesX = Math.ceil(SIZE_X / TILE), tilesZ = Math.ceil(SIZE_Z / TILE);
  const done = new Uint8Array(tilesX * tilesZ);
  // (Platform 33) A tile's samples in a page of their own, made when it is worked out and never written again: on the big
  // world's 1024 chart a field was one array of 16.8 MB, a few of them kept and one more for every ship moved alongside
  // (a gigabyte made in half a minute of a fight), of which ships read a few hundred tiles of 4 KB.
  const pages: (Float32Array | undefined)[] = new Array<Float32Array | undefined>(tilesX * tilesZ).fill(undefined);
  /** Each column: 0 not looked at yet, 1 open, 2 blocked all round, 3 blocked at the water's edge. By pages, as looked at. */
  const kindPages: (Uint8Array | undefined)[] = [];
  const kindsAcross = (SIZE_X >> KIND_BITS) + 1, kindMask = (1 << KIND_BITS) - 1;
  const x0s = SCAN_X0, z0s = SCAN_Z0, x1s = SCAN_X1, z1s = SCAN_Z1;
  const box = `${SIZE_X},${SIZE_Z},${x0s},${z0s},${x1s},${z1s}`;
  // (Platform 09) A tile's samples are a function of the columns within REACH + 1 of it (and theirs within 1:
  // whether one is at the water's edge) and of the scan box. Where another field on the same box has a tile
  // worked out and not one of those columns differs, its numbers are this field's very numbers: copied, not
  // worked out again. The others are `like` (held weakly, so fields borrowing from fields keep no chain of
  // old ones alive) and whichever field the harbour has lately worked out ahead (`lender`).
  const likeParts = like ? lazyParts.get(like) : undefined;
  const donor = likeParts ? new WeakRef(likeParts) : null;
  const masks = new WeakMap<LazyParts, Uint8Array | null>();
  /** For another field: 1 for each tile none of whose columns differ (null: another box, or too many differ). */
  const maskOf = (q: LazyParts): Uint8Array | null => {
    let m = masks.get(q);
    if (m !== undefined) return m;
    m = null;
    if (q.box === box && q.blocked.length === blocked.length) {
      m = new Uint8Array(tilesX * tilesZ).fill(1);
      const R2 = Math.ceil(REACH) + 2;
      let differ = 0;
      // (Platform 23) Four columns at a time where both are aligned to it, a column at a time only in a word that
      // differs: the same columns in the same order (the 1024 chart's mask is a million; 10 ms a field before).
      const qb = q.blocked;
      const differs = (c: number): void => {
        if (blocked[c] === qb[c]) return;
        if (++differ > 1024) {
          m = null;
          return;
        }
        const x = c % SIZE_X, z = Math.floor(c / SIZE_X);
        for (let tz = Math.max(0, Math.floor((z - R2) / TILE) - 1); m && tz <= Math.min(tilesZ - 1, Math.floor((z + R2) / TILE) + 1); tz++) {
          if (z < tz * TILE - R2 || z >= (tz + 1) * TILE + R2) continue;
          for (let tx = Math.max(0, Math.floor((x - R2) / TILE) - 1); tx <= Math.min(tilesX - 1, Math.floor((x + R2) / TILE) + 1); tx++) {
            if (x >= tx * TILE - R2 && x < (tx + 1) * TILE + R2) m[tx + tz * tilesX] = 0;
          }
        }
      };
      const words = blocked.byteOffset % 4 === 0 && qb.byteOffset % 4 === 0 ? blocked.length >> 2 : 0;
      if (words) {
        const wa = new Uint32Array(blocked.buffer, blocked.byteOffset, words), wb = new Uint32Array(qb.buffer, qb.byteOffset, words);
        for (let k = 0; k < words && m; k++) if (wa[k] !== wb[k]) for (let c = k << 2; c < (k << 2) + 4 && m; c++) differs(c);
      }
      for (let c = words << 2; c < blocked.length && m; c++) differs(c);
    }
    masks.set(q, m);
    return m;
  };
  let self: LazyParts | null = null;
  /** Another field's very numbers for tile t, if one has them. */
  const lent = (t: number): LazyParts | null => {
    for (const q of [donor?.deref(), lender ? lazyParts.get(lender) : undefined]) if (q && q !== self && q.done[t] && maskOf(q)?.[t]) return q;
    return null;
  };
  const is = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < SIZE_X && z < SIZE_Z && blocked[columnIndex(x, z)] === 1;
  const tile = (tx: number, tz: number): void => {
    const t = tx + tz * tilesX;
    if (tx < 0 || tz < 0 || tx >= tilesX || tz >= tilesZ || done[t]) return;
    done[t] = 1;
    // The samples this tile owns, and the obstacle columns that can reach them.
    const si0 = tx * TILE * FINE, si1 = Math.min(nx - 1, (tx + 1) * TILE * FINE - 1 + (tx === tilesX - 1 ? 1 : 0));
    const sj0 = tz * TILE * FINE, sj1 = Math.min(nz - 1, (tz + 1) * TILE * FINE - 1 + (tz === tilesZ - 1 ? 1 : 0));
    const from = lent(t);
    if (from) {
      pages[t] = from.pages[t];
      return;
    }
    const page = (pages[t] = new Float32Array(PAGE_SIDE * PAGE_SIDE).fill(REACH));
    const cx0 = Math.max(x0s, tx * TILE - REACH - 1), cx1 = Math.min(x1s, (tx + 1) * TILE + REACH + 1);
    const cz0 = Math.max(z0s, tz * TILE - REACH - 1), cz1 = Math.min(z1s, (tz + 1) * TILE + REACH + 1);
    for (let z = cz0; z < cz1; z++) {
      for (let x = cx0; x < cx1; x++) {
        // (Platform 09) What a column is, worked out once for the field, not once for each tile it reaches.
        const kp = (x >> KIND_BITS) + (z >> KIND_BITS) * kindsAcross, c = (x & kindMask) + ((z & kindMask) << KIND_BITS);
        const kinds = (kindPages[kp] ??= new Uint8Array(1 << (2 * KIND_BITS)));
        let k = kinds[c]!;
        if (k === 0) {
          if (!is(x, z)) k = 1;
          else {
            let edge = false;
            for (let dz = -1; dz <= 1 && !edge; dz++) for (let dx = -1; dx <= 1; dx++) if (!is(x + dx, z + dz) && x + dx >= 0 && z + dz >= 0 && x + dx < SIZE_X && z + dz < SIZE_Z) edge = true;
            k = edge ? 3 : 2;
          }
          kinds[c] = k;
        }
        if (k === 1) continue;
        const edge = k === 3;
        const reach = edge ? REACH : 0;
        const i0 = Math.max(si0, Math.floor((x - reach) * FINE)), i1 = Math.min(si1, Math.ceil((x + 1 + reach) * FINE));
        const j0 = Math.max(sj0, Math.floor((z - reach) * FINE)), j1 = Math.min(sj1, Math.ceil((z + 1 + reach) * FINE));
        for (let j = j0; j <= j1; j++) {
          const pz = j / FINE;
          const ez = pz < z ? z - pz : pz > z + 1 ? pz - z - 1 : 0;
          const ez2 = ez * ez, row = (j - sj0) * PAGE_SIDE - si0;
          for (let i = i0; i <= i1; i++) {
            const px = i / FINE;
            const ex = px < x ? x - px : px > x + 1 ? px - x - 1 : 0;
            const cur = page[row + i]!;
            // (Platform 09) A sample already nearer to another column than this one is skipped without its
            // hypot: only where the square of this distance is certainly the larger (a margin far above any
            // rounding), so every sample takes the very same least as before. A 256 world's sea: 28 ms → less.
            if (edge && ex * ex + ez2 > cur * cur * (1 + 1e-9)) continue;
            const d = edge ? hyp(ex, ez) : 0;
            if (d < cur) page[row + i] = d;
          }
        }
      }
    }
  };
  /** The sample (i, j), its tile worked out if it is not. */
  const sample = (i: number, j: number): number => {
    const tx = Math.min(tilesX - 1, Math.floor(i / TILE_SAMPLES)), tz = Math.min(tilesZ - 1, Math.floor(j / TILE_SAMPLES)), t = tx + tz * tilesX;
    if (!done[t]) tile(tx, tz);
    return pages[t]![i - tx * TILE_SAMPLES + (j - tz * TILE_SAMPLES) * PAGE_SIDE]!;
  };
  const field: SeaField = {
    blocked,
    get dist() {
      const all = new Float32Array(nx * nz);
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) all[i + j * nx] = sample(i, j);
      return all;
    },
    at(x, z) {
      const fx = Math.min(nx - 1.001, Math.max(0, x * FINE)), fz = Math.min(nz - 1.001, Math.max(0, z * FINE));
      const i = Math.floor(fx), j = Math.floor(fz);
      const tx = fx - i, tz = fz - j;
      const a = sample(i, j), b = sample(i + 1, j), c = sample(i, j + 1), d = sample(i + 1, j + 1);
      return (a + (b - a) * tx) * (1 - tz) + (c + (d - c) * tx) * tz - 0.04;
    },
    col: (x, z) => sample(x * FINE + MID, z * FINE + MID) - 0.04,
  };
  let next = 0;
  const ahead = (): boolean => {
    while (next < done.length && done[next]) next++;
    if (next >= done.length) return false;
    tile(next % tilesX, Math.floor(next / tilesX));
    return true;
  };
  self = { blocked, pages, done, box, ahead };
  lazyParts.set(field, self);
  return field;
}

/** (Platform 09) What a big map's field keeps for a later one to borrow from: its columns, samples, tiles done. */
interface LazyParts {
  blocked: Uint8Array;
  /** Each tile's samples, once worked out (a field that borrows a tile has the very same page). */
  pages: readonly (Float32Array | undefined)[];
  done: Uint8Array;
  box: string;
  /** Works out one more tile not asked for yet; false once all are. */
  ahead: () => boolean;
}
const lazyParts = new WeakMap<SeaField, LazyParts>();

/**
 * (Platform 09) A few more tiles of the newest big-map field worked out ahead, a frame at a time: the first
 * ship to plan across the whole sea after the shore changed no longer works it all out in one frame (a 256
 * world: 25 ms, about 0.1 ms a tile; a tile another field lends is a copy). The very same numbers, sooner;
 * nothing at all on a map of the island's size, where a field is worked out whole when it is made.
 */
export function seaAhead(tiles: number): void {
  const box = `${SIZE_X},${SIZE_Z},${SCAN_X0},${SCAN_Z0},${SCAN_X1},${SCAN_Z1}`;
  const field = recent.find((r) => lazyParts.get(r.field)?.box === box)?.field;
  const p = field && lazyParts.get(field);
  if (!p) return;
  let more = true;
  for (let k = 0; k < tiles && more; k++) more = p.ahead();
  // All worked out: kept to lend its tiles to the fields made after it (the harbour's quick checks soon push
  // it out of `recent`).
  if (!more) lender = field;
}

/** A hull for keeping clear: its extent along its length from its origin (stern < 0 < bow) and its half-beam. */
export interface HullSize {
  stern: number;
  bow: number;
  halfBeam: number;
}

/** The discs that stand for a hull: [along, radius] pairs, stern to bow. */
function discsOf(h: HullSize): [number, number][] {
  const len = h.bow - h.stern;
  const n = Math.max(3, Math.ceil(len / 0.45));
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    // Full beam over the middle; toward the ends the hull narrows (a sharper bow than stern).
    const w = u < 0.25 ? 0.55 + 0.45 * (u / 0.25) : u > 0.62 ? Math.max(0.2, 1 - 0.8 * ((u - 0.62) / 0.38) ** 1.4) : 1;
    out.push([h.stern + len * u, h.halfBeam * w]);
  }
  return out;
}
const DISCS = new WeakMap<HullSize, [number, number][]>();

/** Does the hull fit with its origin at (x, z), heading `yaw` (0 = +Z), `margin` clear of everything? */
export function hullClear(field: SeaField, h: HullSize, x: number, z: number, yaw: number, margin: number): boolean {
  let discs = DISCS.get(h);
  if (!discs) DISCS.set(h, (discs = discsOf(h)));
  const sx = Math.sin(yaw), cz = Math.cos(yaw);
  for (const [along, r] of discs) {
    if (field.at(x + sx * along, z + cz * along) < r + margin) return false;
  }
  return true;
}

// ───────────────────────────────────────────────────────────── paths ──

export interface Path {
  points: Pt[];
  /** Cumulative length at each point. */
  cum: number[];
  length: number;
}

export function pathOf(points: readonly Pt[]): Path {
  const pts = points.filter((p, i) => i === 0 || hyp(p[0] - points[i - 1]![0], p[1] - points[i - 1]![1]) > 1e-6);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + hyp(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  return { points: pts as Pt[], cum, length: cum[cum.length - 1]! };
}

/** Where a path is at distance s, and its heading there (taken over a short stretch, so it turns smoothly). */
export function pathAt(p: Path, s: number, out = { x: 0, z: 0, yaw: 0 }): { x: number; z: number; yaw: number } {
  const where = (d: number): [number, number] => {
    const pts = p.points;
    if (pts.length === 1) return [pts[0]![0], pts[0]![1]];
    const c = Math.max(0, Math.min(p.length, d));
    let lo = 0, hi = pts.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (p.cum[mid]! <= c) lo = mid;
      else hi = mid;
    }
    const seg = p.cum[hi]! - p.cum[lo]!;
    const t = seg > 0 ? (c - p.cum[lo]!) / seg : 0;
    return [pts[lo]![0] + (pts[hi]![0] - pts[lo]![0]) * t, pts[lo]![1] + (pts[hi]![1] - pts[lo]![1]) * t];
  };
  const [x, z] = where(s);
  const look = 0.5;
  let a = where(s - look), b = where(s + look);
  if (s - look < 0) {
    // At the start: look ahead only.
    a = where(0);
    b = where(Math.min(p.length, 2 * look));
  } else if (s + look > p.length) {
    a = where(Math.max(0, p.length - 2 * look));
    b = where(p.length);
  }
  out.x = x;
  out.z = z;
  out.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
  return out;
}

/** Sweeps a hull along a path (from `from` to `to`, every `step`), heading along it. True if it fits all the way. */
export function pathClear(field: SeaField, h: HullSize, p: Path, margin: number, from = 0, to = p.length, step = 0.25): boolean {
  const q = { x: 0, z: 0, yaw: 0 };
  for (let s = from; s <= to + 1e-9; s += step) {
    pathAt(p, Math.min(s, to), q);
    if (!hullClear(field, h, q.x, q.z, q.yaw, margin)) return false;
  }
  return true;
}

/** A straight run from a to b where a disc of radius r (plus margin) fits all the way. */
function runClear(field: SeaField, a: Pt, b: Pt, r: number): boolean {
  const len = hyp(b[0] - a[0], b[1] - a[1]);
  const n = Math.max(1, Math.ceil(len / 0.2));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    if (field.at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) < r) return false;
  }
  return true;
}

/** Chaikin's corner cutting, `rounds` times, keeping the ends. */
export function chaikin(pts: readonly Pt[], rounds: number): Pt[] {
  let p = pts.slice() as Pt[];
  for (let k = 0; k < rounds; k++) {
    if (p.length < 3) return p;
    const out: Pt[] = [p[0]!];
    for (let i = 0; i + 1 < p.length; i++) {
      const a = p[i]!, b = p[i + 1]!;
      out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    out.push(p[p.length - 1]!);
    p = out;
  }
  return p;
}

/** Columns a hull of half-beam `r` may have its middle in: clear of obstacles by r. */
export interface Graph {
  field: SeaField;
  r: number;
  /**
   * (Platform 14c) The box it was searched in (the scan box then): columns x0 ≤ x < x0 + w, z0 ≤ z < z0 + h.
   * `cost` and `prev` hold that box only, a column at (x − x0) + (z − z0)·w: a search inside a window round a
   * harbour costs the window, however big the map. On the whole map the very same arrays as before.
   */
  x0: number;
  z0: number;
  w: number;
  h: number;
  /** Shortest cost from the source to every column of the box (Infinity: unreachable). Read with costAt. */
  cost: Float64Array;
  /** The column before each on its shortest way (an index in the box; −1 none). Read with prevAt. */
  prev: Int32Array;
}

/** The shortest cost from a graph's source to column (x, z) of the map (Infinity: unreachable, or outside its box). */
export function costAt(g: Graph, x: number, z: number): number {
  const lx = x - g.x0, lz = z - g.z0;
  return lx < 0 || lz < 0 || lx >= g.w || lz >= g.h ? Infinity : g.cost[lx + lz * g.w]!;
}

/** The map column (its index) before (x, z) on its shortest way from a graph's source; −1 none. */
export function prevAt(g: Graph, x: number, z: number): number {
  const lx = x - g.x0, lz = z - g.z0;
  if (lx < 0 || lz < 0 || lx >= g.w || lz >= g.h) return -1;
  const p = g.prev[lx + lz * g.w]!;
  return p < 0 ? -1 : columnIndex(g.x0 + (p % g.w), g.z0 + Math.floor(p / g.w));
}

const inMap = (x: number, z: number): boolean => inScan(x, z);

/** Dijkstra from the column holding `from` over columns where a disc of radius r fits. */
export function graphFrom(field: SeaField, from: Pt, r: number): Graph {
  return runToEnd(graphSteps(field, from, r));
}

/**
 * (Platform 23) graphFrom in steps: the search pauses every SEARCH_PART columns settled (a harbour's window on the
 * big chart was a search of 40 to 60 ms in one frame). The very same graph; kept as graphFrom keeps it.
 */
export function* graphSteps(field: SeaField, from: Pt, r: number): Generator<void, Graph> {
  const sx = Math.floor(from[0]), sz = Math.floor(from[1]);
  // (Perf, Lights: the graph is a function of the field, the column it starts from, r and the scan box. A ship
  // leaving the same berth again on the same sea gets the same one: kept, not searched for again.)
  const box = `${SIZE_X},${SIZE_Z},${SCAN_X0},${SCAN_Z0},${SCAN_X1},${SCAN_Z1}`;
  const kept = graphs.findIndex((k) => k.field === field && k.sx === sx && k.sz === sz && k.r === r && k.box === box);
  if (kept >= 0) {
    const [k] = graphs.splice(kept, 1);
    graphs.unshift(k!);
    return k!.g;
  }
  const g = yield* searchSteps(field, sx, sz, r, windowed ? WINDOW_PART : SEARCH_PART);
  // (Another may have searched the same meanwhile: one kept.)
  const again = graphs.findIndex((k) => k.field === field && k.sx === sx && k.sz === sz && k.r === r && k.box === box);
  if (again >= 0) graphs.splice(again, 1);
  graphs.unshift({ field, sx, sz, r, box, g });
  if (graphs.length > GRAPHS) graphs.pop();
  return g;
}

/** Graphs searched lately, newest first (read only: routeTo reads them). */
const graphs: { field: SeaField; sx: number; sz: number; r: number; box: string; g: Graph }[] = [];
// (Platform 09: eight, not four: a ship planning her way out may try five clear points, each its own graph, and
// asks again each second while a lane is crossed; with four kept, every one was searched again each time.)
const GRAPHS = 8;

/** (Platform 23) Columns a search settles between pauses (searchSteps). */
const SEARCH_PART = 6000;
/**
 * (Platform 33) And in a big map's window, where whoever plans takes as many steps as the frame has time for
 * (src/life/ships/visit.ts): a pause every so many columns, and every so many straight runs tried along a route (a
 * search's part was 10 ms and the straightening of a route 30 ms, on a Mac on its battery).
 */
const WINDOW_PART = 250, RUNS_PART = 4;

/**
 * The sea searched from a column, in steps (Platform 23: it pauses every `part` columns settled). `until` (Platform 33): it
 * is done once every column as near as the nearest of these is settled; what lies further is not to be read.
 */
function* searchSteps(field: SeaField, sx: number, sz: number, r: number, part = SEARCH_PART, until?: (x: number, z: number) => boolean): Generator<void, Graph> {
  // (Platform 14c) Only the scan box is searched, and only its columns are kept: a harbour on a big map plans in
  // a window round itself (src/life/ships/visit.ts), and its search is the window's size, not the map's.
  const X0 = SCAN_X0, Z0 = SCAN_Z0, X1 = SCAN_X1, Z1 = SCAN_Z1;
  const W = X1 - X0, H = Z1 - Z0;
  const n = W * H;
  const cost = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const g: Graph = { field, r, x0: X0, z0: Z0, w: W, h: H, cost, prev };
  if (!inMap(sx, sz)) return g;
  // (Perf, Lights: each column's room is read once, not once for each of its eight neighbours, and the queue
  // is kept in typed arrays. The same order of settling as before: least cost first, then least column, a
  // total order, so the same graph. A ship leaving on a 256 world searched the whole sea: a 230 ms frame.)
  // (Platform 09: and the loop is written out, with no call per neighbour: whether a hull fits in a column is
  // kept beside its room (0 not asked yet, 1 fits, 2 does not). The very same sums in the very same order, so
  // the very same graph; `searchFrom` before this is kept in sea-graph.test.ts and the two are compared.)
  // Indices are the box's: (x − X0) + (z − Z0)·W, in the same order as the map's (row by row), so the same ties.
  const room = new Float64Array(n);
  const fits = new Uint8Array(n);
  /** Whether a hull fits at column (x, z), its room read once (inMap first, as before). */
  const ok = (x: number, z: number): boolean => {
    if (x < X0 || z < Z0 || x >= X1 || z >= Z1) return false;
    const i = x - X0 + (z - Z0) * W;
    let f = fits[i]!;
    if (f === 0) {
      const v = field.col(x, z);
      room[i] = v;
      fits[i] = f = v >= r ? 1 : 2;
    }
    return f === 1;
  };
  let hd = new Float64Array(1024), hi = new Int32Array(1024);
  let size = 0;
  const push = (d: number, i: number): void => {
    if (size === hd.length) {
      const nd = new Float64Array(size * 2), ni = new Int32Array(size * 2);
      nd.set(hd);
      ni.set(hi);
      hd = nd;
      hi = ni;
    }
    let k = size++;
    while (k > 0) {
      const p = (k - 1) >> 1;
      const pd = hd[p]!;
      if (!(d < pd || (d === pd && i < hi[p]!))) break;
      hd[k] = pd;
      hi[k] = hi[p]!;
      k = p;
    }
    hd[k] = d;
    hi[k] = i;
  };
  const start = sx - X0 + (sz - Z0) * W;
  cost[start] = 0;
  push(0, start);
  const done = new Uint8Array(n);
  const S2 = Math.SQRT2;
  let settled = 0, enough = Infinity;
  while (size > 0) {
    // Take the least off the queue.
    const d = hd[0]!, i = hi[0]!;
    size--;
    if (size > 0) {
      const ld = hd[size]!, li = hi[size]!;
      let k = 0;
      for (;;) {
        const l = 2 * k + 1;
        if (l >= size) break;
        let c = l;
        const rr = l + 1;
        if (rr < size && (hd[rr]! < hd[l]! || (hd[rr] === hd[l] && hi[rr]! < hi[l]!))) c = rr;
        const cd = hd[c]!;
        if (!(cd < ld || (cd === ld && hi[c]! < li))) break;
        hd[k] = cd;
        hi[k] = hi[c]!;
        k = c;
      }
      hd[k] = ld;
      hi[k] = li;
    }
    if (done[i]) continue;
    done[i] = 1;
    if (d > enough) break;
    // (Platform 23) A pause: the queue and every table are this generator's own, so the search goes on as it was.
    if (++settled % part === 0) yield;
    const lx = i % W;
    const x = X0 + lx, z = Z0 + (i - lx) / W;
    if (until && enough === Infinity && until(x, z)) enough = d;
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dz === 0) continue;
        const ax = x + dx, az = z + dz;
        if (!ok(ax, az)) continue;
        const diag = dx !== 0 && dz !== 0;
        if (diag && (!ok(x + dx, z) || !ok(x, z + dz))) continue;
        const j = ax - X0 + (az - Z0) * W;
        // Dearer where the water is tight: ships keep to the middle of a channel and well off the land.
        const nd = d + (diag ? S2 : 1) * (1 + 1.5 * Math.max(0, r + 1.5 - room[j]!));
        if (nd < cost[j]!) {
          cost[j] = nd;
          prev[j] = i;
          push(nd, j);
        }
      }
    }
  }
  return g;
}

/** The column route from a graph's source to the column holding `to`, as points to steer for, source first; null if none. */
export function routeTo(g: Graph, from: Pt, to: Pt): Pt[] | null {
  return runToEnd(routeSteps(g, from, to));
}
/** (Platform 33) `routeTo` in steps, in a big map's window (elsewhere whole). */
function* routeSteps(g: Graph, from: Pt, to: Pt): Generator<void, Pt[] | null> {
  const tx = Math.floor(to[0]), tz = Math.floor(to[1]);
  if (!inMap(tx, tz) || costAt(g, tx, tz) === Infinity) return null;
  const goal = tx - g.x0 + (tz - g.z0) * g.w;
  const cols: Pt[] = [];
  for (let i = goal; i !== -1; i = g.prev[i]!) cols.push([g.x0 + (i % g.w) + 0.5, g.z0 + Math.floor(i / g.w) + 0.5]);
  cols.reverse();
  const pts: Pt[] = [from, ...cols.slice(1, -1), to];
  // Cut the corners: from each point, straight to the farthest later one that can be reached clear.
  const out: Pt[] = [from];
  let runs = 0;
  for (let i = 0; i < pts.length - 1; ) {
    let j = pts.length - 1;
    while (j > i + 1 && !runClear(g.field, pts[i]!, pts[j]!, g.r)) {
      j--;
      if (windowed && ++runs % RUNS_PART === 0) yield;
    }
    out.push(pts[j]!);
    i = j;
  }
  return out;
}

// ─────────────────────────────────────────────── edges of the map ──

export interface EdgePoint {
  x: number;
  z: number;
  /** Heading into the map (yaw). */
  yaw: number;
  /** Which edge: 0 N (z small), 1 E, 2 S, 3 W. */
  side: number;
}

/**
 * Points `inset` columns in from the map's edge, every 2 columns, where a hull of half-beam r fits. Only
 * on the straight part of each side (the slab's corners are rounded): a ship crosses the edge square to it.
 */
export function edgePoints(field: SeaField, inset: number, r: number): EdgePoint[] {
  return edgeSpots(inset, r).filter((p) => edgeClear(field, p, r));
}
const edgeClear = (field: SeaField, p: EdgePoint, r: number): boolean => field.at(p.x, p.z) >= r + 0.3;
/** `edgePoints` before the water is asked. */
function edgeSpots(inset: number, r: number): EdgePoint[] {
  const out: EdgePoint[] = [];
  const keep = Math.ceil(TERRAIN.slabRadius + r + 1);
  // The map's edge, or a district's (src/resolve/districts.ts): the scan box's.
  for (let v = keep; v <= SCAN_X1 - SCAN_X0 - keep; v += 2) {
    out.push({ x: SCAN_X0 + v, z: SCAN_Z0 + inset, yaw: 0, side: 0 });
    out.push({ x: SCAN_X1 - inset, z: SCAN_Z0 + v, yaw: -Math.PI / 2, side: 1 });
    out.push({ x: SCAN_X0 + v, z: SCAN_Z1 - inset, yaw: Math.PI, side: 2 });
    out.push({ x: SCAN_X0 + inset, z: SCAN_Z0 + v, yaw: Math.PI / 2, side: 3 });
  }
  return out;
}

/**
 * (Platform 33) The nearest of the `edgePoints` a disc of radius r can come to from `from`, and the way there (null: none),
 * in steps: the sea is searched only as far as that edge, and only the edge met is asked. (A barge on the Empire's chart
 * searched a million columns for an edge fifty from it.) The very same end and way as by the whole graph.
 */
export function* wayToEdge(field: SeaField, from: Pt, inset: number, r: number): Generator<void, { end: EdgePoint; route: Pt[] } | null> {
  const spots = edgeSpots(inset, r), at = new Map<number, EdgePoint[]>();
  const col = (p: { x: number; z: number }): number => columnIndex(Math.floor(p.x), Math.floor(p.z));
  for (const p of spots) {
    const k = col(p), had = at.get(k);
    if (had) had.push(p);
    else at.set(k, [p]);
  }
  const g = yield* searchSteps(field, Math.floor(from[0]), Math.floor(from[1]), r, SEARCH_PART, (x, z) => at.get(columnIndex(x, z))?.some((p) => edgeClear(field, p, r)) ?? false);
  let end: EdgePoint | null = null, least = Infinity;
  for (const p of spots) {
    const c = costAt(g, Math.floor(p.x), Math.floor(p.z));
    if (c < least && edgeClear(field, p, r)) [end, least] = [p, c];
  }
  const route = end && routeTo(g, from, [end.x, end.z]);
  return end && route ? { end, route } : null;
}

// ───────────────────────────────────────────────── a ship's visit ──

/** Where a ship lies at a berth, and the line it comes in on. */
export interface Mooring {
  /** The ship's origin moored, and its heading. */
  x: number;
  z: number;
  yaw: number;
  /** Where the mooring lines take over: the same, out from the quay by the warp gap. */
  wx: number;
  wz: number;
  /** Unit vector from the quay out to the water. */
  ox: number;
  oz: number;
}

export interface Pose {
  x: number;
  z: number;
  yaw: number;
}

/**
 * (Platform 14c) Ways planned inside a window round a harbour on a big map (src/life/ships/visit.ts), not over the
 * whole map. The scan box is the window, and its edge is open sea, not the map's wall: a way in or out is checked
 * clear along all its length, out past the window's edge too (on the map, the part beyond the edge is off it). The
 * field must count what lies a little beyond the window (made in a box `seaWindowPad` wider).
 */
let windowed = false;
export function inSeaWindow<T>(x0: number, z0: number, x1: number, z1: number, fn: () => T): T {
  const was = windowed;
  windowed = true;
  try {
    return withScanBox(x0, z0, x1, z1, fn);
  } finally {
    windowed = was;
  }
}
/** How far past a window's edge its field must reach: the part of a way beyond the edge and a hull's reach, with room. */
export const SEA_WINDOW_PAD = 32;

/** How far beyond the map's edge a ship's way starts and ends, for a hull of this length: all of it out of sight. */
export const beyond = (h: HullSize): number => h.bow - h.stern + 2.5;

/** Signed distance from the map's edge (the slab's rounded square): negative inside. The renderer's wall is the same. */
export function mapEdge(x: number, z: number): number {
  const R = TERRAIN.slabRadius;
  // The map's edge, or a district's while one is resolved (the scan box).
  const hx = (SCAN_X1 - SCAN_X0) / 2, hz = (SCAN_Z1 - SCAN_Z0) / 2;
  const qx = Math.abs(x - SCAN_X0 - hx) - (hx - R), qz = Math.abs(z - SCAN_Z0 - hz) - (hz - R);
  return hyp(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - R;
}

export interface Voyage {
  /** From beyond the edge to where it swings in (arriving), or from where it has swung out to beyond the edge (leaving). */
  path: Path;
  /** The edge it comes in over or goes out over. */
  edge: EdgePoint;
  /**
   * The swing at the quay end: arriving, the ship ends the path heading in toward the quay by `swing`
   * radians and its stern swings in about its bow until it lies along the quay; leaving, its bow swings
   * out about its stern by `swing` before it sails. 0 when it lines up straight.
   */
  swing: number;
  /** The pose the swing starts from (arriving: the path's end) or ends at (leaving: the path's start). */
  swung: Pose;
  /**
   * Leaving with no way ahead (a closed basin): towed out from the quay by this far first, and the swing is
   * a turn about its middle instead of its stern. 0: not towed.
   */
  tow: number;
}

/** The pose of a hull turned by `angle` about a point `along` its length from the origin of pose `p`. */
export function pivot(p: Pose, along: number, angle: number, out: Pose = { x: 0, z: 0, yaw: 0 }): Pose {
  const px = p.x + Math.sin(p.yaw) * along, pz = p.z + Math.cos(p.yaw) * along;
  const yaw = p.yaw + angle;
  out.x = px - Math.sin(yaw) * along;
  out.z = pz - Math.cos(yaw) * along;
  out.yaw = yaw;
  return out;
}

/** Which way (±1) a turn of the heading takes the bow out toward the water at a mooring. */
export function outward(m: Mooring): number {
  return Math.cos(m.yaw) * m.ox - Math.sin(m.yaw) * m.oz >= 0 ? 1 : -1;
}

/** The hull fits all through a swing about a point `along` it, from `a0` to `a1` radians off pose `p`. */
function swingClear(field: SeaField, h: HullSize, p: Pose, along: number, a0: number, a1: number, margin: number): boolean {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / 0.05));
  const q: Pose = { x: 0, z: 0, yaw: 0 };
  for (let i = 0; i <= n; i++) {
    pivot(p, along, a0 + ((a1 - a0) * i) / n, q);
    if (!hullClear(field, h, q.x, q.z, q.yaw, margin)) return false;
  }
  return true;
}

/** Swings tried at the quay, straight first. */
const SWINGS = [0, 0.3, 0.55, 0.8];
/** Margin while lying close along the quay and swinging. */
const NEAR = 0.1;

/** The mooring for a hull at a berth line (quay face from (ax, az) running `len` along (dx, dz), water toward (ox, oz)), heading +1 or −1 along it. */
export function mooringAt(h: HullSize, face: { ax: number; az: number; dx: number; dz: number; len: number; ox: number; oz: number }, dir: 1 | -1, alongside: number, warpGap: number): Mooring {
  const off = alongside + h.halfBeam;
  // The hull's middle at the middle of the berth.
  const mid = (h.stern + h.bow) / 2;
  const hx = face.dx * dir, hz = face.dz * dir;
  const cx = face.ax + face.dx * face.len * 0.5 + face.ox * off;
  const cz = face.az + face.dz * face.len * 0.5 + face.oz * off;
  const x = cx - hx * mid, z = cz - hz * mid;
  return { x, z, yaw: Math.atan2(hx, hz), wx: x + face.ox * warpGap, wz: z + face.oz * warpGap, ox: face.ox, oz: face.oz };
}

/** Rounds a route's corners where the rounding stays clear for a disc of radius r; else leaves it. */
function* smoothSteps(field: SeaField, pts: Pt[], r: number): Generator<void, Pt[]> {
  for (const rounds of [3, 2, 1]) {
    if (windowed) yield;
    const c = chaikin(pts, rounds);
    let ok = true;
    for (let i = 0; i + 1 < c.length && ok; i++) ok = runClear(field, c[i]!, c[i + 1]!, r * 0.9);
    if (ok) return c;
  }
  return pts;
}

/**
 * The way in to a mooring: from an edge of the map, round to a point astern of where it swings in, lined
 * up, ending at the swing (or straight at the warp point). Null if a hull cannot get there. `pick` (0–1)
 * chooses among the nearest edges for variety; `avoid` is an edge side not to come in over if there is
 * another (−1 none); `start` replaces the edge (a ship already at sea).
 */
export function planArrival(field: SeaField, h: HullSize, m: Mooring, inset: number, margin: number, pick = 0, avoid = -1, start?: Pose): Voyage | null {
  return runToEnd(arrivalSteps(field, h, m, inset, margin, pick, avoid, start));
}

/**
 * (Platform 23) planArrival in steps, as departureSteps is planDeparture's: the very same plan, pausing inside each
 * sea search (graphSteps) and after each way tried. Run to its end with `runToEnd`; the field must not change between
 * steps.
 */
export function* arrivalSteps(field: SeaField, h: HullSize, m: Mooring, inset: number, margin: number, pick = 0, avoid = -1, start?: Pose): Generator<void, Voyage | null> {
  const len = h.bow - h.stern;
  const r = h.halfBeam + margin;
  const warp: Pose = { x: m.wx, z: m.wz, yaw: m.yaw };
  const sense = outward(m);
  for (const swing of SWINGS) {
    // Heading in toward the quay by `swing`, its bow where the bow lies at the warp point.
    const end = pivot(warp, h.bow, -sense * swing);
    if (!swingClear(field, h, warp, h.bow, -sense * swing, 0, NEAR)) continue;
    const hx = Math.sin(end.yaw), hz = Math.cos(end.yaw);
    // Lined up well astern where there is room; closer in (a basin, a short reach) where there is not.
    for (const [back, out] of [[1.9, 0.9], [1.9, 1.6], [1.9, 0.4], [1.9, 2.4], [1.3, 0.9], [1.3, 1.8], [1.0, 1.2], [1.0, 2.2]] as const) {
      const lineup: Pt = [end.x - hx * len * back * 0.47, end.z - hz * len * back * 0.47];
      const stage: Pt = [end.x - hx * len * back + m.ox * out, end.z - hz * len * back + m.oz * out];
      if (field.at(stage[0], stage[1]) < r) continue;
      const g = yield* graphSteps(field, stage, r);
      const tail: Pt[] = [stage, lineup, [end.x, end.z]];
      let starts: EdgePoint[];
      if (start) starts = [{ x: start.x, z: start.z, yaw: start.yaw, side: -1 }];
      else {
        starts = edgePoints(field, inset, r).filter((e) => costAt(g, Math.floor(e.x), Math.floor(e.z)) < Infinity);
        starts.sort((a, b) => costAt(g, Math.floor(a.x), Math.floor(a.z)) - costAt(g, Math.floor(b.x), Math.floor(b.z)) || a.side - b.side || a.x + a.z - b.x - b.z);
        if (avoid >= 0 && starts.some((e) => e.side !== avoid)) starts = starts.filter((e) => e.side !== avoid);
        // One of the nearest few, seeded, so ships do not always come the same way.
        const few = starts.slice(0, Math.min(starts.length, 4));
        const first = few[Math.min(few.length - 1, Math.floor(pick * few.length))];
        starts = first ? [first, ...starts.filter((e) => e !== first)] : starts;
      }
      for (const e of starts.slice(0, 5)) {
        // From beyond the edge, square in through it (or on ahead from where it is), then the route.
        const out = start ? 0 : beyond(h);
        const outside: Pt = [e.x - Math.sin(e.yaw) * out, e.z - Math.cos(e.yaw) * out];
        const from: Pt = [e.x, e.z];
        const ahead: Pt = [e.x + Math.sin(e.yaw) * 2.5, e.z + Math.cos(e.yaw) * 2.5];
        const back = yield* routeSteps(g, stage, ahead);
        if (!back) continue;
        const route = [...(start ? [] : [outside]), from, ...back.slice().reverse().slice(0, -1), ...tail];
        const path = pathOf(yield* smoothSteps(field, dedupe(route), r));
        if (windowed) yield;
        const near = Math.max(0, path.length - len * 1.6);
        if (pathClear(field, h, path, margin, start || windowed ? 0 : out, near) && pathClear(field, h, path, NEAR, near, path.length)) {
          return { path, edge: e, swing: -sense * swing, swung: end, tow: 0 };
        }
        yield;
      }
    }
  }
  return null;
}

/**
 * The way out from the warp point: the bow swings out about the stern (if it must), on ahead, then round
 * to an edge (not `avoid` if it can). `from` replaces the warp point (a ship already under way: no swing).
 */
export function planDeparture(field: SeaField, h: HullSize, m: Mooring, inset: number, margin: number, pick = 0, avoid = -1, from?: Pose): Voyage | null {
  return runToEnd(departureSteps(field, h, m, inset, margin, pick, avoid, from));
}

/** Runs a plan made in steps to its end: its answer. */
export function runToEnd<T>(steps: Generator<void, T>): T {
  for (;;) {
    const s = steps.next();
    if (s.done) return s.value;
  }
}

/**
 * planDeparture in steps (Platform 09b): the very same plan, the very same answer, pausing after each sea search
 * and each way tried, so a ship waiting alongside can work her way out a little each frame (src/life/ships/visit.ts)
 * and not in one frame of 30 ms or more on a big map. Run to its end with `runToEnd`. The field must not change
 * between steps (the caller starts again on a new one).
 */
export function* departureSteps(field: SeaField, h: HullSize, m: Mooring, inset: number, margin: number, pick = 0, avoid = -1, from?: Pose): Generator<void, Voyage | null> {
  const len = h.bow - h.stern;
  const r = h.halfBeam + margin;
  const warp: Pose = { x: m.wx, z: m.wz, yaw: m.yaw };
  const sense = outward(m);
  for (const swing of from ? [0] : SWINGS) {
    const s0 = from ?? pivot(warp, h.stern, sense * swing);
    if (!from && !swingClear(field, h, warp, h.stern, 0, sense * swing, NEAR)) continue;
    const hx = Math.sin(s0.yaw), hz = Math.cos(s0.yaw);
    for (const run of [0.9, 0.5, 1.4]) {
      for (const out of from ? [0] : [0.9, 1.8, 0.3]) {
        const ahead: Pt = [s0.x + hx * len * run + m.ox * out * 0.4, s0.z + hz * len * run + m.oz * out * 0.4];
        const clear: Pt = [s0.x + hx * len * (run + 1) + m.ox * out, s0.z + hz * len * (run + 1) + m.oz * out];
        if (field.at(clear[0], clear[1]) < r) continue;
        const g = yield* graphSteps(field, clear, r);
        yield;
        let ends = edgePoints(field, inset, r).filter((e) => costAt(g, Math.floor(e.x), Math.floor(e.z)) < Infinity);
        ends.sort((a, b) => costAt(g, Math.floor(a.x), Math.floor(a.z)) - costAt(g, Math.floor(b.x), Math.floor(b.z)) || a.side - b.side || a.x + a.z - b.x - b.z);
        if (avoid >= 0 && ends.some((e) => e.side !== avoid)) ends = ends.filter((e) => e.side !== avoid);
        const few = ends.slice(0, Math.min(ends.length, 4));
        const first = few[Math.min(few.length - 1, Math.floor(pick * few.length))];
        ends = first ? [first, ...ends.filter((e) => e !== first)] : ends;
        for (const e of ends.slice(0, 5)) {
          const outward: Pt = [e.x + Math.sin(e.yaw) * 2.5, e.z + Math.cos(e.yaw) * 2.5];
          const way = yield* routeSteps(g, clear, outward);
          if (!way) continue;
          // Out through the edge, square to it, and on until all of it is beyond.
          const out = beyond(h);
          const outside: Pt = [e.x - Math.sin(e.yaw) * out, e.z - Math.cos(e.yaw) * out];
          const route = [[s0.x, s0.z] as Pt, ahead, ...way.slice(0, -1), [e.x, e.z] as Pt, outside];
          const path = pathOf(yield* smoothSteps(field, dedupe(route), r));
          if (windowed) yield;
          const near = Math.min(path.length, len * 1.4);
          if (pathClear(field, h, path, NEAR, 0, near) && pathClear(field, h, path, margin, near, Math.max(near, windowed ? path.length : path.length - out))) {
            return { path, edge: { ...e, yaw: e.yaw + Math.PI }, swing: from ? 0 : sense * swing, swung: s0, tow: 0 };
          }
          yield;
        }
      }
    }
  }
  if (from) return null;
  // No way out ahead: towed out from the quay and turned round about its middle, then away.
  const mid = (h.stern + h.bow) / 2;
  for (const tow of [2.2, 3.2, 4.2]) {
    const towed: Pose = { x: m.wx + m.ox * tow, z: m.wz + m.oz * tow, yaw: m.yaw };
    let ok = true;
    for (let d = 0; d <= tow && ok; d += 0.25) ok = hullClear(field, h, m.wx + m.ox * d, m.wz + m.oz * d, m.yaw, NEAR);
    if (!ok) continue;
    for (const turn of [sense * Math.PI, -sense * Math.PI]) {
      if (!swingClear(field, h, towed, mid, 0, turn, NEAR)) continue;
      const turned = pivot(towed, mid, turn);
      const v = yield* departureSteps(field, h, m, inset, margin, pick, avoid, turned);
      if (v) return { ...v, swing: turn, swung: turned, tow };
    }
  }
  return null;
}

function dedupe(pts: Pt[]): Pt[] {
  return pts.filter((p, i) => i === 0 || hyp(p[0] - pts[i - 1]![0], p[1] - pts[i - 1]![1]) > 0.05);
}
