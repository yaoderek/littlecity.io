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
//                  (Sea 37) Only to a side she can come across to: never one with a hull between
//   waiting        when no side is clear she goes on only as far as the water is free, lies there clear of the
//                  other, and goes on when it moves; nothing holds her for good but a hull that never moves
//                  (Sea 37) held KEEP.held seconds off her way, she backs off along it and comes on again
//   never through  no step is taken that lays her rectangle (widened by HULL_GAP) deeper in any hull than it lies
//                  now: a hull that moved into her (a foe) she only leaves
//
//   laid round     (Sea 19b) `layRound`: a way something was built across since it was laid (a pier, a quay, a span),
//                  or whose berth lies in the quay or the shore, is laid again: its berths moved to where her whole
//                  hull lies clear, each stretch her hull does not fit along taken round what is solid by open water
//                  (a hull's width of it), the rest kept. She never waits for ever at a pier
//
//   the rules'     (Sea 19d) a craft the rules steer (fleet command's ships, the duel's sloop) goes round the same way:
//   craft          `wayRound` lays the straight line from where she lies to her mark round what is solid by
//                  `layRound`, `aimAlong` says which point of it she steers for, and where a turn would touch she
//                  takes `bowTurns`' headings in the Keeper's order before she stays put. No second search
//
// Headings are the helm's degrees (0 toward −z); `s` is columns along her lane.

import { hyp } from '@/core/hyp';
import { directionOf, headingOf, HULL_GAP, overlapOf, turnFrom, type HullBox, type Solid } from './sailing';
import { depthIn, lasting, nearestClear, SOLID_TOL, squaresWith, type Shaped } from './solid';
import { EMPIRE_SIZE } from '@/world/big/empire-world';

/** A way as drawn: where along it (its yaw, radians, bow +Z), and its length. */
export interface DrawnWay {
  readonly length: number;
  at(s: number): { x: number; z: number; yaw: number };
}

/** Looked along a way in steps of this when laying it round (columns). */
const LAY_STEP = 0.5;
/** (Fighting 26) And, for a lane a craft is kept on (`Keeper`), between two looks that lie clear, this many times: she
 *  sails every pose of it, and a corner of the shore grazed between two looks held her there for good. */
const LAY_BETWEEN = 5;
/** The near search takes a way round something at most this far past the box its two ends make (columns); where
 *  that finds nothing, the whole sea is searched (Sea 19c). */
const LAY_PAD = 18;
/** Water kept round her hull on a way laid anew (columns, each side). */
const LAY_ROOM = 0.1;
/** A stretch is taken round from this far before it to this far after it, where clear (columns). */
const LAY_BACK = 3;
/** The search's grid (columns a cell). */
const G = 0.5;
/**
 * (Slice 03) The most cells one search round what is solid looks at. An aim walled off from her (inside a fort's
 * ring, up a river past a dam) would otherwise search the whole sea, a million cells, in one frame; past this it
 * gives up as if there were no way (or goes as near as it came, given `nearest`). A way across the whole open sea
 * looks at a few thousand.
 */
export const ROUND_LOOKS = 60_000;
/** (Slice 03) How many cells the last search looked at (for the tests). */
export const roundLooked = { last: 0 };
/** A way laid anew never turns sharper than this at a point her hull fits straight past (degrees). */
const HAIRPIN = 100;
/** (Sea 19e) A way round whose pieces her hull does not fit along is looked for again from further back, at most this
 *  many times (LAY_BACK columns each). */
const LAY_AGAIN = 4;
/** (Fighting 26) And where none from further back fits, it is brought onto the kept way further on: past at most this
 *  many of its clear looks (LAY_STEP apart). */
const LAY_ON = 12;

/**
 * (Sea 19c) The whole sea's grid for a hull's beam: 1 where a cell has her beam's width of water round it, 2 where
 * not, 0 not looked at yet. Filled in as searches come to its cells, kept while the solid is the same (a new solid
 * when anything is built), so a second way laid on the same water looks at nothing twice.
 */
const grids = new WeakMap<Solid, Map<number, Grid>>();
function gridOf(solid: Solid, cells: number, B: number): Grid {
  let byB = grids.get(solid);
  if (!byB) grids.set(solid, (byB = new Map()));
  const k = Math.round(B * 1000) * 100_000 + cells;
  let g = byB.get(k);
  if (!g) byB.set(k, (g = []));
  return g;
}
/**
 * (Platform 33) The grid in pages of 64 × 64 cells, each made when a search first comes to it: whole, it was 4 MB for the
 * big world's sea, made again for every ship at every new solid, and a search looks at a few thousand cells.
 */
type Grid = (Int8Array | undefined)[];
const PAGE_BITS = 6, PAGE_MASK = (1 << PAGE_BITS) - 1;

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
 * the way is `walled` (Sea 19d: given `nearest`, the way ends instead at the water nearest her mark her hull comes to).
 */
export const layRound = (way: DrawnWay, solid: Solid, long: number, beam: number, size = EMPIRE_SIZE, nearest = false, lane = true): LaidWay | null =>
  whole(layingRound(way, solid, long, beam, size, nearest, lane));

