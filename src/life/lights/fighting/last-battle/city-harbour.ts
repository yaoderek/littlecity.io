// The walled city's harbour (Fighting 54): the enemy's ships that lie asleep at its piers, and when she is in it. Pure data on the
// city's plan (../../wonders/walled-city/plan.ts). Woken, they fight as any squadron does (../foes/squadrons).
import type { Berth, Sent } from '../foes/squadrons/squadrons.rules';
import { MID, ORIGIN } from '../../wonders/great-lighthouse.plan';
import { BASIN, inside } from '../../wonders/walled-city/plan';

/** Bows north, to the wall. */
const lies = (id: string, kind: Berth['kind'], x: number, z: number): Berth => ({ id: `harbour-${id}`, kind, side: 'red', x: ORIGIN.x + x, z: ORIGIN.z + z, heading: 0 });
/** The great one by the harbour's wide end, where it can come about. */
export const BERTHS: readonly Berth[] = [lies('great', 'firstrate', 89, 30.5), lies('west', 'gunboat', 64.5, 31.5), lies('mid', 'gunboat', 74.5, 31), lies('east', 'gunboat', 84, 31)];
export const harbourOf = (): Sent['round'] => ({ x: MID.x, z: MID.z, r: 118, water: 215 });

/** Columns round the basin, inside the wall, from which they see her. */
const SEES = 14;
export function inHarbour(x: number, z: number): boolean {
  const sx = x - ORIGIN.x, sz = z - ORIGIN.z;
  return Math.hypot(Math.max(BASIN.x0 - sx, 0, sx - BASIN.x1), Math.max(BASIN.z0 - sz, 0, sz - BASIN.z1)) <= SEES && inside(sx, sz);
}
