// A foe's helmsman (Fighting 16, out of Fighting 15's Grey Court navy): how a ship its own rules sail (`moves: 'drift'`)
// keeps to the water. Pure. The Grey Court's warships (./grey-navy) and the Red Sails' brigs (./red-pair) both steer
// by it.
//
//   wet / fits   the chart's sea (the craft's, `craftSea`): a point on water; a whole hull of a kind on water there
//   openNear     open water (no land within r) nearest a point, within 40 columns: where a route's point is laid
//   steer        toward a heading round land and every hull on the water (`sailClear`, ../../../../empire/lights/
//                fighting/hulls.ts), `room` kept off each, or no nearer than now
//   sailTo       toward a point: full pace till near, then easing in; (Fighting 47) round the land by a way found over the
//                sea where the straight one is shut (./way-round.ts)
//
// Its way each tick (`ways`, columns a second: the drawing's wake and sails) is kept here, not saved.

import type { Ctx } from '@/empire/lights/shared/context';
import { paceOf } from '@/empire/lights/fighting/foes';
import { sailClear } from '@/empire/lights/fighting/hulls';
import { directionOf, headingOf, type HullBox } from '@/empire/voyage/sailing';
import { craftSea } from '@/empire/voyage/solid';
import { WaysRound } from './way-round';

/** (Fighting 29) The one of these ships nearest a spot. */
export function nearestTo<T extends { x: number; z: number }>(ships: readonly T[], at: { x: number; z: number }): T | null {
  let best: T | null = null, d = Infinity;
  for (const o of ships) {
    const dd = Math.hypot(o.x - at.x, o.z - at.z);
    if (dd < d) [best, d] = [o, dd];
  }
  return best;
}

/**
 * (Fighting 29) The heading from a ship to its station `at` round her: straight, or, where that way runs in close by her
 * (nearer than `stand` less 3), round her at that distance the short way about.
 */
export function aroundHer(sh: { x: number; z: number }, her: { x: number; z: number }, at: { x: number; z: number }, stand: number): number {
  const straight = headingOf(at.x - sh.x, at.z - sh.z);
  const dx = at.x - sh.x, dz = at.z - sh.z, len = Math.hypot(dx, dz) || 1;
  const k = Math.max(0, Math.min(1, ((her.x - sh.x) * dx + (her.z - sh.z) * dz) / (len * len)));
  if (Math.hypot(sh.x + dx * k - her.x, sh.z + dz * k - her.z) >= stand - 3 || k <= 0) return straight;
  const mine = Math.atan2(sh.x - her.x, sh.z - her.z), to = Math.atan2(at.x - her.x, at.z - her.z);
  const by = Math.atan2(Math.sin(to - mine), Math.cos(to - mine)), a = mine + Math.sign(by || 1) * Math.min(0.5, Math.abs(by));
  return headingOf(her.x + Math.sin(a) * stand - sh.x, her.z + Math.cos(a) * stand - sh.z);
}

/** The places of a hull that must lie on water, in parts of its length and beam; (Fighting 47) a long one's no farther apart than 2.5 columns. */
const ALONG = [-0.5, -0.25, 0, 0.25, 0.5] as const;
const alongOf = (long: number): readonly number[] => {
  const n = Math.ceil(long / 2.5);
  return n <= 4 ? ALONG : Array.from({ length: n + 1 }, (_, i) => i / n - 0.5);
};
const ACROSS = [-0.5, 0, 0.5] as const;

/** A ship the helmsman steers: its kind, where it lies and its bow (moved in place). */
export interface Steered<K extends string> {
  kind: K;
  x: number;
  z: number;
  heading: number;
}

export interface Helmsman<K extends string> {
  /** The chart's sea is known (the world is in). */
  known(): boolean;
  wet(x: number, z: number): boolean;
  /** `keel`: the share of its length that must lie on water (Fighting 55: a great ship in a narrow canal swings its bow over the bank). */
  fits(kind: K, x: number, z: number, h: number, keel?: number): boolean;
  openNear(x: number, z: number, r?: number): { x: number; z: number } | null;
  boxOf(sh: Steered<K>, x?: number, z?: number, heading?: number): HullBox;
  steer(id: string, sh: Steered<K>, want: number, pace: number, turn: number, dt: number, keel?: number): void;
  sailTo(id: string, sh: Steered<K>, to: { x: number; z: number }, pace: number, turn: number, dt: number): number;
  /** Each ship's way this tick (columns a second). */
  readonly ways: Map<string, number>;
}