/** (Platform 38) A way being laid, a bit at a time: each bit is about WORTH looks at what is solid, the same bits whatever the machine. */
export type Laying<T> = Generator<void, T>;
/** Looks at what is solid in one bit (a cell known already counts as a fifth of one). */
const WORTH = 60;
/** All of it at once. */
export function whole<T>(g: Laying<T>): T {
  for (;;) {
    const r = g.next();
    if (r.done) return r.value;
  }
}
/** The looks since the last bit was handed on (one is laid at a time: each hands on with it at naught). */
let looked = 0;
const depthOf = (solid: Solid, p: Parameters<typeof depthIn>[1]): number => {
  looked++;
  return depthIn(solid, p);
};
/** The bit is done: is it time to hand on? */
const due = (): boolean => looked >= WORTH && ((looked = 0), true);

function* layingRound(way: DrawnWay, solid: Solid, long: number, beam: number, size: number, nearest: boolean, lane: boolean): Laying<LaidWay | null> {
  const n = Math.max(1, Math.ceil(way.length / LAY_STEP));
  const pts: { x: number; z: number; heading: number; bad: boolean }[] = [];
  const lookAt = (i: number): { x: number; z: number; heading: number; bad: boolean } => {
    const p = way.at((way.length * i) / n);
    const heading = (((p.yaw * 180) / Math.PI) % 360 + 360) % 360;
    return { x: p.x, z: p.z, heading, bad: depthOf(solid, { x: p.x, z: p.z, heading, long, beam }) > SOLID_TOL };
  };
  for (let i = 0; i <= n; i++) {
    pts.push(lookAt(i));
    if (due()) yield;
  }
  // (The look after the graze is taken as not clear, so the stretch is taken round; never an end: her berths stand.)
  if (lane)
    for (let i = 0; i < n; i++) {
      if (pts[i]!.bad || pts[i + 1]!.bad) continue;
      const mark = pts[i + 1 < n ? i + 1 : i]!;
      if (mark === pts[0]) continue;
      for (let k = 1; k < LAY_BETWEEN && !mark.bad; k++) mark.bad = lookAt(i + k / LAY_BETWEEN).bad;
    }
  if (!pts.some((p) => p.bad)) return null;
  // (What is laid anew keeps her LAY_ROOM off everything, so the water between two looks is clear too.)
  const [L, B] = [long + LAY_ROOM * 2, beam + LAY_ROOM * 2];
  const fits = (a: { x: number; z: number }, b: { x: number; z: number }): boolean => {
    const d = hyp(b.x - a.x, b.z - a.z);
    const heading = ((Math.atan2(b.x - a.x, b.z - a.z) * 180) / Math.PI + 360) % 360;
    const k = Math.max(1, Math.ceil(d / 0.4));
    for (let i = 0; i <= k; i++) if (depthOf(solid, { x: a.x + ((b.x - a.x) * i) / k, z: a.z + ((b.z - a.z) * i) / k, heading, long: L, beam: B }) > SOLID_TOL) return false;
    return true;
  };
  /** (Sea 19e) Her hull (no room) fits along each piece of a way from `a` through `by`. */
  const piecesFit = (a: { x: number; z: number }, by: readonly { x: number; z: number }[]): boolean => {
    let p = a;
    for (const q of by) {
      if (!lineFits(p, q, solid, long, beam, 0)) return false;
      p = q;
    }
    return true;
  };
  // The search's grid: half a column, each cell open where her beam's width (and a little) lies clear any way round.
  const W = Math.ceil(size / G);
  const grid = gridOf(solid, W, B);
  const over = overs.get(solid);
  const gridUnder = over ? gridOf(over.under, W, B) : grid;
  /** The cell's water reaches into no hull laid over the sea: it is as the sea under them is (a column is within one of a hull's rectangle's reach). */
  const apart = (x: number, z: number): boolean => {
    for (const h of over!.hulls) {
      const r = (hyp(h.long, h.beam) + Math.SQRT2 * B) / 2 + 2;
      if (Math.abs(h.x - x) <= r && Math.abs(h.z - z) <= r) return false;
    }
    return true;
  };
  const open = (x: number, z: number): boolean => depthOf(solid, { x, z, heading: 0, long: B, beam: B }) <= SOLID_TOL && depthOf(solid, { x, z, heading: 45, long: B, beam: B }) <= SOLID_TOL;
  const cellOf = (x: number, z: number): number => {
    const cx = Math.floor(x / G), cz = Math.floor(z / G);
    return cx < 0 || cz < 0 || cx >= W || cz >= W ? -1 : cx + cz * W;
  };
  const mid = (i: number): { x: number; z: number } => ({ x: ((i % W) + 0.5) * G, z: (Math.floor(i / W) + 0.5) * G });
  const across = (W >> PAGE_BITS) + 1;
  const wet = (i: number): boolean => {
    const cx = i % W, cz = Math.floor(i / W);
    const mx = (cx + 0.5) * G, mz = (cz + 0.5) * G;
    const page = ((over && apart(mx, mz) ? gridUnder : grid)[(cx >> PAGE_BITS) + (cz >> PAGE_BITS) * across] ??= new Int8Array(1 << (2 * PAGE_BITS)));
    const at = (cx & PAGE_MASK) + ((cz & PAGE_MASK) << PAGE_BITS);
    if (!page[at]) page[at] = open(mx, mz) ? 1 : 2;
    return page[at] === 1;
  };
  /**
   * By open water from `a` to the first of `goals` the search meets, pulled straight: its points (ending on that goal)
   * and which goal it is; null: no way within `pad` columns of the box `a` and the first goal make (Infinity: the
   * whole sea, searched toward the first goal).
   */
  // (Sea 19d, second builder) Given `nearest`, a search that finds no goal goes instead to the water it reached nearest
  // that point (k -1): as near as her hull comes, where the rest is walled off.
  function* round(a: { x: number; z: number }, goals: readonly { x: number; z: number }[], pad: number, nearest?: { x: number; z: number }): Laying<{ by: { x: number; z: number }[]; k: number } | null> {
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
    const toward = (i: number): number => (whole ? hyp((i % W) - bx, Math.floor(i / W) - bz) : 0);
    const heap = new Heap();
    heap.push(start, toward(start));
    let hit = -1;
    let looks = 0;
    while (heap.size > 0 && looks < ROUND_LOOKS) {
      looks++;
      looked += 0.2;
      if (due()) yield;
      const i = heap.pop();
      if (goalAt.has(i)) {
        hit = i;
        break;
      }
      const ci = cost.get(i)!;
      const cx = i % W, cz = Math.floor(i / W);
      for (let d = 0; d < 8; d++) {
        const dx = STEP_X[d]!, dz = STEP_Z[d]!;
        const nx = cx + dx, nz = cz + dz;
        if (nx < cx0 || nz < cz0 || nx > cx1 || nz > cz1) continue;
        const j = nx + nz * W;
        const c = ci + (dx && dz ? Math.SQRT2 : 1);
        if ((cost.get(j) ?? Infinity) <= c) continue;
        // (By either end, where she lies clear already, the water is taken whatever lies round it, so long as her hull
        // lies clear there along the step (Sea 19d, second builder: not a gap only her beam fits); the rest has a
        // hull's width of water.)
        if (!goalAt.has(j) && !wet(j)) {
          const m = mid(j);
          if (hyp(m.x - a.x, m.z - a.z) > 1.5 && hyp(m.x - b.x, m.z - b.z) > 1.5) continue;
          if (depthOf(solid, { x: m.x, z: m.z, heading: (Math.atan2(dx, dz) * 180) / Math.PI, long, beam }) > SOLID_TOL) continue;
        }
        cost.set(j, c);
        from.set(j, i);
        heap.push(j, c + toward(j));
      }
    }
    roundLooked.last = looks;
    if (hit < 0 && nearest) {
      let best = Infinity;
      for (const i of cost.keys()) {
        const m = mid(i), d = hyp(m.x - nearest.x, m.z - nearest.z);
        if (wet(i) && d < best) [best, hit] = [d, i];
      }
      if (hit < 0 || best >= hyp(a.x - nearest.x, a.z - nearest.z)) return { by: [], k: -1 };
    }
    if (hit < 0) return null;
    const k = goalAt.get(hit) ?? -1;
    const cells: { x: number; z: number }[] = [];
    for (let i = from.get(hit)!; i !== start; i = from.get(i)!) cells.unshift(mid(i));
    const all = [a, ...cells, k >= 0 ? goals[k]! : mid(hit)];
    // Pulled straight: from each point on to the furthest she fits to (looked at past a few that do not fit).
    const out: { x: number; z: number }[] = [];
    for (let i = 0; i < all.length - 1; ) {
      let j = i + 1;
      for (let t = i + 2, miss = 0; t < all.length && miss < 12; t++) {
        if (fits(all[i]!, all[t]!)) [j, miss] = [t, 0];
        else miss++;
        if (due()) yield;
      }
      out.push(all[j]!);
      i = j;
    }
    return { by: out, k };
  }
  /** (Sea 19f) Her hull comes all the way round in place there, clear. */
  const spins = (a: { x: number; z: number }): boolean => {
    for (let h = 0; h < 180; h += 10) if (depthOf(solid, { x: a.x, z: a.z, heading: h, long, beam }) > SOLID_TOL) return false;
    return true;
  };
  /** (Sea 19f) A point off a moved berth along its own heading toward `near`, as near as two columns, where she comes round clear; or none. */
  const spinOff = (b: { x: number; z: number; heading: number }, near: { x: number; z: number }): { x: number; z: number } | null => {
    if (!lane) return null;
    const r = (b.heading * Math.PI) / 180, dx = Math.sin(r), dz = Math.cos(r);
    const sign = (near.x - b.x) * dx + (near.z - b.z) * dz >= 0 ? 1 : -1;
    for (const k of [2, 2.5, 3, 3.5, 4, 5, 6]) {
      const a = { x: b.x + dx * k * sign, z: b.z + dz * k * sign };
      if (spins(a) && fits(b, a)) return a;
    }
    return null;
  };
  const berth = (p: { x: number; z: number; heading: number }): { x: number; z: number; heading: number } => nearestClear(solid, { ...p, long: L, beam: B }, 8) ?? nearestClear(solid, { ...p, long, beam }, 8) ?? p;
  /** A berth moved clear, and a point off it along its own heading toward `near` (so the way's last piece lies as
   *  she lies there, never turned into the quay), or none where nothing fits. */
  const approach = (b: { x: number; z: number; heading: number }, near: { x: number; z: number }): { x: number; z: number } | null => {
    const r = (b.heading * Math.PI) / 180, dx = Math.sin(r), dz = Math.cos(r);
    const sign = (near.x - b.x) * dx + (near.z - b.z) * dz >= 0 ? 1 : -1;
    // (Sea 19f) Out as far as the first point where she comes round clear whichever way her way goes on (a berth
    // alongside a pier's head: two columns off it, her turn there swings her bow or stern into the pier). Where
    // there is none, as before.
    const a = spinOff(b, near);
    if (a) return a;
    for (const k of [2, 1.5, 1, 0.6]) {
      const a = { x: b.x + dx * k * sign, z: b.z + dz * k * sign };
      if (fits(b, a)) return a;
    }
    return null;
  };
  let walled = false;
  const out: { x: number; z: number }[] = [];
  /** (Sea 19f) The first point of the way from `from` on, within LAY_BACK × 2, where her hull lies clear; or -1. */
  const clearFrom = (from: number): number => {
    for (let k = from; k <= n && k - from <= (LAY_BACK * 2) / LAY_STEP; k++) if (!pts[k]!.bad) return k;
    return -1;
  };
  // (Sea 19f) A berth her hull lies in (alongside a pier's head, in a pocket by the shore) is moved clear, and left by
  // a straight piece out to where she comes round clear. Where she cannot come round anywhere near, the way starts at
  // its own first point where her hull lies clear, if that is near; else, as before, from the berth moved clear.
  let starts = pts[0]!.bad ? 2 : 1;
  let i = 1;
  if (pts[0]!.bad) {
    const b = berth(pts[0]!);
    const a = spinOff(b, pts[Math.min(n, 4)]!);
    const k = a || !lane ? -1 : clearFrom(1);
    if (a) out.push({ x: b.x, z: b.z }, a);
    else if (k > 0) {
      out.push({ x: pts[k]!.x, z: pts[k]!.z });
      [i, starts] = [k + 1, 1];
    } else {
      out.push({ x: b.x, z: b.z });
      const a2 = approach(b, pts[Math.min(n, 4)]!);
      if (a2) out.push(a2);
    }
  } else out.push({ x: pts[0]!.x, z: pts[0]!.z });
  /** (Sea 19f) The way stops short of its far end, at its last point where her hull lies clear (the same, at that end). */
  let ends = pts[n]!.bad ? 2 : 1;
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
    if (lane && j > n && n - i <= (LAY_BACK * 2) / LAY_STEP && out.length > starts) {
      const b = berth(pts[n]!);
      if (!spinOff(b, pts[i - 1]!)) {
        ends = 1;
        break;
      }
    }
    // (Taken round from LAY_BACK columns before it to as far after, where clear: room to come round, not a turn
    // hard by the pier.)
    const canPop = (): boolean => out.length > starts;
    for (let k = 0; k < LAY_BACK / LAY_STEP && canPop(); k++) out.pop();
    for (let k = 0; k < LAY_BACK / LAY_STEP && j < n && !pts[j + 1]!.bad; k++) j++;
    const end = j <= n ? null : berth(pts[n]!);
    // (Sea 19c) Any clear point of the way from there on is a goal, the nearest first.
    let at: number[] = [];
    if (j <= n) for (let k = j; k <= n; k++) if (!pts[k]!.bad) at.push(k);
    const search = function* (from: { x: number; z: number }) {
      const near = end ? approach(end, from) : null;
      const goals = j <= n ? at.map((k) => pts[k]!) : [near ?? end!];
      return { near, by: (yield* round(from, goals, LAY_PAD)) ?? (yield* round(from, goals, Infinity, nearest ? pts[n]! : undefined)) };
    };
    let { near, by } = yield* search(out[out.length - 1]!);
    // (Sea 19e) Where her hull does not fit along every piece of the way round (its first piece turned off the kept way
    // hard by a shore swings her hull into it, as from a sample of the lane that happened to fall there), it is taken
    // round again from further back along the kept way, LAY_BACK at a time, and the first that fits all along is laid.
    // None does: it is brought onto the kept way further on (Fighting 26: it met the way hard by a point of the shore,
    // her bow swung into it, and the Keeper held her there for good). None does that either: the first is kept, as before.
    if (by && by.k >= 0 && !piecesFit(out[out.length - 1]!, by.by)) {
      const kept = out.slice();
      let found = false;
      for (let again = 0; again < LAY_AGAIN && canPop() && !found; again++) {
        for (let k = 0; k < LAY_BACK / LAY_STEP && canPop(); k++) out.pop();
        const t = yield* search(out[out.length - 1]!);
        if (t.by && t.by.k >= 0 && piecesFit(out[out.length - 1]!, t.by.by)) [near, by, found] = [t.near, t.by, true];
      }
      if (!found) out.splice(0, out.length, ...kept);
      if (!found && lane && j <= n) {
        const all = at, from = by.k;
        for (let on = 1; on <= LAY_ON && from + on < all.length && !found; on++) {
          at = all.slice(from + on);
          const t = yield* search(out[out.length - 1]!);
          if (t.by && t.by.k >= 0 && piecesFit(out[out.length - 1]!, t.by.by)) [near, by, found] = [t.near, t.by, true];
        }
        if (!found) at = all;
      }
    }
    if (by && by.k < 0) {
      // (Sea 19d) Walled off: the way ends as near her mark as her hull comes.
      walled = true;
      out.push(...by.by.map((p) => ({ x: p.x, z: p.z })));
      break;
    }
    if (by) out.push(...by.by.map((p) => ({ x: p.x, z: p.z })));
    else {
      walled = true;
      for (let k = i; k < Math.min(j + 1, n + 1); k++) out.push({ x: pts[k]!.x, z: pts[k]!.z });
    }
    if (end && (near || !by)) out.push({ x: end.x, z: end.z });
    i = (by && j <= n ? at[by.k]! : j) + 1;
  }
  // (No two points the same: a way's piece has a length.)
  const way1 = out.filter((p, k) => k === 0 || hyp(p.x - out[k - 1]!.x, p.z - out[k - 1]!.z) > 1e-6);
  // (Sea 19c) No hairpin: where the way doubles back on itself (turns more than HAIRPIN degrees at a point), the
  // fewest points from there on are left out that let her hull go straight on to the next without a hairpin. A moved
  // berth and its approach are kept (her first and last piece lie as she lies there).
  const lo = starts;
  const hi = (): number => way1.length - ends;
  const bend = (a: { x: number; z: number }, p: { x: number; z: number }, b: { x: number; z: number }): number =>
    Math.abs(turnFrom(Math.atan2(p.x - a.x, p.z - a.z) * (180 / Math.PI), Math.atan2(b.x - p.x, b.z - p.z) * (180 / Math.PI)));
  for (let k = lo; k < hi(); ) {
    if (bend(way1[k - 1]!, way1[k]!, way1[k + 1]!) <= HAIRPIN) {
      k++;
      continue;
    }
    // (Sea 19f) Left out after the turn first, then before it too: a way round that came at the kept way from beyond
    // (round a pier, back along the far shore) meets it past where it turns onto it, and only a straight line from
    // a point before the turn goes on without one. The fewest points left out win.
    let cut: [number, number] | null = null;
    for (let gone = 1; gone <= 12 && !cut; gone++)
      for (let u = 0; u < gone && !cut; u++) {
        const t = gone - u;
        if (t > 8 || k - u < lo || k + t > hi()) continue;
        const a = way1[k - u - 1]!, b = way1[k + t]!;
        if ((k - u < 2 || bend(way1[k - u - 2]!, a, b) <= HAIRPIN) && (k + t + 1 >= way1.length || bend(a, b, way1[k + t + 1]!) <= HAIRPIN) && fits(a, b)) cut = [k - u, gone];
      }
    if (cut) {
      way1.splice(cut[0], cut[1]);
      k = Math.max(lo, cut[0] - 1);
    } else k++;
    if (due()) yield;
  }
  return { points: way1, walled };
}

