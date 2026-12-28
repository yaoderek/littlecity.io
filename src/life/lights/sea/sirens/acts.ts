// What the Sirens do to her with their voices (Sea 55), as plain shapes on the water. Pure: ./sirens.rules.ts chooses and runs them,
// ./sirens.show.ts draws the very same shapes, and whether she can still get out of one is asked of them before it is begun.
//
//   ring     a round of sound running out over the water from a Siren's rock, broken by gaps she can sail through
//   cone     a shriek: everything within an angle of the way she cries, at once
//   stone    a lump of cracked rock coming down
//
// Each is told `t` seconds after its act began (the sign counts in it).

import type { CraftKind } from '@/empire/lights/sea/tuning';
import { DODGE, waysOut, type Sailing } from '../../fighting/serpent/dodge';

const TAU = Math.PI * 2;
export const wrap = (a: number): number => a - TAU * Math.round(a / TAU);

export type ActKind = 'ring' | 'tide' | 'duet' | 'shriek' | 'stones' | 'lullaby';

export interface Ring {
  /** Whose (0 low, 1 mid, 2 high), and from where. */
  by: number;
  x: number;
  z: number;
  /** When it leaves the rocks, how far out it begins, its pace (columns a second), and how far it runs. */
  at: number;
  from: number;
  v: number;
  far: number;
  /** Its gaps: the way each lies (radians, sin x cos z) and half its width (radians). */
  gaps: readonly { a: number; half: number }[];
}
export interface Cone {
  by: number;
  x: number;
  z: number;
  yaw: number;
  half: number;
  far: number;
  /** When it breaks out, and for how long it lasts. */
  at: number;
  lasts: number;
}
export interface Stone {
  x: number;
  z: number;
  r: number;
  /** When its shadow falls, and when it does. */
  from: number;
  at: number;
}
export interface Act {
  kind: ActKind;
  n: number;
  /** Who sings it: she rears for `sign` seconds before anything of it is loose. */
  by: readonly number[];
  sign: number;
  /** Seconds till the last of it is over. */
  lasts: number;
  rings: readonly Ring[];
  cone: Cone | null;
  stones: readonly Stone[];
  /** Whom a lullaby is sung to (her craft's key). */
  to: string | null;
}

/** How far out a ring is; under `from` it has not left. */
export const reachOf = (r: Readonly<Ring>, t: number): number => r.from + (t - r.at) * r.v;
/** She is in one of its gaps, `more` columns to spare (under 0: so near its edge counts as in). */
export function inGap(r: Readonly<Ring>, x: number, z: number, more = 0): boolean {
  const a = Math.atan2(x - r.x, z - r.z), d = Math.max(1, Math.hypot(x - r.x, z - r.z));
  return r.gaps.some((g) => Math.abs(wrap(a - g.a)) * d < g.half * d - more);
}
/** Its line is on this point now (`thick` columns either way), and not at a gap. */
export function ringOn(r: Readonly<Ring>, t: number, x: number, z: number, thick: number, more: number): boolean {
  if (t < r.at) return false;
  const q = reachOf(r, t);
  return q <= r.far && Math.abs(Math.hypot(x - r.x, z - r.z) - q) < thick && !inGap(r, x, z, more);
}
export function coneOn(c: Readonly<Cone>, t: number, x: number, z: number, more = 0): boolean {
  if (t < c.at || t > c.at + c.lasts) return false;
  const d = Math.hypot(x - c.x, z - c.z);
  return d < c.far && Math.abs(wrap(Math.atan2(x - c.x, z - c.z) - c.yaw)) * d < c.half * d + more;
}
export const stoneOn = (q: Readonly<Stone>, t: number, dt: number, x: number, z: number, more = 0): boolean => t >= q.at && t - dt < q.at && Math.hypot(x - q.x, z - q.z) < q.r + more;

/** Would it strike a hull sailed so? A shade harder than it is, so that what is found fair is fair. */
export function strikes(a: Readonly<Act>, t: number, h: Readonly<{ x: number; z: number }>): boolean {
  for (const r of a.rings) if (ringOn(r, t, h.x, h.z, 0.35 + r.v * DODGE.step, 1.1)) return true;
  if (a.cone && coneOn(a.cone, t, h.x, h.z, 1.4)) return true;
  for (const q of a.stones) if (stoneOn(q, t, DODGE.step * 1.01, h.x, h.z, 1.4)) return true;
  return false;
}
/** Plain orders that keep her clear of all of it, `gone` seconds of it over. */
export const waysClear = (a: Readonly<Act>, from: Readonly<Sailing>, kind: CraftKind, gone = 0): number => waysOut(from, kind, Math.max(0, a.lasts - gone), (t, h) => strikes(a, gone + t, h));
