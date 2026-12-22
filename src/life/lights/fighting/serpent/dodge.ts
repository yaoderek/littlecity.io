// (Fighting 24) Can she still get out of it? Pure. Asked by the serpent's rules before every attack (an attack she could
// not sail out of is never made), and by the tests with the game's own sailing.
//
// Her ship is sailed forward a few seconds as her helm sails her (her kind's speed and turn, ../../sea tuning CRAFT),
// first as she goes now for DODGE.react seconds, then with one plain order held: hard over either way under sail, sail
// straight on, or hold back. If one of them keeps her clear, it is fair.

import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { directionOf, drawnHullOf, HELM } from '@/empire/voyage/sailing';

export const DODGE = {
  /** Seconds before her hand answers the sign. */
  react: 0.5,
  step: 0.1,
  /** Her hull as an attack meets it: its middle line, this share of its half length either way. */
  hull: 0.6,
} as const;

export interface Sailing {
  x: number;
  z: number;
  heading: number;
  /** Columns a second along her bow. */
  v: number;
}

/** One order held at her helm: her rudder (−1 to 1), and her sail (1 on, 0 let go, −1 held back). */
export interface Order {
  steer: number;
  sail: number;
}
const ORDERS: readonly Order[] = [
  { steer: 1, sail: 1 },
  { steer: -1, sail: 1 },
  { steer: 0, sail: 1 },
  { steer: 0, sail: -1 },
];

/** Her sailed `dt` on under an order, in place. */
export function sailOn(s: Sailing, kind: CraftKind, o: Readonly<Order>, dt: number): void {
  const { top, turn } = CRAFT[kind];
  const least = (turn * HELM.minTurn) / HELM.turn;
  s.heading -= o.steer * (least + (turn - least) * Math.min(1, Math.abs(s.v) / top)) * dt;
  // (A long straight run carries her past her top speed: she keeps it, easing back to it.)
  if (o.sail > 0) s.v += (Math.max(top, 0) - s.v) * Math.min(1, dt * (s.v > top ? 1 / 1.5 : HELM.accel));
  else if (o.sail < 0) s.v += (-HELM.back * top - s.v) * Math.min(1, dt * HELM.slow);
  const [fx, fz] = directionOf(s.heading);
  s.x += fx * s.v * dt;
  s.z += fz * s.v * dt;
}

/** The least distance from (x, z) to her hull's middle line as an attack meets it. */
export function hullFrom(kind: string, x: number, z: number, heading: number, px: number, pz: number): number {
  const half = (drawnHullOf(kind as CraftKind)[0] / 2) * DODGE.hull;
  const [fx, fz] = directionOf(heading);
  const along = Math.max(-half, Math.min(half, (px - x) * fx + (pz - z) * fz));
  return Math.hypot(px - x - fx * along, pz - z - fz * along);
}

/** How many plain orders keep her clear of `hits(t, her)` (asked each step, `t` seconds from now) for `seconds`. */
export function waysOut(from: Readonly<Sailing>, kind: CraftKind, seconds: number, hits: (t: number, s: Readonly<Sailing>) => boolean): number {
  const s = { ...from };
  let n = 0;
  for (const o of ORDERS) {
    Object.assign(s, from);
    let hit = false;
    for (let t = 0; t < seconds && !hit; t += DODGE.step) {
      sailOn(s, kind, t < DODGE.react ? { steer: 0, sail: s.v > 0.3 ? 1 : 0 } : o, DODGE.step);
      hit = hits(t + DODGE.step, s);
    }
    if (!hit) n++;
  }
  return n;
}

/** Her rudder for a point: over toward it. */
function rudder(s: Readonly<Sailing>, x: number, z: number): number {
  const want = (Math.atan2(-(x - s.x), -(z - s.z)) * 180) / Math.PI;
  const off = ((((want - s.heading) % 360) + 540) % 360) - 180;
  return Math.max(-1, Math.min(1, -off / 12));
}

/** The plain answer: she turns to sail along (ux, uz), and nothing `hits` her within `seconds`. */
export function clears(from: Readonly<Sailing>, kind: CraftKind, ux: number, uz: number, seconds: number, hits: (t: number, s: Readonly<Sailing>) => boolean): boolean {
  const s = { ...from };
  for (let t = 0; t < seconds; t += DODGE.step) {
    sailOn(s, kind, t < DODGE.react ? { steer: 0, sail: s.v > 0.3 ? 1 : 0 } : { steer: rudder(s, s.x + ux, s.z + uz), sail: 1 }, DODGE.step);
    if (hits(t + DODGE.step, s)) return false;
  }
  return true;
}

/** She steers for a point (a gap's middle and out past it) and is `out(her)` within `seconds`: seconds it took, or null. */
export function sailTo(from: Readonly<Sailing>, kind: CraftKind, to: { x: number; z: number }, seconds: number, out: (t: number, s: Readonly<Sailing>) => boolean): number | null {
  const s = { ...from };
  for (let t = 0; t < seconds; t += DODGE.step) {
    const steer = t < DODGE.react ? 0 : rudder(s, to.x, to.z);
    sailOn(s, kind, { steer, sail: 1 }, DODGE.step);
    if (out(t + DODGE.step, s)) return t + DODGE.step;
  }
  return null;
}
