// (Sea 17) The salvage boat's road and its rowing, pure. Owner: Finds.
//
//   the road     from alongside her under the davit (a hand's width off her side, along her), sliding out along
//                her to clear her side, to the wreck's side and back to lie alongside her again; from there on it is
//                kept clear of every hull afloat (hers and the wreck's among them), of land, of anything built on the
//                water and of every rock drawn on it (Sea 17b: the wreck's reef, ./rocks.ts) by at least half the
//                boat's beam: wherever the boat's middle is on the road, a disc of
//                `CLEAR` round it (the boat at any heading, and half its beam of water round it) touches nothing.
//                The middle stretch is laid by the voyage's own way round (`wayRound` → `layRound`, keepoff.ts) for
//                a hull as long as it is wide (`2 × CLEAR`), the ends put off and come alongside by hand, and the
//                whole road looked along in tenth-column steps before it is taken. Null: no road is clear.
//   the rowing   the boat's middle keeps to the road; its heading follows the road's way and never turns faster
//                than `ROW.turn` (under half a turn a second); it gathers way over `ROW.gather` seconds and loses
//                it over as long at the end; the rower's stroke (`ROW.stroke` a second) surges it the whole way.
//
// Headings of hulls are the helm's degrees (0 toward −z); the boat's `yaw` is radians, bow toward (sin, cos).

import { PointWay, wayRound } from '@/empire/voyage/keepoff';
import { directionOf, headingOf, type HullBox, type Solid } from '@/empire/voyage/sailing';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import type { Rock } from './rocks';

/** The rowing boat as drawn (columns): long, beam, and the water kept round it (half its beam). */
export const BOAT = { long: 1.3, beam: 0.6, gap: 0.3 } as const;
/** How far the road keeps the boat's middle from anything: its half-diagonal and its gap. */
export const CLEAR = Math.hypot(BOAT.long / 2, BOAT.beam / 2) + BOAT.gap;
/**
 * The rowing: `pace` columns a second at the full stroke's average; `gather` seconds to gather (and lose) way;
 * `turn` the fastest the heading turns (radians a second); `stroke` strokes a second; `load` seconds alongside
 * the wreck (a crate every `crate` seconds after `first`); `lower` seconds to put her boat over the side (while
 * she loses her way: `heave` seconds after E it pulls away) and as long to take it up again once it lies alongside.
 */
export const ROW = { pace: 3.5, gather: 0.5, turn: Math.PI * 0.95, stroke: 0.55, load: 0.9, first: 0.2, crate: 0.3, lower: 0.4, heave: 0.6 } as const;

export interface P {
  x: number;
  z: number;
}

/** What the road keeps clear of: the solid columns (land, piers, quays, spans), the hulls afloat, and the rocks drawn on the water (./rocks.ts). */
export interface RoadWorld {
  solid: Solid;
  hulls: readonly HullBox[];
  rocks?: readonly Rock[];
  size?: number;
}

/** (Sea 17b) Lying alongside her: this much water between the boat and her side (a hand's width), the boat along her. */
export const HAND = 0.06;
/** How far along her the boat goes from where it lies alongside to where it is clear of her side (columns). */
export const SLIDE = 1.3;
/**
 * How far off her side it is shoved off before it rows, and hauled in from by the fall when it is back (columns): a
 * boat turning lying alongside would swing its end into her.
 */
export const STAND = 0.35;

export interface Road {
  /** From shoved off her side (`STAND` out from under the davit) to the wreck's side. */
  out: P[];
  /** From the wreck's side back to lie off her side (coming about first), to be hauled in under the davit. */
  back: P[];
  /** Where the boat lies alongside her, under the davit (`STAND` in from the first point of `out`, the last of `back`). */
  side: P;
  /** Her boat's heading lying alongside her at each end (radians). */
  putOff: number;
  /** The wreck's side the boat lies at, and the way it lies there (radians). */
  at: P;
  /** Which way is out from her side at the start (unit). */
  off: P;
}

/** How far p lies outside the rectangle (0 inside or on it). */
export function rectDistance(p: P, h: HullBox): number {
  const [fx, fz] = directionOf(h.heading);
  const dx = p.x - h.x, dz = p.z - h.z;
  const u = dx * fx + dz * fz, v = dx * fz - dz * fx;
  return Math.hypot(Math.max(0, Math.abs(u) - h.long / 2), Math.max(0, Math.abs(v) - h.beam / 2));
}

