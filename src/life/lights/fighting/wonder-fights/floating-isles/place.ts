// Where the Floating Isles hang, for their fight (Fighting 25). Pure: from the recipe's own isles (../../../wonders/floating-isles.ts).

import { CELL_H, SEA_Y } from '@/core/grid';
import { slotBox, slotOf } from '@/world/big/chart';
import { depthOf, ISLES } from '../../../wonders/floating-isles';

export const [X0, Z0, X1, Z1] = slotBox(slotOf('floating-isles')!);
export const MIDDLE = { x: (X0 + X1) / 2, z: (Z0 + Z1) / 2 } as const;

/** What of a fallen isle stands out of the sea, under its green (world units). */
const DRY = 1.5;

export interface Hung {
  i: number;
  /** Its chain's foot on the water. */
  x: number;
  z: number;
  /** Its green's radius (columns); its green's and its point's height (world units). */
  r: number;
  green: number;
  point: number;
  /** The level its rock begins at. */
  from: number;
  /** How far it comes down when its chain is broken: its point under the sea, its village over the masts' foot. */
  falls: number;
}
export const HUNG: readonly Hung[] = ISLES.map((s, i) => {
  const from = s.top - 1 - depthOf(s), point = from * CELL_H;
  return { i, x: X0 + s.x + 0.5, z: Z0 + s.z + 0.5, r: s.r, green: s.top * CELL_H, point, from, falls: s.top * CELL_H - SEA_Y - DRY };
});
/** The highest, in the middle, carries the light: its chain is never shot. */
export const LIT = HUNG.length - 1;
export const RING: readonly Hung[] = HUNG.slice(0, LIT);

/** Which isle a column is of: the nearest. */
export function isleOf(x: number, z: number): number {
  let best = 0, d = Infinity;
  for (const h of HUNG) {
    const q = Math.hypot(x - h.x, z - h.z);
    if (q < d) [best, d] = [h.i, q];
  }
  return best;
}
/** What of the chart its chains' feet stand on. */
export const onFoot = (x: number, z: number): boolean => HUNG.some((h) => Math.hypot(x - h.x, z - h.z) < 2.3);