/** A step to each cell beside one: straight, then corner to corner. */
const STEP_X = [1, -1, 0, 0, 1, 1, -1, -1], STEP_Z = [0, 0, 1, -1, 1, -1, 1, -1];

/** A queue of cells, the cheapest first (a binary heap). */
class Heap {
  private ids: number[] = [];
  private keys: number[] = [];
  get size(): number {
    return this.ids.length;
  }
  push(id: number, key: number): void {
    const ids = this.ids, keys = this.keys;
    let i = ids.length;
    ids.push(id);
    keys.push(key);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (keys[p]! <= key) break;
      ids[i] = ids[p]!;
      keys[i] = keys[p]!;
      i = p;
    }
    ids[i] = id;
    keys[i] = key;
  }
  pop(): number {
    const ids = this.ids, keys = this.keys;
    const top = ids[0]!;
    const id = ids.pop()!, key = keys.pop()!;
    if (ids.length > 0) {
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i, mk = key;
        if (l < ids.length && keys[l]! < mk) {
          m = l;
          mk = keys[l]!;
        }
        if (r < ids.length && keys[r]! < mk) m = r;
        if (m === i) break;
        ids[i] = ids[m]!;
        keys[i] = keys[m]!;
        i = m;
      }
      ids[i] = id;
      keys[i] = key;
    }
    return top;
  }
}

