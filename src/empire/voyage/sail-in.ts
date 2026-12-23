// (Sea 37, Derek 2026-12-22: "First it escapes and then teleports the ship to the dock, which is not right at all")
// Mooring by sailing in, pure. Owner: Voyage (./voyage.ts `moor` runs it).
//
// From where she is, as she is going, to lying alongside: one movement, worked out whole before it begins.
//
//   the line     a curve from her place, along her bow while she has way on, that ends sliding in on the pier's side
//                (`LINES`: how long she holds her way, how flat she comes in); her hull clear of land, docks and every
//                other hull at every step of it, or it is not taken
//   along it     she keeps the way she has, eases to a mooring pace and off again to nothing at the pier; her bow
//                follows the line and comes round to the pier's as she closes, no quicker than she can turn. So no
//                step is longer than her speed, and the first has the speed she came with
//   which        of the ways that are clear, the shortest in time with the least drifting sideways away from the pier
//
// Nothing here is a clock: `stepSailIn(…, dt)` moves her on.

import { hyp } from '@/core/hyp';
import { deepestIn, directionOf, headingOf, turnFrom, type HullBox, type Solid } from './sailing';
import { depthIn, SOLID_TOL } from './solid';
import type { Pose } from './alongside';

export const SAIL_IN = {
  /** Columns a second on the way in at most (or her own top, or the way she came with, dying off). */
  pace: 2.3,
  /** Columns a second, each second: gathering way, and losing it (more when she comes in fast). */
  gather: 1.6,
  lose: 1.5,
  loseFast: 3.2,
  /** How hard she may be swung round a bend (columns a second, each second, across her way). */
  bend: 1.8,
  /** Her last touch on the pier (columns a second). */
  touch: 0.16,
  /** Degrees a second, each second, her turn gathers and dies. */
  swing: 130,
  /** No step changes her way (its pace and where it points) by more than this (columns a second). */
  leap: 0.24,
  /** Seconds she waits for a hull lying across her way before she looks for another way. */
  wait: 1.2,
  /** The step a way is worked out in (seconds). */
  dt: 1 / 30,
  /** No way in takes longer (seconds). */
  most: 11,
} as const;

/** The lines tried: how far she holds on, how long the slide in, how flat (1 along the pier, 0 square on to it). */
const LINES: readonly (readonly [hold: number, slide: number, flat: number])[] = [
  [0.4, 0.45, 0.8], [0.4, 0.3, 0.5], [0.25, 0.6, 0.9], [0.6, 0.45, 0.8], [0.25, 0.3, 0], [0.6, 0.3, 0.3], [0.12, 0.8, 0.9], [0.9, 0.4, 0.6],
];

/** Where she may lie: her pose, and the way out from the pier there. */
export interface Lie {
  place: Pose;
  out: readonly [number, number];
}

/** A way in: where she is every `SAIL_IN.dt` seconds, the last her place. */
export interface SailIn {
  poses: readonly Pose[];
  /** Where she was as it began. */
  from: Pose;
  place: Pose;
  /** Seconds along it, and how fast that runs now (1; less while a hull lies across her way). */
  t: number;
  run: number;
  held: number;
}

export interface Hand {
  hull: readonly [long: number, beam: number];
  /** Her top speed and turn (./../lights/sea/tuning.ts CRAFT). */
  top: number;
  turn: number;
}

const N = 48;

// (Platform 33) The line and the way tried now, written over by the next: a look for a way in tries hundreds, every few
// frames while she is by a pier, and each made its own lists and some hundred poses (3.5 MB a frame at sea).
/** The line: its points, columns along to each, the most way she may have on there for the bends from there on, and the heading of the stretch up to it (NaN: not asked yet). */
const LX = new Float64Array(N + 1), LZ = new Float64Array(N + 1), LS = new Float64Array(N + 1), LV = new Float64Array(N + 1), LH = new Float64Array(N + 1);
/** The way: her pose at each step, and how many. */
const STEPS = Math.ceil(SAIL_IN.most / SAIL_IN.dt) + 4;
const PX = new Float64Array(STEPS), PZ = new Float64Array(STEPS), PH = new Float64Array(STEPS);
let steps = 0;

