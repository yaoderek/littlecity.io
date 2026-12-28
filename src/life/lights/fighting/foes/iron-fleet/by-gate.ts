// The way of the Iron City's own ships through its broken sea gate (Fighting 46), pure. Its outer wall is a ring with one
// mouth, on the west; the lagoon is a ring of water inside it, the walls' squadron's beat a ring outside. A ship bound for
// a point on the other side of the wall goes round to the mouth and through it; one bound along the lagoon keeps to its
// middle, round the island.

import { slotBox, slotOf } from '@/world/big/chart';
import { MX, MZ, R } from '../../../wonders/iron-city.plan';

const slot = slotOf('iron-city'), box = slot ? slotBox(slot) : null;
/** The city's middle on the chart. */
const C = { x: (box?.[0] ?? 0) + MX, z: (box?.[1] ?? 0) + MZ };
/** Radii: the lagoon's middle, the wall's, the beat outside; and how far along a ring it looks for its next point. */
const LAGOON = (R.SHORE + R.MOLE0) / 2, OUTSIDE = 60, AHEAD = 13;
const IN = { x: C.x - LAGOON, z: C.z }, OUT = { x: C.x - OUTSIDE, z: C.z };
/** The mouth's middle at its inner end: a ship going out lines up on it first, clear of the gate towers' corners. */
const SILL = { x: C.x - R.MOLE0 + 1.5, z: C.z };

type Pt = { x: number; z: number };
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
/** The next point round a ring of this radius toward an angle. */
const along = (a: number, to: number, r: number): Pt => {
  const d = wrap(to - a), b = a + Math.sign(d) * Math.min(Math.abs(d), AHEAD / r);
  return { x: C.x + Math.cos(b) * r, z: C.z + Math.sin(b) * r };
};

/** Within the city's outer wall: the lagoon and the island. */
export const withinWall = (x: number, z: number): boolean => Math.hypot(x - C.x, z - C.z) < R.WALL0;

/** The next point of a ship's way to `to`, or null: nothing of the city lies between, it may sail as it likes. */
export function byGate(at: Pt, to: Pt): Pt | null {
  const a = Math.atan2(at.z - C.z, at.x - C.x), b = Math.atan2(to.z - C.z, to.x - C.x);
  const here = withinWall(at.x, at.z), there = withinWall(to.x, to.z), off = Math.abs(at.z - C.z);
  if (here && there) return Math.abs(wrap(b - a)) * LAGOON > AHEAD ? along(a, b, LAGOON) : null;
  if (here) {
    if (Math.abs(wrap(Math.PI - a)) * LAGOON > AHEAD) return along(a, Math.PI, LAGOON);
    return off <= 1.5 ? OUT : SILL;
  }
  // (In the mouth itself: on out by its middle.)
  if (!there) return at.x < C.x && off <= 5 && Math.hypot(at.x - C.x, at.z - C.z) < R.MOLE1 + 4 ? OUT : null;
  if (at.x < C.x && (off <= 1.5 || (off <= 5 && Math.hypot(at.x - C.x, at.z - C.z) < R.MOLE1 + 4))) return IN;
  return Math.abs(wrap(Math.PI - a)) * OUTSIDE > AHEAD ? along(a, Math.PI, OUTSIDE) : Math.hypot(at.x - OUT.x, at.z - OUT.z) < 3 ? IN : OUT;
}
