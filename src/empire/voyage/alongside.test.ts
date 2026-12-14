// (Sea 21) One way alongside any pier (./alongside.ts): asked for a pier's columns she finds its open side, comes
// round its corner over the water at a walking pace, never into land, a dock or another hull, and lies a hand's
// width off it, along it; or she says she cannot.

import { describe, expect, it } from 'vitest';
import { comingOf, HAND, PACE, placesBy, stepAlongside, wayAlongside, type Cell } from './alongside';
import { directionOf, HULL, overlapOf, type HullBox, type Solid } from './sailing';
import { depthIn, SOLID_TOL } from './solid';

const SIZE = 40;
/**
 * Land west of x 10, and a shore south of the pier (z 22 on, x below 17) with one column of water between them; the
 * pier runs out east along z 20 from x 10 to 16. Its south side is too narrow for her: she must come round its head.
 */
function harbour(extra: (x: number, z: number) => boolean = () => false): { solid: Solid; mask: Uint8Array; pier: Cell[] } {
  const mask = new Uint8Array(SIZE * SIZE);
  const pier: Cell[] = [];
  for (let z = 0; z < SIZE; z++)
    for (let x = 0; x < SIZE; x++) {
      const land = x < 10 || (z >= 22 && x < 17) || x < 1 || z < 1 || x >= SIZE - 1 || z >= SIZE - 1 || extra(x, z);
      const dock = z === 20 && x >= 10 && x <= 16;
      if (dock) pier.push({ x, z });
      mask[x + z * SIZE] = land || dock ? 1 : 0;
    }
  const solid: Solid = (x, z) => {
    const cx = Math.floor(x), cz = Math.floor(z);
    return cx < 0 || cz < 0 || cx >= SIZE || cz >= SIZE || mask[cx + cz * SIZE] === 1;
  };
  return { solid, mask, pier };
}

/** Water between her side and the pier's nearest column, across her. */
function gapToPier(p: { x: number; z: number; heading: number }, pier: readonly Cell[]): number {
  const [fx, fz] = directionOf(p.heading);
  let g = Infinity;
  for (const c of pier) {
    const dx = c.x + 0.5 - p.x, dz = c.z + 0.5 - p.z;
    const along = Math.abs(dx * fx + dz * fz), across = Math.abs(-dx * fz + dz * fx);
    if (along < HULL[0] / 2) g = Math.min(g, across - 0.5 - HULL[1] / 2);
  }
  return g;
}

/** Runs her in: every pose on the way, and how it ended. */
function comeIn(lie: NonNullable<ReturnType<typeof wayAlongside>>, solid: Solid, others: HullBox[] = [], start = { x: 22, z: 26, heading: 0 }) {
  const her = { ...start, speed: 0 };
  const c = comingOf(lie);
  const poses: { x: number; z: number; heading: number; speed: number }[] = [];
  let r: ReturnType<typeof stepAlongside> = 'going';
  let t = 0;
  for (; t < 90 && r === 'going'; t += 1 / 30) {
    r = stepAlongside(c, her, HULL, solid, others, 1 / 30);
    poses.push({ ...her });
  }
  return { her, poses, r, t };
}

describe('alongside any pier (Sea 21)', () => {
  it('comes round the pier’s head to its open side and lies a hand off it, along it, never in land or dock', () => {
    const { solid, mask, pier } = harbour();
    const lie = wayAlongside(pier, { x: 22, z: 26, heading: 0 }, HULL, solid, mask, SIZE)!;
    expect(lie).not.toBeNull();
    // (The north side: the south has one column of water, too narrow for her.)
    expect(lie.place.z).toBeLessThan(20);
    const { her, poses, r } = comeIn(lie, solid);
    expect(r).toBe('done');
    for (const p of poses) expect(depthIn(solid, { ...p, long: HULL[0], beam: HULL[1] })).toBeLessThanOrEqual(SOLID_TOL + 1e-9);
    // Round the head: east of the pier's end while she crosses its line.
    expect(poses.some((p) => p.x > 17 && Math.abs(p.z - 20.5) < 1)).toBe(true);
    expect(gapToPier(her, pier)).toBeCloseTo(HAND, 2);
    expect(Math.round(her.heading) % 180).toBe(90);
    expect(her.speed).toBe(0);
    // At a walking pace: never faster.
    expect(Math.max(...poses.slice(0, -1).map((p) => p.speed))).toBeLessThanOrEqual(PACE + 0.05);
  });

  it('keeps clear of another hull lying by the pier, and lies where it does not', () => {
    const { solid, mask, pier } = harbour();
    const cog: HullBox = { x: 14, z: 18.8, heading: 90, long: 3.4, beam: 1.4 };
    const lie = wayAlongside(pier, { x: 22, z: 26, heading: 0 }, HULL, solid, mask, SIZE, [cog])!;
    expect(lie).not.toBeNull();
    expect(overlapOf({ ...lie.place, long: HULL[0], beam: HULL[1] }, cog)).toBe(0);
    const { poses, r } = comeIn(lie, solid, [cog]);
    expect(r).toBe('done');
    for (const p of poses) expect(overlapOf({ ...p, long: HULL[0], beam: HULL[1] }, cog)).toBe(0);
  });

  it('never lies where another ship’s gangway comes ashore across her', () => {
    const { solid, mask, pier } = harbour();
    // (A cog lying off the pier's north side, bow out: her plank goes south to the pier, over where the boat would lie.)
    const cog: HullBox = { x: 13, z: 17.6, heading: 90, long: 3.4, beam: 1.4 };
    const lie = wayAlongside(pier, { x: 22, z: 26, heading: 0 }, HULL, solid, mask, SIZE, [cog])!;
    expect(lie).not.toBeNull();
    // (Her place is not between the cog and the pier, as every place by the pier's middle would be.)
    expect(placesBy(pier, HULL, solid, [cog]).some((q) => Math.abs(q.p.x - 13) < 1 && q.p.z < 20)).toBe(false);
    expect(Math.abs(lie.place.x - 13)).toBeGreaterThan(HULL[0] / 2);
    expect(overlapOf({ ...lie.place, long: HULL[0], beam: HULL[1] }, cog)).toBe(0);
  });

  it('cannot when no side of the pier has room for her, or none can be reached', () => {
    // (Water only in a pond north of the pier, walled off from her.)
    const shut = harbour((x, z) => z === 15 || (x >= 17 && z < 21));
    expect(wayAlongside(shut.pier, { x: 22, z: 26, heading: 0 }, HULL, shut.solid, shut.mask, SIZE)).toBeNull();
    const none = harbour((x, z) => z < 22 && z !== 20);
    expect(wayAlongside(none.pier, { x: 22, z: 26, heading: 0 }, HULL, none.solid, none.mask, SIZE)).toBeNull();
  });
});
