// (Sea 18) A craft that sails by herself keeps off every other hull, pure. Owner: Voyage.
//
// Her ships on their routes or making for a mooring, and the trader's cog, each sail a way of their own (a `Lane`:
// where she lies `s` columns along it) by their own model (ships/ply.ts, towns/trader.ts), which says how far along
// she would be now. The Keeper says how far she may go and where she lies:
//
//   looking ahead  her own rectangle, widened by KEEP.room, is carried along her way past her bow; a hull it would
//                  lie in (hers at a helm or lying still, another ship, the trader, a foe, a prize) is in her way
//   round it       she eases off her way to the side (starboard first, then the nearer, at most KEEP.most columns),
//                  where the water ahead is clear of every hull and her rectangle lies no deeper in a solid column
//                  (land, a pier, a span: Sea 19) than now; back
//                  onto her way once it is clear. At each end (a berth) she comes back onto it and the water she
//                  leaves narrows to HULL_GAP: berths are kept, and ships berthed side by side are no hindrance
//   waiting        when no side is clear she goes on only as far as the water is free, lies there clear of the
//                  other, and goes on when it moves; nothing holds her for good but a hull that never moves
//   never through  no step is taken that lays her rectangle (widened by HULL_GAP) deeper in any hull than it lies
//                  now: a hull that moved into her (a foe) she only leaves
//
//   laid round     (Sea 19b) `layRound`: a way something was built across since it was laid (a pier, a quay, a span),
//                  or whose berth lies in the quay or the shore, is laid again: its berths moved to where her whole
//                  hull lies clear, each stretch her hull does not fit along taken round what is solid by open water
//                  (a hull's width of it), the rest kept. She never waits for ever at a pier
//
// Headings are the helm's degrees (0 toward −z); `s` is columns along her lane.

import { HULL_GAP, overlapOf, turnFrom, type HullBox, type Solid } from './sailing';
import { depthIn, nearestClear, SOLID_TOL } from './solid';
import { EMPIRE_SIZE } from '@/world/big/empire-world';

/** A way as drawn: where along it (its yaw, radians, bow +Z), and its length. */
export interface DrawnWay {
  readonly length: number;
  at(s: number): { x: number; z: number; yaw: number };
}

/** Looked along a way in steps of this when laying it round (columns). */
const LAY_STEP = 0.5;
/** The near search takes a way round something at most this far past the box its two ends make (columns); where
 *  that finds nothing, the whole sea is searched (Sea 19c). */
const LAY_PAD = 18;
/** Water kept round her hull on a way laid anew (columns, each side). */
const LAY_ROOM = 0.1;
/** A stretch is taken round from this far before it to this far after it, where clear (columns). */
const LAY_BACK = 3;
/** The search's grid (columns a cell). */
const G = 0.5;
/** A way laid anew never turns sharper than this at a point her hull fits straight past (degrees). */
const HAIRPIN = 100;

/**
 * (Sea 19c) The whole sea's grid for a hull's beam: 1 where a cell has her beam's width of water round it, 2 where
 * not, 0 not looked at yet. Filled in as searches come to its cells, kept while the solid is the same (a new solid
 * when anything is built), so a second way laid on the same water looks at nothing twice.
 */
const grids = new WeakMap<Solid, Map<number, Int8Array>>();
function gridOf(solid: Solid, cells: number, B: number): Int8Array {
  let byB = grids.get(solid);
  if (!byB) grids.set(solid, (byB = new Map()));
  const k = Math.round(B * 1000) * 100_000 + cells;
  let g = byB.get(k);
  if (!g) byB.set(k, (g = new Int8Array(cells * cells)));
  return g;
}

/** A way laid again round what is solid. */
export interface LaidWay {
  /** Its points (exact, not to be smoothed again). */
  points: { x: number; z: number }[];
  /** (Sea 19c) Somewhere along it there is no way round by open water anywhere on the sea: something is built across
   *  it from shore to shore. The stretch is kept as it was; the craft that sails it stays at her berth. */
  walled: boolean;
}

