// Her aim on a gun up on a tower or a wall (Fighting 35): the cursor over it is on it, whatever its height, and though
// masonry stands before it (it fires over that at her, and her ball is lobbed over it at the gun: ./arc.ts `raise`). Pure.

import { SEA_Y } from '@/core/grid';

/** How near the ray must pass a gun to be on it: columns, and at least this share of how far off it is (a thumb's width on the screen). */
export const ON_GUN = { r: 0.95, share: 0.03 } as const;

/** A foe as much as this asks of it (src/empire/lights/fighting/foes.ts `Foe`). */
export interface HighFoe {
  id: string;
  x: number;
  z: number;
  afloat: boolean;
  muzzle?: number;
  long?: number;
  /** (Wonders 01) A great thing: her aim within so many columns of its middle is on it. */
  bulk?: number;
}

/** A gun standing on something (its claim has a muzzle and no hull), not one at a ship's rail. */
export const upHigh = (f: Pick<HighFoe, 'muzzle' | 'long'>): boolean => f.muzzle !== undefined && f.long === undefined && f.muzzle > SEA_Y;

/** The gun a ray from the eye is on, of those within `reach` columns of her: the one it passes nearest for how far it is. */
export function gunOnRay(foes: readonly HighFoe[], o: readonly number[], d: readonly number[], her: { x: number; z: number }, reach: number): { x: number; y: number; z: number } | null {
  const len = Math.hypot(d[0]!, d[1]!, d[2]!);
  if (len < 1e-9) return null;
  let best: HighFoe | null = null, least = 1;
  for (const f of foes) {
    if (!f.afloat || !upHigh(f) || Math.hypot(f.x - her.x, f.z - her.z) > reach) continue;
    const v = [f.x - o[0]!, f.muzzle! - o[1]!, f.z - o[2]!];
    const t = (v[0]! * d[0]! + v[1]! * d[1]! + v[2]! * d[2]!) / len;
    if (t <= 0) continue;
    const off = Math.sqrt(Math.max(0, v[0]! ** 2 + v[1]! ** 2 + v[2]! ** 2 - t * t)) / Math.max(f.bulk ?? ON_GUN.r, t * ON_GUN.share);
    if (off < least) [best, least] = [f, off];
  }
  return best ? { x: best.x, y: best.muzzle!, z: best.z } : null;
}