/** How much room there is round p (columns, up to `cap`): to the nearest solid column and the nearest hull. */
export function roomAt(p: P, w: RoadWorld, cap = CLEAR + 1): number {
  let best = cap;
  for (const h of w.hulls) best = Math.min(best, rectDistance(p, h));
  for (const k of w.rocks ?? []) best = Math.min(best, Math.max(0, Math.hypot(p.x - k.x, p.z - k.z) - k.r));
  const r = Math.ceil(cap);
  const x0 = Math.floor(p.x), z0 = Math.floor(p.z);
  for (let cz = z0 - r; cz <= z0 + r; cz++)
    for (let cx = x0 - r; cx <= x0 + r; cx++) {
      const d = Math.hypot(Math.max(0, Math.abs(p.x - cx - 0.5) - 0.5), Math.max(0, Math.abs(p.z - cz - 0.5) - 0.5));
      if (d < best && w.solid(cx + 0.5, cz + 0.5)) best = d;
    }
  return best;
}

/** The whole of a line of points has room for the boat, looked at every tenth of a column. */
export function roadClear(pts: readonly P[], w: RoadWorld): boolean {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!;
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.1));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) if (roomAt({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n }, w) < CLEAR - 1e-6) return false;
  }
  return pts.length > 0;
}

/** The boat's length as four discs, each this wide (radius), their middles this far along it from the boat's. */
const DISC = Math.hypot(BOAT.long / 8, BOAT.beam / 2);
const DISCS = [-0.375, -0.125, 0.125, 0.375].map((k) => k * BOAT.long);

/**
 * (Sea 17b) A line of points has room for the boat lying along `dir` (unit) at every step, and along the line's own
 * way: half its beam of water round its hull (not round its half-diagonal, as `roadClear`, where it may lie any way).
 * For the slide out along her side, where the boat lies along her and her far side's land and rocks are no matter.
 */
export function alongClear(pts: readonly P[], dir: P, w: RoadWorld): boolean {
  const need = DISC + BOAT.gap - 1e-6;
  const fits = (p: P, d: P): boolean => DISCS.every((u) => roomAt({ x: p.x + d.x * u, z: p.z + d.z * u }, w, need + 0.5) >= need);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!;
    const own = unit(b.x - a.x, b.z - a.z);
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.1));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const p = { x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n };
      if (!fits(p, dir) || !fits(p, own)) return false;
    }
  }
  return pts.length > 0;
}

/** Corners cut (Chaikin, ends kept), so the boat's middle goes round each in an arc. */
export function smooth(pts: readonly P[], times = 3): P[] {
  let out = pts.slice();
  for (let t = 0; t < times; t++) {
    if (out.length < 3) return out;
    const next: P[] = [out[0]!];
    for (let i = 0; i < out.length - 1; i++) {
      const a = out[i]!, b = out[i + 1]!;
      if (i > 0) next.push({ x: a.x * 0.75 + b.x * 0.25, z: a.z * 0.75 + b.z * 0.25 });
      if (i < out.length - 2) next.push({ x: a.x * 0.25 + b.x * 0.75, z: a.z * 0.25 + b.z * 0.75 });
    }
    next.push(out[out.length - 1]!);
    out = next;
  }
  return out;
}

const add = (p: P, d: P, k: number): P => ({ x: p.x + d.x * k, z: p.z + d.z * k });
const unit = (dx: number, dz: number): P => {
  const l = Math.hypot(dx, dz) || 1;
  return { x: dx / l, z: dz / l };
};

/** Smoothed where that stays clear, else as laid; null when not even that is clear. */
function taken(pts: P[], w: RoadWorld): P[] | null {
  const clean = pts.filter((p, i) => i === 0 || Math.hypot(p.x - pts[i - 1]!.x, p.z - pts[i - 1]!.z) > 1e-4);
  for (const k of [3, 2, 1]) {
    const s = smooth(clean, k);
    if (roadClear(s, w)) return s;
  }
  return roadClear(clean, w) ? clean : null;
}

