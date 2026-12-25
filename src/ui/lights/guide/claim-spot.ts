// (Home 36) Where a house claims the most new ground: the square the guide shows by the light's edge ("You can only build
// on lit land. A house claims more."). Pure. Owner: Home.

import { SMALL_REACH } from '@/empire/light';
import { FIRE_START_REACH } from '@/empire/lights/home/tuning';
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
  /** How far it is from the middle of the view, 0 there and 1 at its edge: she watches the light go out over the new ground. Absent: the same for all. */
  aside?(x: number, z: number): number;
}

/** Columns from the fire within which a square is looked for (its own reach, FIRE_START_REACH and a house's past it). */
export const LOOK = FIRE_START_REACH + SMALL_REACH;
/** A house that claims ground carries the light on over this many columns of it at least (one at the very edge: some 45). */
export const CLAIMS = 12;

/** The columns of land a house at (x, z) would light that no light reaches yet. */
export function newGround(g: Pick<ClaimGround, 'level' | 'lit'>, x: number, z: number): number {
  let n = 0;
  for (let dz = -SMALL_REACH; dz <= SMALL_REACH; dz++)
    for (let dx = -SMALL_REACH; dx <= SMALL_REACH; dx++)
      if (dx * dx + dz * dz <= SMALL_REACH * SMALL_REACH && g.level(x + dx, z + dz) > 0 && !g.lit(x + dx, z + dz)) n++;
  return n;
}

/** The same light, each column asked once (the game's own word on a column is not free). */
export function litOnce(lit: (x: number, z: number) => boolean): (x: number, z: number) => boolean {
  const known = new Map<number, boolean>();
  return (x, z) => {
    const k = x * 4096 + z;
    let v = known.get(k);
    if (v === undefined) known.set(k, (v = lit(x, z)));
    return v;
  };
}

/** The square, or null: no house near here would claim any. One in sight comes first, then one well inside the view; of like ones the nearest the fire. */
export function claimSpot(ground: ClaimGround, fire: P2): P2 | null {
  const g: ClaimGround = { ...ground, lit: litOnce(ground.lit) };
  let best: P2 | null = null, bestScore = -Infinity;
  const fx = Math.floor(fire.x), fz = Math.floor(fire.z);
  for (let z = fz - LOOK; z <= fz + LOOK; z++)
    for (let x = fx - LOOK; x <= fx + LOOK; x++) {
      const d = Math.hypot(x - fx, z - fz);
      if (d > LOOK || g.level(x, z) <= 0 || !g.lit(x, z)) continue;
      const n = newGround(g, x, z);
      if (n < CLAIMS) continue;
      const score = n - d * 0.5 - (g.aside?.(x, z) ?? 0) * 60 + (!g.seen || g.seen(x, z) ? 1000 : 0);
      if (score <= bestScore || !g.may(x, z)) continue;
      [best, bestScore] = [{ x, z }, score];
    }
  return best;
}