/**
 * (Sea 19b) The way laid again round what is solid for a hull `long` × `beam`: null when her whole hull lies clear all
 * along it (keep it as it is). Each end lying in something is moved to the nearest pose where she lies clear (her
 * berth); each stretch in between she does not fit along is taken round by half-column steps with water her beam
 * wide round each, pulled straight wherever her hull fits. The search goes on from the first clear point of the way it
 * meets (Sea 19c: a way that comes back along itself is never laid as a hairpin); it looks within LAY_PAD columns
 * first, then over the whole sea (`size` columns a side). A stretch with no way round anywhere is kept as it was and
 * the way is `walled`.
 */
export function layRound(way: DrawnWay, solid: Solid, long: number, beam: number, size = EMPIRE_SIZE): LaidWay | null {
  const n = Math.max(1, Math.ceil(way.length / LAY_STEP));
  const pts: { x: number; z: number; heading: number; bad: boolean }[] = [];
  for (let i = 0; i <= n; i++) {
    const p = way.at((way.length * i) / n);
    const heading = (((p.yaw * 180) / Math.PI) % 360 + 360) % 360;
    pts.push({ x: p.x, z: p.z, heading, bad: depthIn(solid, { x: p.x, z: p.z, heading, long, beam }) > SOLID_TOL });
  }
  if (!pts.some((p) => p.bad)) return null;
  // (What is laid anew keeps her LAY_ROOM off everything, so the water between two looks is clear too.)
  const [L, B] = [long + LAY_ROOM * 2, beam + LAY_ROOM * 2];
  const fits = (a: { x: number; z: number }, b: { x: number; z: number }): boolean => {
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    const heading = ((Math.atan2(b.x - a.x, b.z - a.z) * 180) / Math.PI + 360) % 360;
    const k = Math.max(1, Math.ceil(d / 0.4));
    for (let i = 0; i <= k; i++) if (depthIn(solid, { x: a.x + ((b.x - a.x) * i) / k, z: a.z + ((b.z - a.z) * i) / k, heading, long: L, beam: B }) > SOLID_TOL) return false;
    return true;
  };
  // The search's grid: half a column, each cell open where her beam's width (and a little) lies clear any way round.
  const W = Math.ceil(size / G);
  const grid = gridOf(solid, W, B);
  const open = (x: number, z: number): boolean => depthIn(solid, { x, z, heading: 0, long: B, beam: B }) <= SOLID_TOL && depthIn(solid, { x, z, heading: 45, long: B, beam: B }) <= SOLID_TOL;
  const cellOf = (x: number, z: number): number => {
    const cx = Math.floor(x / G), cz = Math.floor(z / G);
    return cx < 0 || cz < 0 || cx >= W || cz >= W ? -1 : cx + cz * W;
  };
  const mid = (i: number): { x: number; z: number } => ({ x: ((i % W) + 0.5) * G, z: (Math.floor(i / W) + 0.5) * G });
  const wet = (i: number): boolean => {
    if (!grid[i]) {
      const m = mid(i);
      grid[i] = open(m.x, m.z) ? 1 : 2;
    }
    return grid[i] === 1;
  };
  /**
   * By open water from `a` to the first of `goals` the search meets, pulled straight: its points (ending on that goal)
   * and which goal it is; null: no way within `pad` columns of the box `a` and the first goal make (Infinity: the
   * whole sea, searched toward the first goal).
   */
  const round = (a: { x: number; z: number }, goals: readonly { x: number; z: number }[], pad: number): { by: { x: number; z: number }[]; k: number } | null => {
    const b = goals[0]!;
    if (fits(a, b)) return { by: [b], k: 0 };
    const start = cellOf(a.x, a.z);
    if (start < 0) return null;
    const whole = pad === Infinity;
    const cx0 = whole ? 0 : Math.max(0, Math.floor((Math.min(a.x, b.x) - pad) / G)), cx1 = whole ? W - 1 : Math.min(W - 1, Math.floor((Math.max(a.x, b.x) + pad) / G));
    const cz0 = whole ? 0 : Math.max(0, Math.floor((Math.min(a.z, b.z) - pad) / G)), cz1 = whole ? W - 1 : Math.min(W - 1, Math.floor((Math.max(a.z, b.z) + pad) / G));
    const goalAt = new Map<number, number>();
    goals.forEach((g, k) => {
      const c = cellOf(g.x, g.z);
      if (c >= 0 && !goalAt.has(c)) goalAt.set(c, k);
    });
    // Cheapest first (a step across a cell 1, corner to corner √2), toward the first goal over the whole sea.
    const cost = new Map<number, number>([[start, 0]]);
    const from = new Map<number, number>([[start, start]]);
    const bx = Math.floor(b.x / G), bz = Math.floor(b.z / G);
    const toward = (i: number): number => (whole ? Math.hypot((i % W) - bx, Math.floor(i / W) - bz) : 0);
    const heap = new Heap();
    heap.push(start, toward(start));
    let hit = -1;
    while (heap.size > 0) {
      const i = heap.pop();
      if (goalAt.has(i)) {
        hit = i;
        break;
      }
      const ci = cost.get(i)!;
      const cx = i % W, cz = Math.floor(i / W);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
        const nx = cx + dx, nz = cz + dz;
        if (nx < cx0 || nz < cz0 || nx > cx1 || nz > cz1) continue;
        const j = nx + nz * W;
        const c = ci + (dx && dz ? Math.SQRT2 : 1);
        if ((cost.get(j) ?? Infinity) <= c) continue;
        // (By either end, where she lies clear already, the water is taken whatever lies round it: the rest has a
        // hull's width of water.)
        if (!goalAt.has(j) && !wet(j)) {
          const m = mid(j);
          if (Math.hypot(m.x - a.x, m.z - a.z) > 1.5 && Math.hypot(m.x - b.x, m.z - b.z) > 1.5) continue;
        }
        cost.set(j, c);
        from.set(j, i);
        heap.push(j, c + toward(j));
      }
    }
    if (hit < 0) return null;
    const k = goalAt.get(hit)!;
    const cells: { x: number; z: number }[] = [];
    for (let i = from.get(hit)!; i !== start; i = from.get(i)!) cells.unshift(mid(i));
    const all = [a, ...cells, goals[k]!];
    // Pulled straight: from each point on to the furthest she fits to (looked at past a few that do not fit).
    const out: { x: number; z: number }[] = [];
    for (let i = 0; i < all.length - 1; ) {
      let j = i + 1;
      for (let t = i + 2, miss = 0; t < all.length && miss < 12; t++) {
        if (fits(all[i]!, all[t]!)) [j, miss] = [t, 0];
        else miss++;
      }
      out.push(all[j]!);
      i = j;
    }
    return { by: out, k };
  };
  const berth = (p: { x: number; z: number; heading: number }): { x: number; z: number; heading: number } => nearestClear(solid, { ...p, long: L, beam: B }, 8) ?? nearestClear(solid, { ...p, long, beam }, 8) ?? p;
  /** A berth moved clear, and a point off it along its own heading toward `near` (so the way's last piece lies as
   *  she lies there, never turned into the quay), or none where nothing fits. */
  const approach = (b: { x: number; z: number; heading: number }, near: { x: number; z: number }): { x: number; z: number } | null => {
    const r = (b.heading * Math.PI) / 180, dx = Math.sin(r), dz = Math.cos(r);
    const sign = (near.x - b.x) * dx + (near.z - b.z) * dz >= 0 ? 1 : -1;
    for (const k of [2, 1.5, 1, 0.6]) {
      const a = { x: b.x + dx * k * sign, z: b.z + dz * k * sign };
      if (fits(b, a)) return a;
    }
    return null;
  };
  let walled = false;
  const out: { x: number; z: number }[] = [];
  if (pts[0]!.bad) {
    const b = berth(pts[0]!);
    out.push({ x: b.x, z: b.z });
    const a = approach(b, pts[Math.min(n, 4)]!);
    if (a) out.push(a);
  } else out.push({ x: pts[0]!.x, z: pts[0]!.z });
  let i = 1;
  while (i <= n) {
    if (!pts[i]!.bad) {
      out.push({ x: pts[i]!.x, z: pts[i]!.z });
      i++;
      continue;
    }
    // A stretch she does not fit along: from the last point laid to the first clear one after it (or her far berth,
    // by its approach).
    let j = i;
    while (j <= n && pts[j]!.bad) j++;
    // (Taken round from LAY_BACK columns before it to as far after, where clear: room to come round, not a turn
    // hard by the pier.)
    for (let k = 0; k < LAY_BACK / LAY_STEP && out.length > 1 && !(pts[0]!.bad && out.length <= 2); k++) out.pop();
    for (let k = 0; k < LAY_BACK / LAY_STEP && j < n && !pts[j + 1]!.bad; k++) j++;
    const from = out[out.length - 1]!;
    const end = j <= n ? null : berth(pts[n]!);
    const near = end ? approach(end, from) : null;
    // (Sea 19c) Any clear point of the way from there on is a goal, the nearest first.
    const at: number[] = [];
    if (j <= n) for (let k = j; k <= n; k++) if (!pts[k]!.bad) at.push(k);
    const goals = j <= n ? at.map((k) => pts[k]!) : [near ?? end!];
    const by = round(from, goals, LAY_PAD) ?? round(from, goals, Infinity);
    if (by) out.push(...by.by.map((p) => ({ x: p.x, z: p.z })));
    else {
      walled = true;
      for (let k = i; k < Math.min(j + 1, n + 1); k++) out.push({ x: pts[k]!.x, z: pts[k]!.z });
    }
    if (end && (near || !by)) out.push({ x: end.x, z: end.z });
    i = (by && j <= n ? at[by.k]! : j) + 1;
  }
  // (No two points the same: a way's piece has a length.)
  const way1 = out.filter((p, k) => k === 0 || Math.hypot(p.x - out[k - 1]!.x, p.z - out[k - 1]!.z) > 1e-6);
  // (Sea 19c) No hairpin: where the way doubles back on itself (turns more than HAIRPIN degrees at a point), the
  // fewest points from there on are left out that let her hull go straight on to the next without a hairpin. A moved
  // berth and its approach are kept (her first and last piece lie as she lies there).
  const lo = pts[0]!.bad ? 2 : 1;
  const hi = (): number => way1.length - (pts[n]!.bad ? 2 : 1);
  const bend = (a: { x: number; z: number }, p: { x: number; z: number }, b: { x: number; z: number }): number =>
    Math.abs(turnFrom(Math.atan2(p.x - a.x, p.z - a.z) * (180 / Math.PI), Math.atan2(b.x - p.x, b.z - p.z) * (180 / Math.PI)));
  for (let k = lo; k < hi(); ) {
    if (bend(way1[k - 1]!, way1[k]!, way1[k + 1]!) <= HAIRPIN) {
      k++;
      continue;
    }
    let cut = 0;
    for (let t = 1; t <= 8 && k + t <= hi(); t++) {
      const a = way1[k - 1]!, b = way1[k + t]!;
      if ((k < 2 || bend(way1[k - 2]!, a, b) <= HAIRPIN) && (k + t + 1 >= way1.length || bend(a, b, way1[k + t + 1]!) <= HAIRPIN) && fits(a, b)) {
        cut = t;
        break;
      }
    }
    if (cut) {
      way1.splice(k, cut);
      k = Math.max(lo, k - 1);
    } else k++;
  }
  return { points: way1, walled };
}