/** A stretch from a to b: straight where that has room, else laid round what is solid (the voyage's way round, for a hull 2 × CLEAR square). */
function middle(a: P, b: P, grid: Solid, size: number, w: RoadWorld): P[] | null {
  if (roadClear([a, b], w)) return [a, b];
  const way = wayRound({ x: a.x, z: a.z, heading: headingOf(b.x - a.x, b.z - a.z) }, b, grid, CLEAR * 2, CLEAR * 2, size);
  if (way.walled) return null;
  return way.points;
}

/**
 * The road from her (`her`, lying hove to) to the wreck's hull (`wreck`) and back. `w.hulls` holds every hull afloat,
 * hers and the wreck's among them; `w.solid` is land and what is built on the water (not the wreck's keep-off ring).
 */
export function layRoad(her: HullBox, wreck: HullBox, w: RoadWorld): Road | null {
  const size = w.size ?? EMPIRE_SIZE;
  const grid = gridOf(w);
  const [hf, hz] = directionOf(her.heading);
  const [wf, wz] = directionOf(wreck.heading);
  const herSide = (s: number): P => ({ x: -hz * s, z: hf * s });
  const wreckSide = (s: number): P => ({ x: -wz * s, z: wf * s });
  const off = her.beam / 2 + CLEAR + 0.05, offW = wreck.beam / 2 + CLEAR + 0.05;
  const dist = (p: P, q: P): number => Math.hypot(p.x - q.x, p.z - q.z);
  const lengthOf = (q: readonly P[]): number => q.reduce((n, p, k) => (k ? n + dist(p, q[k - 1]!) : 0), 0);
  const fwd = { x: hf, z: hz };
  // (Sea 17b) Alongside her: under the davit, a hand's width off her side, within her length. From there it slides
  // out along her to where it is clear of her (`a.at`), toward the wreck's end of her; the slide is looked along with
  // her own hull left out (the boat is meant to be close to her there), never closer to her than it lies alongside.
  const inside = her.beam / 2 + BOAT.beam / 2 + HAND;
  const uMost = Math.max(0, her.long / 2 - BOAT.long / 2 - 0.15);
  const notHer = (h: HullBox): boolean => Math.abs(h.x - her.x) > 1e-3 || Math.abs(h.z - her.z) > 1e-3;
  const wSide: RoadWorld = { ...w, hulls: w.hulls.filter(notHer) };
  const slideClear = (pts: readonly P[], along: number): boolean => {
    if (!alongClear(pts, { x: hf * along, z: hz * along }, wSide)) return false;
    for (let i = 1; i < pts.length; i++)
      for (let k = 0; k <= 10; k++) {
        const a = pts[i - 1]!, b = pts[i]!;
        if (rectDistance({ x: a.x + ((b.x - a.x) * k) / 10, z: a.z + ((b.z - a.z) * k) / 10 }, her) < BOAT.beam / 2 + HAND - 1e-6) return false;
      }
    return true;
  };
  // Where it lies at the wreck (its two sides, amidships or toward either end, or off its bow or its stern, each in
  // close or a little further out where its rocks stand off it): each with the way out from there.
  const ends: { n: P; at: P }[] = [];
  for (const more of [0, 0.5, 1.0, 1.6, 2.2]) {
    for (const s of [1, -1]) for (const u of [0, -1.2, 1.2]) ends.push({ n: wreckSide(s), at: add(add(wreck, wreckSide(s), offW + more), { x: wf, z: wz }, u) });
    for (const s of [1, -1]) ends.push({ n: { x: wf * s, z: wz * s }, at: add(wreck, { x: wf * s, z: wz * s }, wreck.long / 2 + CLEAR + 0.05 + more) });
  }
  // Where she puts off: her two sides, the davit a little toward the far end of her from the wreck (it slides
  // toward the wreck), amidships, or toward the near end; where a rock crowds those, as far toward either end of her
  // as the boat fits alongside.
  type Start = { n: P; at: P; side: P; along: number };
  const pairs: { a: Start; b: { n: P; at: P }; d: number; end: boolean }[] = [];
  for (const b of ends) {
    if (roomAt(b.at, w) < CLEAR) continue;
    const along = hf * (b.at.x - her.x) + hz * (b.at.z - her.z) >= 0 ? 1 : -1;
    for (const sd of [1, -1])
      for (const k of [-0.45, 0, 0.45, 1, -1]) {
        const u = Math.max(-uMost, Math.min(uMost, k * along));
        const side = add(add(her, herSide(sd), inside), fwd, u);
        const at = add(add(her, herSide(sd), off), fwd, u + SLIDE * along);
        if (roomAt(at, w) < CLEAR) continue;
        pairs.push({ a: { n: herSide(sd), at, side, along }, b, d: dist(at, b.at), end: Math.abs(k) === 1 });
      }
  }
  // (Her ends only where nothing nearer her middle has a road: her hull narrows there, the boat lies off it.)
  pairs.sort((p, q) => Number(p.end) - Number(q.end) || p.d - q.d);
  let best: { a: Start; b: { n: P; at: P }; a1: P; out: P[]; len: number; along: number } | null = null;
  for (const { a, b, d, end } of pairs) {
    if (best && (end || d >= best.len)) break;
    // Put off from her side at a slant toward the wreck, along her length; come in to the wreck's side square.
    const along = a.along;
    // (The slant first; where a ship or a pier lies close off her side, straight out, or further along her.)
    const a1 = [[0.9, 0.7], [0.9, 0], [0.5, 1.2]].map(([o, u]) => add(add(a.at, a.n, o!), fwd, u! * along)).find((q) => roadClear([a.at, q], w));
    const b1 = add(b.at, b.n, 1.0);
    if (!a1 || !slideClear([a.side, a.at], along) || !roadClear([b1, b.at], w)) continue;
    const mid = middle(a1, b1, grid, size, w);
    if (!mid) continue;
    const rest = taken([a.at, a1, ...mid, b1, b.at], w);
    if (!rest) continue;
    const out = [add(a.side, a.n, STAND), ...rest];
    const len = lengthOf(out);
    if (!best || len < best.len) best = { a, b, a1, out, len, along };
    // Near enough to the straight line: no other pair will do much better.
    if (len <= d * 1.3 + 2) break;
  }
  if (!best) return null;
  const { a, b, a1, out, along } = best;
  // Coming about at the wreck: ahead and out, out, then home the same way round and in alongside her.
  const last = out[out.length - 1]!, prev = out[Math.max(0, out.length - 4)]!;
  const t = unit(last.x - prev.x, last.z - prev.z);
  const l1 = add(add(b.at, t, 0.9), b.n, 0.9), l2 = add(b.at, b.n, 1.9);
  let back: P[] | null = null;
  if (roadClear([b.at, l1, l2], w)) {
    const home = middle(l2, a1, grid, size, w);
    const way = home ? taken([b.at, l1, l2, ...home, a1, a.at], w) : null;
    if (way) back = [...way, add(a.side, a.n, STAND)];
  }
  if (back && lengthOf(back) > lengthOf(out) * 1.6 + 3) back = null;
  back ??= out.slice().reverse();
  return { out, back, side: a.side, putOff: Math.atan2(hf * along, hz * along), at: b.at, off: a.n };
}