/**
 * (Sea 19c; shared since 19d) The headings to try, in order, for a bow at `heading` brought round toward `want` by part
 * `k` of the swing: the part turn; where a slow turn would touch, the bow brought round in place before she stays put:
 * at a hairpin (a swing over 120 degrees) the same part turn the long way round, then `want` at once (a laid way's
 * corner by a pier). She never waits for ever where turning works. Degrees, 0 to 360.
 */
export function bowTurns(heading: number, want: number, k: number): number[] {
  const swing = turnFrom(heading, want);
  const norm = (h: number): number => ((h % 360) + 360) % 360;
  const out = [norm(heading + swing * k)];
  if (Math.abs(swing) > 120) out.push(norm(heading - Math.sign(swing) * Math.min(Math.abs(swing) * k, 360 - Math.abs(swing))));
  out.push(norm(want));
  return out;
}

/** (Sea 19d) A way of points (a laid way), as a `DrawnWay`: where along it, its yaw (radians, bow +Z). */
export class PointWay implements DrawnWay {
  readonly lens: number[] = [0];
  readonly length: number;
  constructor(readonly points: readonly { x: number; z: number }[]) {
    for (let i = 1; i < points.length; i++) this.lens.push(this.lens[i - 1]! + hyp(points[i]!.x - points[i - 1]!.x, points[i]!.z - points[i - 1]!.z));
    this.length = this.lens[this.lens.length - 1]!;
  }
  at(s: number): { x: number; z: number; yaw: number } {
    const pts = this.points, lens = this.lens;
    if (pts.length < 2) return { x: pts[0]!.x, z: pts[0]!.z, yaw: 0 };
    const d = Math.max(0, Math.min(this.length, s));
    let i = 1;
    while (i < lens.length - 1 && lens[i]! < d) i++;
    const a = pts[i - 1]!, b = pts[i]!;
    const t = (d - lens[i - 1]!) / Math.max(1e-6, lens[i]! - lens[i - 1]!);
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
  }
}

