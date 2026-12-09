// A cannon ball striking a raid's longship (design 6.6, 7; pieces owner).
//
// Design 7: "each hit moves the longship one stage along its existing damage (scorched, burning,
// broken)"; design 6.6: in Empire the longship takes 4–10 hits to sink, by rank, its three drawn
// stages spread over them. The hull count is the town owner's (branch empire/town, src/life/raid/):
// Merged: one hit through the raid's own count (Raid.hitVessel): in Empire the longship's hull counts it,
// a rowing boat goes a stage worse.

import type { Raid } from '@/life/raid/raid';
import type { Vessel } from '@/life/raid/vessel';

/** One cannon ball strikes this vessel of the raid: one of the hull's hits (src/life/raid/raid.ts hitVessel). True when it did anything. */
export function hitLongship(raid: Raid, v: Vessel): boolean {
  return raid.hitVessel(v);
}
