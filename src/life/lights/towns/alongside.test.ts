// (Neighbours 03b) She is brought in alongside a pier before the crates move: a hand's width off its open side,
// along it, never into it or into another hull; eased in by tickHail, abreast first and then in sideways.

import { describe, expect, it } from 'vitest';
import { directionOf, HULL, overlapOf, type Solid } from '@/empire/voyage/sailing';
import { depthIn } from '@/empire/voyage/solid';
import { alongsideOf, HAND } from './hail';

/** Land west of x 10; a pier of three docks running out east along z 20 (x 10 to 12). */
const solid: Solid = (x, z) => x < 10 || (Math.floor(z) === 20 && x < 13);
const HEAD = { x: 12.5, z: 20.5 };

/** The gap between her rectangle and the head's column (columns), along the side she lies beside. */
function gapTo(p: { x: number; z: number; heading: number }): number {
  const [fx, fz] = directionOf(p.heading);
  // (Her beam's way is across her bow's.)
  const across = Math.abs((p.x - HEAD.x) * -fz + (p.z - HEAD.z) * fx);
  return across - 0.5 - HULL[1] / 2;
}

describe('alongside a pier (03b)', () => {
  it('lies a hand off the head’s open side, along it, clear of the pier', () => {
    const p = alongsideOf(HEAD, { x: 14, z: 25, heading: 0 }, HULL, solid)!;
    expect(p).not.toBeNull();
    expect(depthIn(solid, { ...p, long: HULL[0], beam: HULL[1] })).toBeLessThanOrEqual(0.02);
    expect(gapTo(p)).toBeCloseTo(HAND, 5);
    // (Along the pier's south side, not across its end.)
    expect(p.z).toBeGreaterThan(21);
    expect(Math.round(p.heading) % 180).toBe(90);
  });

  it('keeps off another hull lying there', () => {
    const first = alongsideOf(HEAD, { x: 14, z: 25, heading: 0 }, HULL, solid)!;
    const ship = { ...first, long: HULL[0], beam: HULL[1] };
    const p = alongsideOf(HEAD, { x: 14, z: 25, heading: 0 }, HULL, solid, [ship]);
    expect(p).not.toBeNull();
    expect(overlapOf({ ...p!, long: HULL[0], beam: HULL[1] }, ship)).toBe(0);
  });

  it('with no water beside the head, none', () => {
    expect(alongsideOf(HEAD, { x: 14, z: 25, heading: 0 }, HULL, () => true)).toBeNull();
  });
});
