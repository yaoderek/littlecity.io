// A cannon ball striking a raid's longship (design 6.6, 7; pieces owner).
//
// Design 7: "each hit moves the longship one stage along its existing damage (scorched, burning,
// broken)"; design 6.6: in Empire the longship takes 4–10 hits to sink, by rank, its three drawn
// stages spread over them. The hull count is the town owner's (branch empire/town, src/life/raid/):
// MERGE NOTE: when it lands, `hitLongship` calls the town owner's export for one hit instead of the
// stand-in below. Until then: one stage per hit, through the raid's own damage (src/life/raid/raid.ts
// hit(): a blast that reaches only this hull, scorching it, setting it alight, or breaking it).

import type { Raid } from '@/life/raid/raid';
import type { Vessel } from '@/life/raid/vessel';

/** One cannon ball strikes this vessel of the raid. True when it did anything (it was afloat and not yet broken). */
export function hitLongship(raid: Raid, v: Vessel): boolean {
  if (raid.ended || v.hurt >= 3 || v.sink > 0.3) return false;
  const next = (v.hurt + 1) as 1 | 2 | 3;
  // A blast centred on the hull's middle reaching nothing beyond it: d < 0 only on this hull.
  const on = 0.01, off = -99;
  raid.hit(v.x, v.z, next >= 3 ? on : off, next >= 2 ? on : off, on);
  return v.hurt >= next;
}