const grids = new WeakMap<RoadWorld, Solid>();
function gridOf(w: RoadWorld): Solid {
  let g = grids.get(w);
  if (!g) {
    // Every column a hull's rectangle reaches is solid to the way round (as keepoff's `withHulls`, kept here so the
    // ring of a wreck's own keep-off, left out of `w.solid`, is not put back).
    const cols = new Set<number>();
    // (Sea 17b) Every column a drawn rock reaches into, as land is.
    for (const k of w.rocks ?? [])
      for (let cz = Math.floor(k.z - k.r); cz <= Math.floor(k.z + k.r); cz++)
        for (let cx = Math.floor(k.x - k.r); cx <= Math.floor(k.x + k.r); cx++)
          if (Math.hypot(Math.max(0, Math.abs(k.x - cx - 0.5) - 0.5), Math.max(0, Math.abs(k.z - cz - 0.5) - 0.5)) < k.r) cols.add(cx * 65536 + cz);
    for (const h of w.hulls) {
      const r = Math.hypot(h.long, h.beam) / 2;
      for (let cz = Math.floor(h.z - r); cz <= Math.floor(h.z + r); cz++)
        for (let cx = Math.floor(h.x - r); cx <= Math.floor(h.x + r); cx++) if (rectDistance({ x: cx + 0.5, z: cz + 0.5 }, h) < 0.5) cols.add(cx * 65536 + cz);
    }
    g = (x, z) => w.solid(x, z) || cols.has(Math.floor(x) * 65536 + Math.floor(z));
    grids.set(w, g);
  }
  return g;
}

