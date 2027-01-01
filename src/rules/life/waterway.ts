// Ways across the water (Polish): a boat's route between two points that
// keeps to open water, for the fishing boat's legs between its berth and the
// sea lane (L18) and the rower's crossings between two piers (L20). Not a
// fact file: it reads the terrain and what stands at sea level, nothing else.
//
// HOW. Open water is a column of terrain height 0 with no block at sea level
// (freeWater, as for moorings). A shortest path over those columns, eight
// ways round (a diagonal step only where both columns beside it are water
// too, so it never squeezes between two corners of land), from the column
// of the start to the column of the end. Then the corners are cut: from each
// point the route goes straight to the farthest later point it can see,
// where "see" means a boat of half-width `clear` swept along the straight
// line touches only open water.

import { columnIndex, SIZE_X, SIZE_Z, SCAN_X0, SCAN_Z0, SCAN_X1, SCAN_Z1 } from '@/core/grid';
import { markColumns } from '@/resolve/layers';
import { OwnLand } from '@/resolve/own-land';
import { movedColumns } from '@/terrain/moved';
import type { DockBase } from '../roles/dock-shape';

export type Pt = readonly [number, number];

/**
 * Open-water columns, one byte each (1 = water), for a town. Something built one storey up over the water
 * (a bridge deck, the lowest arch of a viaduct) leaves no room for a boat under it: not water. (An arch at
 * sea level is a block at y = 0, so it is not water either: its opening is a hand's breadth high.)
 */
export function waterMask(f: DockBase): Uint8Array {
  // One mask per town plan (its facts): every boat of a big world asks for it when the town changes.
  const kept = masks.get(f);
  if (kept && kept.m.length === SIZE_X * SIZE_Z && kept.kinds === f.kinds.size && kept.terrain === f.terrain) return kept.m;
  const shutHere = shut.get(f.terrain);
  // (Perf, Lights: the sea of the terrain in the scan box, kept per terrain, less every column with something
  // at sea level or one storey up: the same bytes as asking freeWater of every column, without a look-up in the
  // kinds for each of a 256 world's 65,536.)
  const sea = seaOf(f.terrain), m = f.terrain instanceof OwnLand ? sea : sea.slice();
  markColumns(f.kinds, m, 0, 1);
  if (shutHere) for (const c of shutHere) m[c] = 0;
  masks.set(f, { m, kinds: f.kinds.size, terrain: f.terrain });
  if (f.terrain instanceof OwnLand) {
    open.push(f);
    if (open.length > OPEN_MOST) masks.delete(open.shift()!);
  }
  return m;
}
/** (Platform 42) Districts whose mask stays laid out, as their land (@/resolve/own-land): each is the whole chart's megabyte, and a city's twenty were asked for once. */
const OPEN_MOST = 4;
const open: DockBase[] = [];
/**
 * (Home 18) Columns of this terrain closed to boats by something that is not a block: an Empire's great works on the
 * water. Later masks of the terrain have them closed, and the mask of `f` is closed in place, so boats already out go round.
 * The Free game closes none.
 */
export function shutWater(f: DockBase, columns: Iterable<number>): void {
  let set = shut.get(f.terrain);
  if (!set) shut.set(f.terrain, (set = new Set()));
  const m = masks.get(f)?.m;
  for (const c of columns) {
    set.add(c);
    if (m) m[c] = 0;
  }
}
const shut = new WeakMap<DockBase['terrain'], Set<number>>();
/** Columns of terrain height 0 in the scan box (1), by terrain and box. */
const seas = new WeakMap<DockBase['terrain'], { box: string; m: Uint8Array }>();
function seaOf(t: DockBase['terrain']): Uint8Array {
  const box = `${SIZE_X},${SCAN_X0},${SCAN_Z0},${SCAN_X1},${SCAN_Z1}`;
  const kept = seas.get(t);
  if (kept && kept.box === box) return kept.m;
  // (A dab of Dig or Raise: the last land's, with the few columns it moved put right.)
  const before = lastSea?.deref(), had = before && !(t instanceof OwnLand) ? seas.get(before) : undefined, moved = had?.box === box ? movedColumns(before!, t) : null;
  if (moved) {
    const m = had!.m.slice();
    for (const i of moved) {
      const x = i % SIZE_X, z = (i / SIZE_X) | 0;
      if (x >= SCAN_X0 && x < SCAN_X1 && z >= SCAN_Z0 && z < SCAN_Z1) m[i] = t.height[i] === 0 ? 1 : 0;
    }
    seas.set(t, { box, m });
    lastSea = new WeakRef(t);
    return m;
  }
  const m = new Uint8Array(SIZE_X * SIZE_Z);
  // (Platform 41) A district's: all sea but its own columns, and not kept (a megabyte for each of a big chart's towns, asked for once a mask).
  if (t instanceof OwnLand) {
    for (let z = SCAN_Z0; z < SCAN_Z1; z++) m.fill(1, columnIndex(SCAN_X0, z), columnIndex(SCAN_X0, z) + Math.max(0, SCAN_X1 - SCAN_X0));
    for (let k = 0; k < t.own.length; k++) if (t.heights[k] !== 0) m[t.own[k]!] = 0;
    return m;
  }
  for (let z = SCAN_Z0; z < SCAN_Z1; z++) for (let x = SCAN_X0; x < SCAN_X1; x++) if (t.height[columnIndex(x, z)] === 0) m[columnIndex(x, z)] = 1;
  seas.set(t, { box, m });
  lastSea = new WeakRef(t);
  return m;
}
let lastSea: WeakRef<DockBase['terrain']> | null = null;
/** The masks made, by the facts they were made from (read only, but for shutWater above). */
const masks = new WeakMap<DockBase, { m: Uint8Array; kinds: number; terrain: DockBase['terrain'] }>();

