// What the beasts of the sea do (Sea 36), shared: swim round land, tell the drawing what happened, lay a lane or a round
// where she will be if she sails straight on (so a turn, or taking way off, is always the answer). Pure.

import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import type { Ctx } from '@/empire/lights/shared/context';
import { directionOf } from '@/empire/voyage/sailing';
import { hullFrom, sailOn, type Sailing } from '../../../fighting/serpent/dodge';
import type { Her } from '../deck/deck.rules';
import { toward, wet, wrap, type Way } from './beast';

/** Something told to the drawing, kept a few seconds. */
export interface Told<W extends string> {
  what: W;
  /** Seconds of play. */
  at: number;
  x: number;
  z: number;
  /** Which of them. */
  i?: number;
  gold?: number;
  /** The first ever met. */
  first?: boolean;
}

/** What it has told of late (KEPT seconds). */
export class Teller<W extends string> {
  list: Told<W>[] = [];
  constructor(private ctx: Ctx) {}
  tell(what: W, x: number, z: number, more: Partial<Told<W>> = {}): void {
    this.list.push({ what, at: this.ctx.s.played, x, z, ...more });
  }
  trim(): void {
    const t = this.ctx.s.played - 6;
    if (this.list.length && this.list[0]!.at < t) this.list = this.list.filter((q) => q.at >= t);
  }
}

export interface Swimmer {
  x: number;
  z: number;
  yaw: number;
  v: number;
}
/** Swum toward a point at `v` columns a second, turning at most `turns` radians a second, never on land; `may`: nor where this says no. */
export function swim(ctx: Ctx, f: Swimmer, tx: number, tz: number, v: number, turns: number, dt: number, may?: (x: number, z: number, yaw: number) => boolean): void {
  const most = turns * dt;
  f.yaw = wrap(f.yaw + Math.max(-most, Math.min(most, wrap(Math.atan2(tx - f.x, tz - f.z) - f.yaw))));
  f.v = toward(f.v, v, 3.5, dt);
  for (const off of [0, 0.6, -0.6, 1.4, -1.4, 2.4, -2.4]) {
    const a = f.yaw + off, nx = f.x + Math.sin(a) * f.v * dt, nz = f.z + Math.cos(a) * f.v * dt;
    if (!wet(ctx, nx + Math.sin(a), nz + Math.cos(a), 0)) continue;
    const yaw = off ? wrap(f.yaw + Math.sign(off) * Math.min(Math.abs(off), most * 2)) : f.yaw;
    if (may && !may(nx, nz, yaw)) continue;
    f.yaw = yaw;
    [f.x, f.z] = [nx, nz];
    return;
  }
}

/** Where she is as she sails straight on, `until(t, there)` first holds (8 s at most). */
export function sailsTo(her: Readonly<Her>, way: Readonly<Way>, until: (t: number, at: Readonly<{ x: number; z: number }>) => boolean): Sailing {
  const [fx, fz] = directionOf(her.heading), kind = her.kind as CraftKind;
  const at: Sailing = { x: her.x, z: her.z, heading: her.heading, v: way.x * fx + way.z * fz };
  // (At her full pace or past it she keeps it; else she is gathering way, or lying still.)
  const sail = at.v > 0.3 ? 1 : 0, full = at.v >= CRAFT[kind].top * 0.97;
  for (let t = 0; t < 8 && !until(t, at); t += 0.1) {
    if (full) [at.x, at.z] = [at.x + fx * at.v * 0.1, at.z + fz * at.v * 0.1];
    else sailOn(at, kind, { steer: 0, sail }, 0.1);
  }
  return at;
}

export interface Lane {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  struck: boolean;
}
/** A lane from `f` through where she will be `sign` seconds on, run at `v`, `past` columns past her; null: land in it, or she is upon it. */
export function laneTo(ctx: Ctx, f: Readonly<{ x: number; z: number }>, her: Readonly<Her>, way: Readonly<Way>, sign: number, v: number, past: number): Lane | null {
  const at = sailsTo(her, way, (t, p) => t >= sign + Math.hypot(p.x - f.x, p.z - f.z) / v);
  const dx = at.x - f.x, dz = at.z - f.z, d = Math.hypot(dx, dz);
  if (d < 2.6) return null;
  const long = d + past, ux = dx / d, uz = dz / d;
  for (let q = 0; q <= long; q += 1) if (!wet(ctx, f.x + ux * q, f.z + uz * q, 0)) return null;
  return { x0: f.x, z0: f.z, x1: f.x + ux * long, z1: f.z + uz * long, struck: false };
}
/** `f` run on down its lane to `t` seconds at `v` (from `t − dt`): 'struck' the moment it meets her hull, 'over' at its end. */
export function runLane(l: Lane, f: Swimmer, her: Readonly<Her>, v: number, t: number, dt: number, wide: number): 'on' | 'struck' | 'over' {
  const long = Math.hypot(l.x1 - l.x0, l.z1 - l.z0), ux = (l.x1 - l.x0) / long, uz = (l.z1 - l.z0) / long, q1 = Math.min(long, v * t);
  f.v = v;
  for (let q = Math.max(0, q1 - v * dt); q <= q1 + 1e-6; q += 0.3) {
    if (hullFrom(her.kind, her.x, her.z, her.heading, l.x0 + ux * q, l.z0 + uz * q) >= wide) continue;
    l.struck = true;
    [f.x, f.z] = [l.x0 + ux * q, l.z0 + uz * q];
    return 'struck';
  }
  [f.x, f.z] = [l.x0 + ux * q1, l.z0 + uz * q1];
  return q1 >= long ? 'over' : 'on';
}

/** A thing thrown: from (x0, z0), down in the round (x, z, r) after `T` seconds, its sign drawn all the while. */
export interface Lob {
  x0: number;
  z0: number;
  x: number;
  z: number;
  r: number;
  t: number;
  T: number;
  /** Seconds of it still in the thrower's hands (its sign drawn already). */
  hold: number;
}
/** Laid where she will be if she sails straight on. */
export function lobAt(from: Readonly<{ x: number; z: number }>, her: Readonly<Her>, way: Readonly<Way>, r: number, T: number, aside = 0, hold = 0): Lob {
  const at = sailsTo(her, way, (t) => t >= T), [fx, fz] = directionOf(her.heading);
  return { x0: from.x, z0: from.z, x: at.x - fz * aside, z: at.z + fx * aside, r, t: 0, T, hold };
}
/** Her hull lies in a round. */
export const inRound = (her: Readonly<Her>, x: number, z: number, r: number): boolean => hullFrom(her.kind, her.x, her.z, her.heading, x, z) < r;

/** A point `d` columns ahead of her (the prepared scenes' places). */
export function ahead(her: Readonly<{ x: number; z: number; heading: number }>, d: number): { x: number; z: number } {
  const [fx, fz] = directionOf(her.heading);
  return { x: her.x + fx * d, z: her.z + fz * d };
}
