// A foe's helmsman (Fighting 16, out of Fighting 15's Grey Court navy): how a ship its own rules sail (`moves: 'drift'`)
// keeps to the water. Pure. The Grey Court's warships (./grey-navy) and the Red Sails' brigs (./red-pair) both steer
// by it.
//
//   wet / fits   the chart's sea (the craft's, `craftSea`): a point on water; a whole hull of a kind on water there
//   openNear     open water (no land within r) nearest a point, within 40 columns: where a route's point is laid
//   steer        toward a heading round land: the first heading near it (veering the way it last veered) with the
//                hull on water three and six columns on; turns at its rate, and makes its pace only into room (its
//                own fleet's hulls and hers kept `room` apart, or no nearer than now)
//   sailTo       toward a point: full pace till near, then easing in
//
//   others       (Fighting 27) every other hull on the water, when its rules tell them (`others`: Voyage.afloat()):
//                veered round as land is, and kept off as its own fleet's are
//
// Its way each tick (`ways`, columns a second: the drawing's wake and sails) and the side each last veered to are
// kept here, not saved.

import type { Ctx } from '@/empire/lights/shared/context';
import { paceOf, type SeenShip } from '@/empire/lights/fighting/foes';
import { directionOf, headingOf, hullGap, turnFrom, type HullBox } from '@/empire/voyage/sailing';
import { craftSea } from '@/empire/voyage/solid';
import { boxOfShip } from '../duel/duel.rules';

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
  fits(kind: K, x: number, z: number, h: number): boolean;
  openNear(x: number, z: number, r?: number): { x: number; z: number } | null;
  boxOf(sh: Steered<K>, x?: number, z?: number, heading?: number): HullBox;
  steer(id: string, sh: Steered<K>, want: number, pace: number, turn: number, dt: number, seen: readonly SeenShip[]): void;
  sailTo(id: string, sh: Steered<K>, to: { x: number; z: number }, pace: number, turn: number, dt: number, seen: readonly SeenShip[]): number;
  /** Each ship's way this tick (columns a second). */
  readonly ways: Map<string, number>;
}

/**
 * A helmsman on this context: `dims` each kind's hull (length, beam), `room` the water kept between hulls (edge to edge),
 * `fleet()` the other hulls of its own fleet afloat (by id), which it keeps clear of as it keeps clear of hers.
 */
/** `foeId`: (Sea 29) a ship's id as it is claimed among the foes (torn sails are kept by that). */
export function helmsman<K extends string>(ctx: Ctx, dims: Record<K, { long: number; beam: number }>, room: number, fleet: () => Iterable<readonly [string, Steered<K>]>, foeId: (id: string) => string = (id) => id, others: (id: string) => readonly HullBox[] = () => []): Helmsman<K> {
  const ways = new Map<string, number>();
  const veers = new Map<string, number>();
  const sea = (): ((x: number, z: number) => boolean) | null => craftSea(ctx.isWater, ctx.world);
  const wet = (x: number, z: number): boolean => {
    const w = sea();
    return !!w && w(Math.floor(x), Math.floor(z));
  };
  const boxOf = (sh: Steered<K>, x = sh.x, z = sh.z, heading = sh.heading): HullBox => ({ x, z, heading, long: dims[sh.kind].long, beam: dims[sh.kind].beam });
  const fits = (kind: K, x: number, z: number, h: number): boolean => {
    const { long, beam } = dims[kind];
    const [fx, fz] = directionOf(h);
    for (const a of [-0.5, -0.25, 0, 0.25, 0.5])
      for (const b of [-0.5, 0, 0.5]) {
        const px = x + fx * a * long - fz * b * beam, pz = z + fz * a * long + fx * b * beam;
        if (!wet(px, pz)) return false;
      }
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
  /** Room for its hull at `next` from every other hull afloat (its own fleet's, hers), or no nearer than now. */
  const roomy = (id: string, sh: Steered<K>, next: HullBox, seen: readonly SeenShip[]): boolean => {
    const now = boxOf(sh);
    const ok = (b: HullBox): boolean => {
      if (Math.abs(b.x - next.x) > 14 || Math.abs(b.z - next.z) > 14) return true;
      const g = hullGap(next, b);
      return g >= room || g >= hullGap(now, b) - 1e-9;
    };
    for (const [oid, o] of fleet()) if (oid !== id && !ok(boxOf(o))) return false;
    for (const o of seen) if (!ok(boxOfShip(o))) return false;
    for (const b of others(id)) if (!ok(b)) return false;
    return true;
  };
  /** Its hull laid there clear of every hull its rules told of (`others`). */
  const past = (id: string, sh: Steered<K>, x: number, z: number, h: number): boolean => {
    const b = boxOf(sh, x, z, h);
    return others(id).every((o) => Math.abs(o.x - x) > 14 || Math.abs(o.z - z) > 14 || hullGap(b, o) >= room);
  };
  const steer = (id: string, sh: Steered<K>, want: number, pace0: number, turn: number, dt: number, seen: readonly SeenShip[]): void => {
    // (Sea 29) Her chain shot tore its sails: it sails slower for a while.
    const pace = pace0 * paceOf(ctx, foeId(id));
    const v = veers.get(id) ?? 1;
    let go = want;
    for (const off of [0, 20, 40, 60, 90, 120, 150, 180]) {
      const hs = off === 0 ? [want] : [want + off * v, want - off * v];
      const h = hs.find((c) => {
        const [dx, dz] = directionOf(c);
        return fits(sh.kind, sh.x + dx * 3, sh.z + dz * 3, c) && fits(sh.kind, sh.x + dx * 6, sh.z + dz * 6, c) && past(id, sh, sh.x + dx * 3, sh.z + dz * 3, c) && past(id, sh, sh.x + dx * 6, sh.z + dz * 6, c);
      });
      if (h !== undefined) {
        go = (h + 360) % 360;
        if (off) veers.set(id, Math.sign(turnFrom(want, go)) || v);
        break;
      }
    }
    const t = turnFrom(sh.heading, go);
    const h = (sh.heading + Math.sign(t) * Math.min(Math.abs(t), turn * dt) + 360) % 360;
    if (fits(sh.kind, sh.x, sh.z, h) || !fits(sh.kind, sh.x, sh.z, sh.heading)) sh.heading = h;
    let way = 0;
    if (pace > 0) {
      const [dx, dz] = directionOf(sh.heading);
      const nx = sh.x + dx * pace * dt, nz = sh.z + dz * pace * dt;
      if (fits(sh.kind, nx, nz, sh.heading) && roomy(id, sh, boxOf(sh, nx, nz), seen)) {
        sh.x = nx;
        sh.z = nz;
        way = pace;
      }
    }
    ways.set(id, way);
  };
  const sailTo = (id: string, sh: Steered<K>, to: { x: number; z: number }, pace: number, turn: number, dt: number, seen: readonly SeenShip[]): number => {
    const d = Math.hypot(to.x - sh.x, to.z - sh.z);
    if (d < 0.6) {
      ways.set(id, 0);
      return d;
    }
    steer(id, sh, headingOf(to.x - sh.x, to.z - sh.z), Math.min(pace, 0.4 + d * 0.6), turn, dt, seen);
    return d;
  };
  return { known: () => !!sea(), wet, fits, openNear, boxOf, steer, sailTo, ways };
}