/** A queue of cells, the cheapest first (a binary heap). */
class Heap {
  private ids: number[] = [];
  private keys: number[] = [];
  get size(): number {
    return this.ids.length;
  }
  push(id: number, key: number): void {
    const [ids, keys] = [this.ids, this.keys];
    let i = ids.length;
    ids.push(id);
    keys.push(key);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (keys[p]! <= key) break;
      [ids[i], keys[i]] = [ids[p]!, keys[p]!];
      i = p;
    }
    [ids[i], keys[i]] = [id, key];
  }
  pop(): number {
    const [ids, keys] = [this.ids, this.keys];
    const top = ids[0]!;
    const id = ids.pop()!, key = keys.pop()!;
    if (ids.length > 0) {
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i, mk = key;
        if (l < ids.length && keys[l]! < mk) [m, mk] = [l, keys[l]!];
        if (r < ids.length && keys[r]! < mk) m = r;
        if (m === i) break;
        [ids[i], keys[i]] = [ids[m]!, keys[m]!];
        i = m;
      }
      [ids[i], keys[i]] = [id, key];
    }
    return top;
  }
}

/** Where she would lie `s` columns along her way (her middle), and the way she faces there (degrees). */
export interface LanePose {
  x: number;
  z: number;
  heading: number;
}
export type Lane = (s: number) => LanePose;