const wet = (m: Uint8Array, x: number, z: number): boolean => x >= 0 && z >= 0 && x < SIZE_X && z < SIZE_Z && m[columnIndex(x, z)] === 1;

/** A straight run from a to b, `clear` either side, crosses open water only. */
export function clearRun(m: Uint8Array, a: Pt, b: Pt, clear = 0.2): boolean {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  const steps = Math.max(1, Math.ceil(len / 0.12));
  const nx = len > 0 ? -dz / len : 0, nz = len > 0 ? dx / len : 0;
  // (Platform 33) A long run is looked at every 16th step first, which finds nearly every one that is shut: across
  // a wide sea most of the points a route tries to see are behind an island.
  for (let every = steps > 32 ? 16 : 1; ; every = 1) {
    for (let i = 0; i <= steps; i += every) {
      const t = i / steps;
      const px = a[0] + dx * t, pz = a[1] + dz * t;
      if (!wet(m, Math.floor(px + nx * -clear), Math.floor(pz + nz * -clear)) || !wet(m, Math.floor(px + nx * 0), Math.floor(pz + nz * 0)) || !wet(m, Math.floor(px + nx * clear), Math.floor(pz + nz * clear))) return false;
    }
    if (every === 1) return true;
  }
}

/**
 * (Platform 33) What a search writes on, kept from one to the next: a big world's million columns are neither made
 * nor cleared for each boat. `mark` says which search a column's `dist` is of: 2 × its number, one more once its
 * neighbours have been looked at.
 */
let dist = new Float64Array(0), mark = new Uint32Array(0), search = 0;
/** The columns to look at next, the shortest way through them first (a binary heap: `far` its key, `col` the column). */
let far = new Float64Array(256), col = new Int32Array(256), waiting = 0;

function push(f: number, i: number): void {
  if (waiting === far.length) {
    const [a, b] = [new Float64Array(waiting * 2), new Int32Array(waiting * 2)];
    a.set(far);
    b.set(col);
    [far, col] = [a, b];
  }
  let k = waiting++;
  while (k > 0) {
    const p = (k - 1) >> 1;
    if (far[p]! <= f) break;
    far[k] = far[p]!;
    col[k] = col[p]!;
    k = p;
  }
  far[k] = f;
  col[k] = i;
}

/** Takes the first of the heap off it (read it before). */
function drop(): void {
  const n = --waiting;
  if (n === 0) return;
  const f = far[n]!, i = col[n]!;
  let k = 0;
  for (;;) {
    let c = 2 * k + 1;
    if (c >= n) break;
    if (c + 1 < n && far[c + 1]! < far[c]!) c++;
    if (far[c]! >= f) break;
    far[k] = far[c]!;
    col[k] = col[c]!;
    k = c;
  }
  far[k] = f;
  col[k] = i;
}

/** Looked at so many columns, a search asks once whether its goal lies in water shut off from the rest. */
const ASK = 20000;
/** Whether the water round `from` is a pool of fewer than ASK columns that does not hold `to`. */
function shutOff(m: Uint8Array, from: number, to: number): boolean {
  const seen = new Set([from]), next = [from];
  for (let k = 0; k < next.length; k++) {
    const i = next[k]!, x = i % SIZE_X, z = (i - x) / SIZE_X;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      if (!wet(m, x + dx, z + dz)) continue;
      const j = columnIndex(x + dx, z + dz);
      if (j === to) return false;
      if (seen.has(j)) continue;
      if (seen.size >= ASK) return false;
      seen.add(j);
      next.push(j);
    }
  }
  return true;
}

/**
 * A route from `from` to `to` through open water: the points to steer for,
 * `from` first and `to` last. Null if either end is not on open water or no
 * way joins them.
 *
 * The shortest way over columns (steps 1 and √2); of ways as short, the one Dijkstra's search finds that takes the
 * nearest column first and, of two as near, the one with the smaller index: the same route every time. (Platform 33)
 * The search looks toward its goal (A*, by the way there with nothing between), so it leaves alone what lies
 * behind it and beside: every column that any shortest way passes is still looked at, and the way is read back from
 * the goal by the same rule. It was the whole sea each time, a second's work on a big world.
 */