/** (Sea 19d) A way for a craft the rules steer: its points from where she lies to her mark (or as near as her hull lies clear), and `walled` (no way round anywhere). */
export interface RoundWay {
  points: { x: number; z: number }[];
  walled: boolean;
  /** (Sea 19d, second builder) She lay hard against something, so that turning onto her way would swing her hull into
   *  it: first, piece by piece, she brings her bow round in place to `heading` and goes `by` columns along it (below 0:
   *  astern), the least that lets her turn onto her way in place; then her way is laid again from there. Absent: none. */
  clear?: { heading: number; by: number }[];
}

/** Her turn in place from `from` to `to` (degrees), in five-degree steps, lies clear all the way round (the shorter way). */
function turnClear(solid: Solid, x: number, z: number, from: number, to: number, long: number, beam: number): boolean {
  const swing = turnFrom(from, to);
  const n = Math.ceil(Math.abs(swing) / 5);
  for (let i = 1; i <= n; i++) if (depthOf(solid, { x, z, heading: from + (swing * i) / n, long, beam }) > SOLID_TOL) return false;
  return true;
}

/**
 * (Sea 19d) The way from where she lies (`from`, her bow at `heading`) to `to` for a hull `long` × `beam`: the straight
 * line, laid round what is solid by `layRound` (19c's searches, near then the whole sea, with no hairpin). She lies as
 * she lies at its start (her own heading there, never moved); a mark her hull does not fit at is moved to the nearest
 * pose that does.
 *
 * (Second builder) Where she lies clear but hard against something, so that turning onto her way's first stretch
 * would swing her hull into it, `clear` says how she comes clear first, the Keeper's way (`comeClear`): her bow brought
 * round in place and straight ahead or astern, the fewest such moves that leave her on a straight line to her way. The
 * craft makes them, then lays her way again.
 */