/**
 * A lane on a drawn way (a SeaRoute's `at`: where along it and its yaw, radians, bow +Z), from `from` columns along
 * it; `back`: she sails it stern first in the lane's sense (coming home), so she faces the other way.
 */
export function laneOf(way: { at(s: number): { x: number; z: number; yaw: number } }, from = 0, back = false): Lane {
  return (s) => {
    const p = way.at(from + s);
    return { x: p.x, z: p.z, heading: ((((p.yaw * 180) / Math.PI + (back ? 0 : 180)) % 360) + 360) % 360 };
  };
}

export const KEEP = {
  /** Water she leaves between her and another hull as she passes or waits (columns, each side). */
  room: 0.35,
  /** How far past her bow she looks along her way for a hull (columns). */
  look: 6,
  /** The furthest she goes off her way to pass one (columns), tried in steps of `step`. */
  most: 6,
  step: 0.5,
  /** Columns a second she moves across her way. */
  across: 1.2,
  /** Over this many columns at each end of her way she is brought back onto it (her berths). */
  ends: 3,
  /** Looked along her way in steps of this (columns). */
  sample: 0.4,
} as const;

export interface Kept {
  /** How far along her way she is now (columns). */
  s: number;
  x: number;
  z: number;
  heading: number;
  /** She made less way than her model asked: something is in her way. */
  held: boolean;
}