/**
 * A helmsman on this context: `dims` each kind's hull (length, beam), `room` the water kept between hulls (edge to edge).
 * `foeId`: (Sea 29) a ship's id as it is claimed among the foes (torn sails are kept by that, and what it is among the hulls).
 */
export function helmsman<K extends string>(ctx: Ctx, dims: Record<K, { long: number; beam: number }>, room: number, foeId: (id: string) => string = (id) => id): Helmsman<K> {
  const ways = new Map<string, number>(), round = new WaysRound();
  const sea = (): ((x: number, z: number) => boolean) | null => craftSea(ctx.isWater, ctx.world);
  const wet = (x: number, z: number): boolean => {
    const w = sea();
    return !!w && w(Math.floor(x), Math.floor(z));
  };
  const boxOf = (sh: Steered<K>, x = sh.x, z = sh.z, heading = sh.heading): HullBox => ({ x, z, heading, long: dims[sh.kind].long, beam: dims[sh.kind].beam });
  const fits = (kind: K, x: number, z: number, h: number, keel = 1): boolean => {
    const { beam } = dims[kind], long = dims[kind].long * keel, w = sea();
    if (!w) return false;
    const [fx, fz] = directionOf(h);
    for (const a of alongOf(long))
      for (const b of ACROSS) if (!w(Math.floor(x + fx * a * long - fz * b * beam), Math.floor(z + fz * a * long + fx * b * beam))) return false;
    return true;
  };
  const openNear = (x: number, z: number, r = 5): { x: number; z: number } | null => {
    const open = (px: number, pz: number): boolean => {
      for (let dz = -r; dz <= r; dz += 1) for (let dx = -r; dx <= r; dx += 1) if (dx * dx + dz * dz <= r * r && !wet(px + dx, pz + dz)) return false;
      return true;
    };
    for (let d = 0; d <= 40; d += 2) {
      const n = d ? Math.ceil((d * Math.PI) / 2) : 1;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const px = Math.floor(x + d * Math.cos(a)) + 0.5, pz = Math.floor(z + d * Math.sin(a)) + 0.5;
        if (open(px, pz)) return { x: px, z: pz };
      }
    }
    return null;
  };
  // (Sea 37) The way every raider sails (`sailClear`, src/empire/lights/fighting/hulls.ts): round land and every hull on
  // the water (hers at the helm, moored and on routes, a trader, a caller, its mates), never into one.
  const steer = (id: string, sh: Steered<K>, want: number, pace0: number, turn: number, dt: number, keel = 1): void => {
    // (Sea 29) Her chain shot tore its sails: it sails slower for a while.
    const pace = pace0 * paceOf(ctx, foeId(id));
    const at = sailClear(ctx, { what: `foe:${foeId(id)}`, me: boxOf(sh), want, pace, turn, dt, room, fits: (x, z, h) => fits(sh.kind, x, z, h, keel) });
    Object.assign(sh, { x: at.x, z: at.z, heading: at.heading });
    ways.set(id, at.way);
  };
  const sailTo = (id: string, sh: Steered<K>, to: { x: number; z: number }, pace: number, turn: number, dt: number): number => {
    const d = Math.hypot(to.x - sh.x, to.z - sh.z);
    if (d < 0.6) {
      ways.set(id, 0);
      return d;
    }
    const w = sea(), at = w && d > 8 ? round.toward(id, w, sh, to, dims[sh.kind].beam, ctx.s.played) : to;
    steer(id, sh, headingOf(at.x - sh.x, at.z - sh.z), Math.min(pace, 0.4 + d * 0.6), turn, dt);
    return d;
  };
  return { known: () => !!sea(), wet, fits, openNear, boxOf, steer, sailTo, ways };
}