export const wayRound = (from: { x: number; z: number; heading: number }, to: { x: number; z: number }, solid: Solid, long: number, beam: number, size = EMPIRE_SIZE, nearest = false, held = false): RoundWay =>
  whole(layingWay(from, to, solid, long, beam, size, nearest, held));
/** (Platform 38) The same, a bit at a time: for one who may not hold up the frame for it. */
export function* layingWay(from: { x: number; z: number; heading: number }, to: { x: number; z: number }, solid: Solid, long: number, beam: number, size = EMPIRE_SIZE, nearest = false, held = false): Laying<RoundWay> {
  const d = hyp(to.x - from.x, to.z - from.z);
  if (d < 1e-6) return { points: [{ x: from.x, z: from.z }, { x: to.x, z: to.z }], walled: false };
  const yaw = Math.atan2(to.x - from.x, to.z - from.z);
  const herYaw = (from.heading * Math.PI) / 180;
  const line: DrawnWay = {
    length: d,
    at: (s) => {
      const t = Math.max(0, Math.min(1, s / d));
      return { x: from.x + (to.x - from.x) * t, z: from.z + (to.z - from.z) * t, yaw: s <= 1e-9 ? herYaw : yaw };
    },
  };
  const by = yield* layingRound(line, solid, long, beam, size, nearest, false);
  if (!by) return { points: [{ x: from.x, z: from.z }, { x: to.x, z: to.z }], walled: false };
  const pts = by.points;
  // (Where she lies in something already, the way still starts where she is: she only comes out of it.)
  if (hyp(pts[0]!.x - from.x, pts[0]!.z - from.z) > 1e-6) pts.unshift({ x: from.x, z: from.z });
  const out: RoundWay = { points: pts, walled: by.walled };
  // Hard against something: the cheapest few moves of her own (ahead or astern a quarter column, her bow brought round
  // ten degrees in place) to a pose that lies on a straight line her hull fits along to a point of her way.
  const clear = (x: number, z: number, heading: number): boolean => depthOf(solid, { x, z, heading, long, beam }) <= SOLID_TOL;
  if (pts.length < 2 || !clear(from.x, from.z, from.heading)) return out;
  // (Sea 19e) Or, `held` (her way laid again because she was held on it), lying clear with her bow far off her way's
  // first piece where she cannot bring it round in place (a narrow inlet she lay in bow inward): she comes clear the
  // same way, astern first.
  const first = headingOf(pts[1]!.x - from.x, pts[1]!.z - from.z);
  if (lineFits(from, pts[1]!, solid, long, beam, 0) && (!held || Math.abs(turnFrom(from.heading, first)) <= BOW_FAR || turnClear(solid, from.x, from.z, from.heading, first, long, beam))) return out;
  const moves = yield* comeClear(from, pts, solid, long, beam, clear);
  return moves ? { ...out, clear: moves } : out;
}