export function waterRoute(m: Uint8Array, from: Pt, to: Pt, clear = 0.2): Pt[] | null {
  const sx = Math.floor(from[0]), sz = Math.floor(from[1]);
  const tx = Math.floor(to[0]), tz = Math.floor(to[1]);
  if (!wet(m, sx, sz) || !wet(m, tx, tz)) return null;
  if (clearRun(m, from, to, clear)) return [from, to];
  const n = SIZE_X * SIZE_Z;
  if (dist.length < n || search > 0x7ffffff0) {
    dist = new Float64Array(n);
    mark = new Uint32Array(n);
    search = 0;
  }
  const open = ++search * 2, looked = open + 1;
  const start = columnIndex(sx, sz), goal = columnIndex(tx, tz);
  const left = (x: number, z: number): number => {
    const dx = Math.abs(x - tx), dz = Math.abs(z - tz);
    return dx > dz ? dx + (Math.SQRT2 - 1) * dz : dz + (Math.SQRT2 - 1) * dx;
  };
  waiting = 0;
  dist[start] = 0;
  mark[start] = open;
  push(left(sx, sz), start);
  let most = start === goal ? 0 : Infinity, count = 0;
  while (waiting > 0) {
    const f = far[0]!, i = col[0]!;
    if (f > most) break;
    drop();
    if (mark[i] === looked) continue;
    mark[i] = looked;
    if (++count === ASK && most === Infinity && shutOff(m, goal, start)) return null;
    const d = dist[i]!, x = i % SIZE_X, z = (i - x) / SIZE_X;
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dz === 0) continue;
        const ax = x + dx, az = z + dz;
        if (!wet(m, ax, az)) continue;
        if (dx !== 0 && dz !== 0 && (!wet(m, ax, z) || !wet(m, x, az))) continue;
        const j = columnIndex(ax, az);
        const nd = d + (dx !== 0 && dz !== 0 ? Math.SQRT2 : 1);
        if (mark[j]! >= open && nd >= dist[j]!) continue;
        dist[j] = nd;
        mark[j] = open;
        // (Every way as short as the shortest is looked along, by a hair more than the sums can be off.)
        if (j === goal) most = nd + 1e-6;
        push(nd + left(ax, az), j);
      }
    }
  }
  if (goal !== start && mark[goal]! < open) return null;
  const cols: Pt[] = [];
  for (let j = goal; ; ) {
    const x = j % SIZE_X, z = (j - x) / SIZE_X;
    cols.push([x + 0.5, z + 0.5]);
    if (j === start) break;
    let was = -1;
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dz === 0) continue;
        const ax = x + dx, az = z + dz;
        if (!wet(m, ax, az)) continue;
        if (dx !== 0 && dz !== 0 && (!wet(m, ax, z) || !wet(m, x, az))) continue;
        const i = columnIndex(ax, az);
        if (mark[i]! < open || dist[i]! + (dx !== 0 && dz !== 0 ? Math.SQRT2 : 1) !== dist[j]!) continue;
        if (was < 0 || dist[i]! < dist[was]! || (dist[i] === dist[was] && i < was)) was = i;
      }
    }
    j = was;
  }
  cols.reverse();
  const pts: Pt[] = [from, ...cols.slice(1, -1), to];
  // Cut the corners: steer for the farthest point that can be reached in a straight run.
  const out: Pt[] = [from];
  for (let i = 0; i < pts.length - 1; ) {
    let j = pts.length - 1;
    while (j > i + 1 && !clearRun(m, pts[i]!, pts[j]!, clear)) j--;
    out.push(pts[j]!);
    i = j;
  }
  return out;
}

/** The length of a route. */
export function routeLength(route: readonly Pt[]): number {
  let n = 0;
  for (let i = 1; i < route.length; i++) n += Math.hypot(route[i]![0] - route[i - 1]![0], route[i]![1] - route[i - 1]![1]);
  return n;
}

/** Where a boat is `s` along a route, and which way it heads (unit vector). */
export function alongRoute(route: readonly Pt[], s: number): { x: number; z: number; dx: number; dz: number } {
  let left = Math.max(0, s);
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1]!, b = route[i]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (left <= len || i === route.length - 1) {
      const t = len > 0 ? Math.min(1, left / len) : 1;
      return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dx: len > 0 ? (b[0] - a[0]) / len : 0, dz: len > 0 ? (b[1] - a[1]) / len : 1 };
    }
    left -= len;
  }
  const p = route[route.length - 1] ?? [0, 0];
  return { x: p[0], z: p[1], dx: 0, dz: 1 };
}