function lineOf(a: Pose, dax: number, daz: number, la: number, b: Pose, dbx: number, dbz: number, lb: number): void {
  const x1 = a.x + dax * la, z1 = a.z + daz * la, x2 = b.x - dbx * lb, z2 = b.z - dbz * lb;
  for (let k = 0; k <= N; k++) {
    const u = k / N, w = 1 - u;
    const c0 = w * w * w, c1 = 3 * w * w * u, c2 = 3 * w * u * u, c3 = u * u * u;
    LX[k] = c0 * a.x + c1 * x1 + c2 * x2 + c3 * b.x;
    LZ[k] = c0 * a.z + c1 * z1 + c2 * z2 + c3 * b.z;
    LS[k] = k ? LS[k - 1]! + hyp(LX[k]! - LX[k - 1]!, LZ[k]! - LZ[k - 1]!) : 0;
  }
  LV[N] = Infinity;
  for (let k = N - 1; k > 0; k--) {
    const ax = LX[k]! - LX[k - 1]!, az = LZ[k]! - LZ[k - 1]!, bx = LX[k + 1]! - LX[k]!, bz = LZ[k + 1]! - LZ[k]!;
    const by = Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz)), on = (LS[k + 1]! - LS[k - 1]!) / 2;
    const here = Math.sqrt((SAIL_IN.bend * on) / Math.max(1e-6, by));
    LV[k] = Math.min(here, Math.sqrt(LV[k + 1]! ** 2 + 2 * SAIL_IN.lose * (LS[k + 1]! - LS[k]!)));
  }
  LV[0] = LV[1]!;
  LH.fill(NaN);
}