/** (Sea 19d, second builder) Coming clear: how far a pose search goes (columns from where she lies, poses looked at). */
const CLEAR_REACH = 8;
const CLEAR_LOOKS = 6000;
/** (Sea 19e) A first piece further off her bow than this (degrees) that she cannot turn onto in place: she comes clear first. */
const BOW_FAR = 90;

/**
 * (Sea 19d, second builder) The cheapest moves (a turn of ten degrees in place 0.5, a quarter column ahead 0.25, astern
 * 0.4) from `from` to a pose whose bow is within ten degrees of the straight line to one of the way's next twelve
 * points, the line her hull fits along. As pieces: turn in place to `heading`, then go `by` columns along it (below
 * 0: astern). Null: none within CLEAR_REACH.
 */
function* comeClear(from: { x: number; z: number; heading: number }, pts: readonly { x: number; z: number }[], solid: Solid, long: number, beam: number, clear: (x: number, z: number, h: number) => boolean): Laying<{ heading: number; by: number }[] | null> {
  type Node = { x: number; z: number; h: number; cost: number; prev: number; move: 0 | 1 | -1 | 2 | -2 };
  const nodes: Node[] = [{ x: from.x, z: from.z, h: from.heading, cost: 0, prev: -1, move: 0 }];
  const best = new Map<string, number>();
  const keyOf = (x: number, z: number, h: number): string => `${Math.round(x * 8)},${Math.round(z * 8)},${Math.round((((h % 360) + 360) % 360) / 10) % 36}`;
  best.set(keyOf(from.x, from.z, from.heading), 0);
  const ends = pts.slice(1, 13);
  const goal = (n: Node): boolean => {
    for (let t = ends.length - 1; t >= 0; t--) {
      const p = ends[t]!;
      if (hyp(p.x - n.x, p.z - n.z) < 0.5) continue;
      if (Math.abs(turnFrom(n.h, headingOf(p.x - n.x, p.z - n.z))) <= 10 && turnClear(solid, n.x, n.z, n.h, headingOf(p.x - n.x, p.z - n.z), long, beam) && lineFits(n, p, solid, long, beam, 0)) return true;
    }
    return false;
  };
  const heap = new Heap();
  heap.push(0, 0);
  for (let looks = 0; heap.size > 0 && looks < CLEAR_LOOKS; looks++) {
    if (due()) yield;
    const i = heap.pop();
    const n = nodes[i]!;
    if (n.cost > (best.get(keyOf(n.x, n.z, n.h)) ?? Infinity) + 1e-9) continue;
    if (i > 0 && goal(n)) {
      // Back along the moves, joined into pieces: a turn, then a run ahead or astern.
      const path: Node[] = [];
      for (let k = i; k > 0; k = nodes[k]!.prev) path.unshift(nodes[k]!);
      const out: { heading: number; by: number }[] = [];
      for (const m of path) {
        const last = out[out.length - 1];
        if (m.move === 2 || m.move === -2) {
          if (last && last.by === 0) last.heading = m.h;
          else out.push({ heading: m.h, by: 0 });
        } else if (last) last.by += m.move * 0.25;
        else out.push({ heading: m.h, by: m.move * 0.25 });
      }
      return out.map((o) => ({ heading: ((o.heading % 360) + 360) % 360, by: o.by }));
    }
    const [dx, dz] = directionOf(n.h);
    const next: [number, number, number, number, Node['move']][] = [
      [n.x + dx * 0.25, n.z + dz * 0.25, n.h, 0.25, 1],
      [n.x - dx * 0.25, n.z - dz * 0.25, n.h, 0.4, -1],
      [n.x, n.z, n.h + 10, 0.5, 2],
      [n.x, n.z, n.h - 10, 0.5, -2],
    ];
    for (const [x, z, h, c, move] of next) {
      if (hyp(x - from.x, z - from.z) > CLEAR_REACH) continue;
      const k = keyOf(x, z, h), cost = n.cost + c;
      if ((best.get(k) ?? Infinity) <= cost + 1e-9) continue;
      if (!clear(x, z, h) || (move === 2 || move === -2 ? !clear(x, z, (n.h + h) / 2) : false)) continue;
      best.set(k, cost);
      nodes.push({ x, z, h, cost, prev: i, move });
      heap.push(nodes.length - 1, cost);
    }
  }
  return null;
}

