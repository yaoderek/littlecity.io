// (Home 36) Where a house claims the most new ground: the square the guide shows by the light's edge ("You can only build
// on lit land. A house claims more."). Pure. Owner: Home.

import { SMALL_REACH } from '@/empire/light';
import type { P2 } from './spot';

export interface ClaimGround {
  /** The ground's level at a column (0: water, or off the map). */
  level(x: number, z: number): number;
  /** Light reaches it. */
  lit(x: number, z: number): boolean;
  /** A House may stand on it now. */
  may(x: number, z: number): boolean;
  /** It is in sight on the screen, clear of the bar. Absent: all of it is. */
  seen?(x: number, z: number): boolean;
}

/** Columns from the fire within which a square is looked for (its own reach, and the houses' round it). */
const LOOK = 16;
/**
 * A house that claims ground carries the light on over this many columns of it at least: one out by the edge (8 or more
 * from the fire: 25 to 45). A house halfway there lights a sliver, and she has not seen the light move yet.
 */
export const CLAIMS = 20;

/** The columns of land a house at (x, z) would light that no light reaches yet. */
export function newGround(g: Pick<ClaimGround, 'level' | 'lit'>, x: number, z: number): number {
  let n = 0;
  for (let dz = -SMALL_REACH; dz <= SMALL_REACH; dz++)
    for (let dx = -SMALL_REACH; dx <= SMALL_REACH; dx++)
      if (dx * dx + dz * dz <= SMALL_REACH * SMALL_REACH && g.level(x + dx, z + dz) > 0 && !g.lit(x + dx, z + dz)) n++;
  return n;
}

/** The square, or null: no house near here would claim any. One in sight comes first; of like ones the nearest the fire. */
export function claimSpot(g: ClaimGround, fire: P2): P2 | null {
  let best: P2 | null = null, bestScore = -Infinity;
  const fx = Math.floor(fire.x), fz = Math.floor(fire.z);
  for (let z = fz - LOOK; z <= fz + LOOK; z++)
    for (let x = fx - LOOK; x <= fx + LOOK; x++) {
      const d = Math.hypot(x - fx, z - fz);
      if (d > LOOK || g.level(x, z) <= 0 || !g.lit(x, z)) continue;
      const n = newGround(g, x, z);
      if (n < CLAIMS) continue;
      const score = n - d * 0.5 + (!g.seen || g.seen(x, z) ? 1000 : 0);
      if (score <= bestScore || !g.may(x, z)) continue;
      [best, bestScore] = [{ x, z }, score];
    }
  return best;
}