const smooth = (a: number, b: number, v: number): number => {
  const k = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const turned = (h: number, d: number): number => (((h + d) % 360) + 360) % 360;

/**
 * Her poses along the line, step by step (PX, PZ, PH, `steps`), and what the way costs: its seconds, and its drifting.
 * NaN: she never comes to lie there as she should, or it costs as much as `under` before she does.
 */
function sailed(her: Pose & { speed: number }, place: Pose, hand: Hand, follow: number, under: number): number {
  const dt = SAIL_IN.dt, len = LS[N]!;
  const pace = Math.min(SAIL_IN.pace, hand.top);
  steps = 0;
  let s = 0, k = 1, v = Math.max(0, Math.abs(her.speed)), h = her.heading, w = 0, drift = 0;
  const most = Math.max(30, hand.turn * 1.25);
  const r = (her.heading * Math.PI) / 180;
  let vx = -Math.sin(r) * her.speed, vz = -Math.cos(r) * her.speed, px = her.x, pz = her.z;
  for (let t = 0; t < SAIL_IN.most; t += dt) {
    const left = len - s;
    while (k < N && LS[k]! < s) k++;
    // Her bow along the line, and round to the pier's as she closes.
    const near = 1 - smooth(1.2, 1.2 + follow, left);
    let along = LH[k]!;
    if (along !== along) along = LH[k] = headingOf(LX[k]! - LX[k - 1]!, LZ[k]! - LZ[k - 1]!);
    const want = follow <= 0 ? place.heading : turned(place.heading, turnFrom(place.heading, along) * (1 - near));
    const err = turnFrom(h, want), off = Math.abs(turnFrom(h, place.heading));
    const wTo = Math.max(-most, Math.min(most, err * 3));
    w += Math.max(-SAIL_IN.swing * dt, Math.min(SAIL_IN.swing * dt, wTo - w));
    h = turned(h, w * dt);
    // Her way: eased off so she comes to the pier at a touch, and never alongside with her bow still wide of it.
    let vTo = Math.min(pace, SAIL_IN.touch + Math.sqrt(2 * SAIL_IN.lose * 0.55 * Math.max(0, left)) * 0.95);
    if (left < 2.2) vTo *= Math.max(left < 0.5 && off > 8 ? 0 : 0.12, 1 - Math.max(0, off - 6) / 55);
    vTo = Math.min(vTo, LV[k]!);
    drift += Math.max(0, v - LV[k]! - 0.15) * dt * 12;
    if (follow > 0) vTo *= Math.max(0.3, 1 - Math.max(0, Math.abs(err) - 20) / 90);
    const lose = v > pace || v > LV[k]! ? SAIL_IN.loseFast : Math.max(SAIL_IN.lose, left < 1 ? 2.4 : 0);
    v += Math.max(-lose * dt, Math.min(SAIL_IN.gather * dt, vTo - v));
    const step = Math.min(left, Math.max(0, v) * dt);
    s += step;
    while (k < N && LS[k]! < s) k++;
    const u = Math.min(1, (s - LS[k - 1]!) / (LS[k]! - LS[k - 1]! || 1));
    const x = LX[k - 1]! + (LX[k]! - LX[k - 1]!) * u, z = LZ[k - 1]! + (LZ[k]! - LZ[k - 1]!) * u;
    if (left > 2.5) drift += step * Math.abs(Math.sin((turnFrom(h, along) * Math.PI) / 180));
    const nx = (x - px) / dt, nz = (z - pz) / dt;
    if (hyp(nx - vx, nz - vz) > SAIL_IN.leap) return NaN;
    vx = nx;
    vz = nz;
    px = x;
    pz = z;
    PX[steps] = x;
    PZ[steps] = z;
    PH[steps++] = h;
    if (steps * dt + drift * 0.8 >= under) return NaN;
    if (len - s < 0.004 && Math.abs(turnFrom(h, place.heading)) < 0.4 && Math.abs(w) < 12) {
      PX[steps] = place.x;
      PZ[steps] = place.z;
      PH[steps++] = place.heading;
      return steps * dt + drift * 0.8;
    }
  }
  return NaN;
}

/** The deepest her hull lies in what is solid or in another hull. */
const deep = (q: Pose, hull: readonly [number, number], solid: Solid, others: readonly HullBox[]): number => {
  const box = { x: q.x, z: q.z, heading: q.heading, long: hull[0], beam: hull[1] };
  return Math.max(depthIn(solid, box), deepestIn(box, others));
};

/** The way tried now is clear all along (lying in something as she begins, she may only come out of it). */
function clearAlong(hull: readonly [number, number], solid: Solid, others: readonly HullBox[], now: number): boolean {
  const box = { x: 0, z: 0, heading: 0, long: hull[0], beam: hull[1] };
  const deepAt = (k: number): number => {
    box.x = PX[k]!;
    box.z = PZ[k]!;
    box.heading = PH[k]!;
    return Math.max(depthIn(solid, box), deepestIn(box, others));
  };
  // (A hair tighter than she is held to on the way: between two steps she is where neither was looked at.)
  let was = Math.max(SOLID_TOL / 2, now);
  // (From the pier's end first: that is where most ways fail.)
  for (let k = steps - 1; k >= 0; k -= 12) if (deepAt(k) > was + 1e-9) return false;
  for (let k = 0; k < steps; k++) {
    const d = deepAt(k);
    if (d > was + 1e-9) return false;
    was = Math.max(SOLID_TOL / 2, Math.min(was, d));
  }
  return true;
}

/**
 * The way in to the first of `lies` (nearest first) she can sail to from `her`, at her speed now; null: none of them.
 * `quick`: the first way that is clear is answer enough (is there one at all?).
 */
export function planSailIn(her: Pose & { speed: number }, lies: readonly Lie[], hand: Hand, solid: Solid, others: readonly HullBox[], quick = false): SailIn | null {
  const looking = seekSailIn(her, lies, hand, solid, others, quick);
  for (;;) {
    const r = looking.next();
    if (r.done) return r.value;
  }
}

/**
 * (Platform 33) The same, a part at a time: it stops after every sixteen lines tried (a fraction of a millisecond), to be
 * gone on with. Where there is no way in at all, up to 480 are tried. `her` must not change meanwhile.
 */
export function* seekSailIn(her: Pose & { speed: number }, lies: readonly Lie[], hand: Hand, solid: Solid, others: readonly HullBox[], quick: boolean): Generator<void, SailIn | null, void> {
  const now = Math.max(SOLID_TOL, deep(her, hand.hull, solid, others));
  // As she goes; or first losing way straight ahead, to a walk or nearly still, and round from there.
  let best: { way: SailIn; cost: number } | null = null;
  for (const to of Math.abs(her.speed) > 0.5 ? [null, 0.9, 0.15] : [null]) {
    const run = to === null ? [] : slowing(her, to);
    const last = run[run.length - 1];
    if (last && !run.every((q, k) => (k % 3 && q !== last) || deep(q, hand.hull, solid, others) <= now + 1e-9)) break;
    const p = yield* planFrom(last ? { ...last, speed: Math.sign(her.speed) * to! } : her, lies, hand, solid, others, quick);
    if (!p) continue;
    const cost = p.cost + run.length * SAIL_IN.dt;
    if (!best || cost < best.cost) best = { cost, way: { poses: [...run, ...p.poses], from: { x: her.x, z: her.z, heading: her.heading }, place: p.place, t: 0, run: 1, held: 0 } };
    if (quick) break;
  }
  return best?.way ?? null;
}

/** Her way taken off straight ahead (or astern) down to `to` columns a second. */
function slowing(her: Pose & { speed: number }, to: number): Pose[] {
  const [fx, fz] = directionOf(her.heading), sign = Math.sign(her.speed);
  const out: Pose[] = [];
  let v = Math.abs(her.speed), x = her.x, z = her.z;
  while (v > to) {
    v = Math.max(to, v - SAIL_IN.loseFast * SAIL_IN.dt);
    x += fx * sign * v * SAIL_IN.dt;
    z += fz * sign * v * SAIL_IN.dt;
    out.push({ x, z, heading: her.heading });
  }
  return out;
}

function* planFrom(her: Pose & { speed: number }, lies: readonly Lie[], hand: Hand, solid: Solid, others: readonly HullBox[], quick: boolean): Generator<void, { poses: Pose[]; place: Pose; cost: number } | null, void> {
  const [fx, fz] = directionOf(her.heading);
  const now = deep(her, hand.hull, solid, others);
  const back = her.speed < -0.05;
  for (const { place, out } of lies) {
    const dx = place.x - her.x, dz = place.z - her.z, d = hyp(dx, dz);
    // Lying either way round along it: the way her bow is nearer to first.
    const turns = [place.heading, turned(place.heading, 180)].sort((a, b) => Math.abs(turnFrom(her.heading, a)) - Math.abs(turnFrom(her.heading, b)));
    let best: { poses: Pose[]; cost: number; place: Pose } | null = null;
    for (const heading of turns) {
      const at = { x: place.x, z: place.z, heading };
      const [px, pz] = directionOf(heading);
      for (const [hold, slide, flat] of LINES) {
        // With way on she holds it; lying still she goes off toward the pier, the more the wider it lies off her bow.
        const ahead = d > 1e-6 ? (dx * fx + dz * fz) / d : 1;
        const go = back ? -1 : 1, way = Math.min(1, Math.abs(her.speed) / 0.6);
        const free = Math.max(0, 0.75 - ahead) * (1 - way);
        let ax = fx * go * (1 - free) + (dx / (d || 1)) * free, az = fz * go * (1 - free) + (dz / (d || 1)) * free;
        const an = hyp(ax, az);
        if (an < 0.05) [ax, az] = [dx / (d || 1), dz / (d || 1)];
        else [ax, az] = [ax / an, az / an];
        const la = Math.max(d * hold * (0.35 + 0.65 * way), Math.abs(her.speed) * 0.7), lb = Math.max(0.5, d * slide);
        const n = hyp(flat, 1 - flat) || 1;
        lineOf(her, ax, az, la, at, (px * flat - out[0] * (1 - flat)) / n, (pz * flat - out[1] * (1 - flat)) / n, lb);
        for (const follow of back || d < 2.5 ? [0] : [3, 0]) {
          const under = best?.cost ?? Infinity, cost = sailed(her, at, hand, follow, under);
          if (!(cost < under) || !clearAlong(hand.hull, solid, others, now)) continue;
          best = { poses: Array.from({ length: steps }, (_, k) => ({ x: PX[k]!, z: PZ[k]!, heading: PH[k]! })), cost, place: at };
          if (quick) break;
        }
        if (best && quick) break;
      }
      if (best && quick) break;
      yield;
    }
    if (best) return best;
  }
  return null;
}

/** Where she is `t` seconds along her way in. */
export function sailInAt(w: SailIn, t: number): Pose {
  const f = Math.max(0, t / SAIL_IN.dt - 1), k = Math.floor(f), u = f - k;
  const last = w.poses[w.poses.length - 1]!;
  if (k >= w.poses.length - 1) return last;
  const a = t < SAIL_IN.dt ? w.from : w.poses[k]!, b = t < SAIL_IN.dt ? w.poses[0]! : w.poses[k + 1]!, e = t < SAIL_IN.dt ? t / SAIL_IN.dt : u;
  return { x: a.x + (b.x - a.x) * e, z: a.z + (b.z - a.z) * e, heading: turned(a.heading, turnFrom(a.heading, b.heading) * e) };
}

/**
 * A frame of it: `boat` moved on along her way in. 'going'; 'done': she lies in her place, still; 'held': a hull has
 * lain across her way for `SAIL_IN.wait` seconds (another way is to be found, or none).
 */
export function stepSailIn(w: SailIn, boat: Pose & { speed: number }, hull: readonly [number, number], solid: Solid, others: readonly HullBox[], dt: number): 'going' | 'done' | 'held' {
  // A hull come across her way (a second of it ahead): her way runs off her, and on again once it has passed.
  const end = w.poses.length * SAIL_IN.dt;
  const now = Math.max(SOLID_TOL, deep(boat, hull, solid, others)) + 1e-9;
  let shut = false;
  for (const on of [0.35, 0.7, 1.05]) if (deep(sailInAt(w, Math.min(end, w.t + on)), hull, solid, others) > now) shut = true;
  w.run = Math.max(0, Math.min(1, w.run + (shut ? -2.6 : 1.8) * dt));
  let t = Math.min(end, w.t + dt * w.run);
  let to = sailInAt(w, t);
  if (deep(to, hull, solid, others) > now) [t, to, w.run] = [w.t, { x: boat.x, z: boat.z, heading: boat.heading }, 0];
  boat.speed = Math.hypot(to.x - boat.x, to.z - boat.z) / Math.max(dt, 1e-6);
  [boat.x, boat.z, boat.heading, w.t] = [to.x, to.z, to.heading, t];
  if (t >= end - 1e-9) {
    boat.speed = 0;
    return 'done';
  }
  w.held = w.run <= 0.01 ? w.held + dt : 0;
  return w.held > SAIL_IN.wait ? 'held' : 'going';
}