// ─────────────────────────────────────────────────────────────── the rowing ──

/** The boat on a stretch of road: how far along, its way, its heading and its turning. */
export interface Rowing {
  way: PointWay;
  s: number;
  v: number;
  yaw: number;
  rate: number;
  /** The way it lies when it comes to rest (radians), or null: the road's own. */
  endYaw: number | null;
}

/** The stroke's surge at a time (seconds since the boat put off): 0.6 to 1.4 of the pace, one stroke throughout. */
export function surge(t: number): number {
  return 0.6 + 0.8 * Math.max(0, Math.sin(t * ROW.stroke * Math.PI * 2));
}

export function rowingOn(pts: readonly P[], yaw: number, endYaw: number | null = null, v = 0): Rowing {
  return { way: new PointWay(pts), s: 0, v, yaw, rate: 0, endYaw };
}

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** One step of the rowing (`t` seconds since she put off, for the stroke). True when the boat has come to rest. */
export function rowOn(r: Rowing, dt: number, t: number): boolean {
  const len = r.way.length;
  const left = len - r.s;
  const here = r.way.at(r.s);
  const ahead = r.way.at(Math.min(len, r.s + 0.35));
  let want = Math.hypot(ahead.x - here.x, ahead.z - here.z) > 1e-3 ? Math.atan2(ahead.x - here.x, ahead.z - here.z) : r.yaw;
  if (r.endYaw !== null && left < 1.2) {
    // Coming alongside: round to lie along her (whichever of her two ways is nearer).
    const e = Math.abs(wrap(r.endYaw - r.yaw)) <= Math.PI / 2 ? r.endYaw : r.endYaw + Math.PI;
    const k = 1 - left / 1.2;
    want = r.yaw + wrap(want - r.yaw) * (1 - k) + wrap(e - r.yaw) * k;
  }
  const err = wrap(want - r.yaw);
  const wantRate = Math.max(-ROW.turn, Math.min(ROW.turn, err * 5));
  const dr = wantRate - r.rate, most = ROW.turn * 6 * dt;
  r.rate += Math.max(-most, Math.min(most, dr));
  r.yaw = wrap(r.yaw + r.rate * dt);
  const a = ROW.pace / ROW.gather;
  const square = Math.max(0, Math.cos(wrap(want - r.yaw)));
  const target = Math.min(ROW.pace * surge(t) * (0.4 + 0.6 * square * square), Math.sqrt(2 * a * 1.15 * Math.max(0, left)));
  r.v += Math.max(-a * dt * 1.6, Math.min(a * dt, target - r.v));
  if (left < 0.02 && r.v < 0.05) {
    r.s = len;
    r.v = 0;
    return true;
  }
  r.s = Math.min(len, r.s + Math.max(0, r.v) * dt);
  if (r.s >= len - 1e-6 && left < 0.02) r.v = 0;
  return r.s >= len && r.v <= 1e-3;
}

/** (Sea 17b) Come alongside: at rest at the road's end, lying along her under the davit (only then is it taken up and paid). */
export function alongside(r: Rowing): boolean {
  return r.s >= r.way.length - 1e-6 && r.v <= 1e-3;
}

/** Where the boat lies on its road now. */
export function rowPose(r: Rowing): { x: number; z: number; yaw: number } {
  const p = r.way.at(r.s);
  return { x: p.x, z: p.z, yaw: r.yaw };
}

/** The wreck's hull as the road keeps off it: drawn about 4.4 long and 1.5 wide, its bow at `yaw` (radians). */
export function wreckHull(x: number, z: number, yaw: number): HullBox {
  return { x, z, heading: headingOf(Math.sin(yaw), Math.cos(yaw)), long: 4.4, beam: 1.5 };
}