interface Pose {
  x: number;
  z: number;
  heading: number;
}

const OFFS: number[] = [];
for (let o = KEEP.step; o <= KEEP.most + 1e-9; o += KEEP.step) OFFS.push(o);

export class Keeper {
  /** Columns along her way, and how far off it to port (+) or starboard (−) of the way's own direction. */
  s: number;
  off = 0;
  x: number;
  z: number;
  heading: number;
  /** Seconds she has been held so far (0 once she makes her way again). */
  waited = 0;

  constructor(
    public long: number,
    public beam: number,
    lane: Lane,
    s: number,
    heading?: number,
  ) {
    const p = lane(s);
    this.s = s;
    this.x = p.x;
    this.z = p.z;
    this.heading = heading ?? p.heading;
  }

  /** A new way (a new leg): she is where she is, at `s` along it, on it. */
  onto(s: number): void {
    this.s = s;
    this.off = 0;
  }

  private box(p: Pose, pad: number): HullBox {
    return { x: p.x, z: p.z, heading: p.heading, long: this.long + 2 * pad, beam: this.beam + 2 * pad };
  }

  /**
   * One step: her model would have her `want` columns along her way (`length` long). `hulls`: every other craft
   * afloat (never her own). `solid`: land, if her way runs near it. `turn`: how quickly her bow comes round to her way
   * (1/s; Infinity: at once). Returns where she is now; `s` is what her model should take as made.
   */
  step(lane: Lane, length: number, want: number, dt: number, hulls: readonly HullBox[], solid: Solid | null = null, turn = Infinity): Kept {
    const reach = Math.hypot(this.long, this.beam) / 2 + KEEP.room + KEEP.look + Math.abs(want - this.s) + KEEP.most;
    const near = hulls.filter((o) => Math.hypot(o.x - this.x, o.z - this.z) <= reach + Math.hypot(o.long, o.beam) / 2);
    const now: Pose = { x: this.x, z: this.z, heading: this.heading };
    const deep = (pad: number) => near.map((o) => overlapOf(this.box(now, pad), o));
    const deepGap = deep(HULL_GAP);
    // (Sea 19) Her whole rectangle against every solid column (land, a pier, a quay, a span: `Voyage.solid`), not a
    // few points of her outline a one-column pier could lie between.
    const ashore = (p: Pose): number => (solid ? depthIn(solid, this.box(p, 0)) : 0);
    const landNow = Math.max(SOLID_TOL, ashore(now)) + 1e-9;
    /** No deeper in any hull than now (widened by `pad`), and no deeper in a solid column. */
    const fine = (p: Pose, pad: number, ref: readonly number[]): boolean => {
      for (let i = 0; i < near.length; i++) if (overlapOf(this.box(p, pad), near[i]!) > ref[i]! + 1e-9) return false;
      return !solid || ashore(p) <= landNow;
    };
    const taper = (s: number): number => Math.max(0, Math.min(1, Math.min(s, length - s) / KEEP.ends));
    // At her berths the water she leaves narrows to HULL_GAP: ships berthed side by side are not in each other's way.
    const roomAt = (s: number): number => HULL_GAP + (KEEP.room - HULL_GAP) * taper(s);
    const refs = new Map<number, number[]>();
    const refAt = (pad: number): number[] => {
      const key = Math.round(pad * 1000);
      let r = refs.get(key);
      if (!r) refs.set(key, (r = deep(pad)));
      return r;
    };
    const along = (s: number, off: number, heading?: number): Pose => {
      const p = lane(s);
      const a = lane(Math.max(0, s - 0.05)), b = lane(Math.min(length, s + 0.05));
      const tl = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      const k = off * taper(s);
      // Port of the way's own direction (s growing): the tangent turned a quarter to the left.
      const nx = (b.z - a.z) / tl, nz = -(b.x - a.x) / tl;
      return { x: p.x + nx * k, z: p.z + nz * k, heading: heading ?? p.heading };
    };
    const dir = Math.sign(want - this.s);
    const dist = Math.abs(want - this.s);
    const look = this.long / 2 + KEEP.look;
    /** Columns she may go along her way at an offset before the first hull it would take her into (Infinity: clear). */
    const freeAt = (off: number): number => {
      if (dir === 0) return Infinity;
      for (let d = KEEP.sample; d <= look + 1e-9; d += KEEP.sample) {
        const s = Math.max(0, Math.min(length, this.s + dir * d));
        const pad = roomAt(s);
        if (!fine(along(s, off), pad, refAt(pad))) return d;
        if (s <= 0 || s >= length) break;
      }
      return Infinity;
    };
    // ── the side she makes for ──
    let target = this.off;
    if (near.length > 0 || this.off !== 0) {
      const here = freeAt(this.off);
      if (here === Infinity) {
        if (this.off !== 0 && freeAt(0) === Infinity) target = 0;
      } else {
        // Starboard first (her own right as she sails), then port, the nearer off her way first.
        const star = -dir || -1;
        const tries = [0, ...OFFS.flatMap((o) => [star * o, -star * o])].sort((a, b) => Math.abs(a - this.off) - Math.abs(b - this.off) || Math.abs(a) - Math.abs(b));
        let best = here;
        for (const o of tries) {
          if (o === this.off) continue;
          const f = freeAt(o);
          if (f === Infinity) {
            target = o;
            break;
          }
          if (f > best + KEEP.step) [best, target] = [f, o];
        }
      }
    }
    // ── the step: across toward that side, along as far as the water is free, her bow brought round ──
    const sideways = Math.max(-KEEP.across * dt, Math.min(KEEP.across * dt, target - this.off));
    const off1 = this.off + sideways;
    const free = dir === 0 ? 0 : freeAt(off1);
    const go = dir === 0 ? 0 : Math.min(dist, Math.max(0, free - KEEP.sample));
    const s1 = Math.max(0, Math.min(length, this.s + dir * go));
    const wantHeading = lane(s1).heading;
    const k = turn === Infinity ? 1 : Math.min(1, dt * turn);
    const swing = turnFrom(this.heading, wantHeading);
    const h1 = this.heading + swing * k;
    // (Sea 19c) The same part turn the long way round (a hairpin's bow brought round on the side with water).
    const h2 = this.heading - Math.sign(swing) * Math.min(Math.abs(swing) * k, 360 - Math.abs(swing));
    const tries: [number, number, number][] = [
      [s1, off1, h1],
      [this.s, off1, h1],
      [s1, this.off, h1],
      [this.s, this.off, h1],
      [s1, off1, this.heading],
      [s1, this.off, this.heading],
      // (Sea 19c) Where a slow turn would touch, her bow is brought round in place before she stays put: at a hairpin
      // the long way if the short one touches, else at once (a laid way's corner by a pier). She never waits for ever
      // where turning works.
      ...(Math.abs(swing) > 120 ? [[this.s, this.off, h2] as [number, number, number]] : []),
      [this.s, this.off, wantHeading],
      [s1, this.off, wantHeading],
      [this.s, off1, this.heading],
    ];
    // (None fits: nowhere she can go without lying deeper in a hull; she stays where she is, it is the other that moved.)
    for (const [s, off, h] of tries) {
      const p = along(s, off, h);
      if (!fine(p, HULL_GAP, deepGap)) continue;
      [this.s, this.off, this.x, this.z, this.heading] = [s, off, p.x, p.z, ((h % 360) + 360) % 360];
      break;
    }
    const held = Math.abs(want - this.s) > 1e-6;
    this.waited = held ? this.waited + dt : 0;
    return { s: this.s, x: this.x, z: this.z, heading: this.heading, held };
  }
}