/**
 * (Sea 19d, second builder) `solid` with these hulls lying in it as solid columns (every column a hull's rectangle
 * reaches into): a way laid on it goes round ships lying still as round a pier. A new Solid each time: lay with it only
 * when the hulls are in her way.
 */
export function withHulls(solid: Solid, hulls: readonly HullBox[]): Solid {
  if (!hulls.length) return solid;
  const cols = new Set<number>();
  const at: [number, number][] = [];
  for (const h of hulls) {
    const r = hyp(h.long, h.beam) / 2;
    for (let cz = Math.floor(h.z - r); cz <= Math.floor(h.z + r); cz++)
      for (let cx = Math.floor(h.x - r); cx <= Math.floor(h.x + r); cx++)
        if (overlapOf(h, { x: cx + 0.5, z: cz + 0.5, heading: 0, long: 1, beam: 1 }) > SOLID_TOL) {
          cols.add(cx * 65536 + cz);
          at.push([cx, cz]);
        }
  }
  const out: Solid = (x, z) => solid(x, z) || cols.has(Math.floor(x) * 65536 + Math.floor(z));
  // (Platform 33) Away from the hulls it is `solid`, whose looks are kept: a new Solid each time looked at the same sea
  // again for every way laid.
  const squares = squaresWith(solid, at);
  if (!squares) return out;
  if (!(solid as Solid & Partial<Shaped>).cells) overs.set(out, { under: solid, hulls });
  return lasting(out, squares);
}
/** What a solid of `withHulls` lies over, and the hulls in it. */
const overs = new WeakMap<Solid, { under: Solid; hulls: readonly HullBox[] }>();

/**
 * (Sea 19d) Which point of a laid way she steers for, from `i` (the one she made for last): past each she has come
 * within `reach` of, and on to the furthest of the next few her hull fits straight to from where she lies (pulled
 * straight, as `layRound` pulls). Returns its index.
 */
export function aimAlong(points: readonly { x: number; z: number }[], i: number, at: { x: number; z: number }, solid: Solid, long: number, beam: number, reach = 1): number {
  const last = points.length - 1;
  let k = Math.max(0, Math.min(last, i));
  while (k < last && hyp(points[k]!.x - at.x, points[k]!.z - at.z) <= reach) k++;
  for (let t = Math.min(last, k + 6); t > k; t--) if (lineFits(at, points[t]!, solid, long, beam)) return t;
  return k;
}

/** Her hull (`long` × `beam`, a little room each side) fits all along the line from `a` to `b`. */
function lineFits(a: { x: number; z: number }, b: { x: number; z: number }, solid: Solid, long: number, beam: number, room = LAY_ROOM): boolean {
  const d = hyp(b.x - a.x, b.z - a.z);
  const heading = ((Math.atan2(b.x - a.x, b.z - a.z) * 180) / Math.PI + 360) % 360;
  const n = Math.max(1, Math.ceil(d / 0.4));
  for (let k = 0; k <= n; k++)
    if (depthOf(solid, { x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n, heading, long: long + room * 2, beam: beam + room * 2 }) > SOLID_TOL) return false;
  return true;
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
  /** (Sea 37) Held this long off her way (seconds), she backs off along it for so long, at so many columns a second, and tries again. */
  held: 8,
  back: 3,
  astern: 0.7,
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
  /** (Sea 37) Seconds she backs off still. */
  private backs = 0;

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
    // (Sea 37) Come up on the wrong side of a hull that lies still (a mate at the next berth), no side is clear from
    // there, ever: she backs off a little and comes on again.
    if (this.waited > KEEP.held && Math.abs(this.off) > KEEP.step) [this.waited, this.backs] = [0, KEEP.back];
    if (this.backs > 0) {
      this.backs -= dt;
      want = Math.max(0, Math.min(length, this.s - Math.sign(want - this.s) * KEEP.astern * dt));
    }
    const reach = hyp(this.long, this.beam) / 2 + KEEP.room + KEEP.look + Math.abs(want - this.s) + KEEP.most;
    const near = hulls.filter((o) => hyp(o.x - this.x, o.z - this.z) <= reach + hyp(o.long, o.beam) / 2);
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
      const tl = hyp(b.x - a.x, b.z - a.z) || 1;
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
    /** (Sea 37) She can come across to an offset from where she is: no hull lies between (she pressed against its side for good). */
    const across = (off: number): boolean => {
      const d = off - this.off, n = Math.ceil(Math.abs(d) / KEEP.step);
      for (let i = 1; i <= n; i++) if (!fine(along(this.s, this.off + (d * i) / n, this.heading), HULL_GAP, deepGap)) return false;
      return true;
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
          if (o === this.off || !across(o)) continue;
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
    const [h1, ...round] = bowTurns(this.heading, wantHeading, k);
    const tries: [number, number, number][] = [
      [s1, off1, h1!],
      [this.s, off1, h1!],
      [s1, this.off, h1!],
      [this.s, this.off, h1!],
      [s1, off1, this.heading],
      [s1, this.off, this.heading],
      // (Sea 19c) Where a slow turn would touch, her bow is brought round in place before she stays put (`bowTurns`).
      ...round.map((h) => [this.s, this.off, h] as [number, number, number]),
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
