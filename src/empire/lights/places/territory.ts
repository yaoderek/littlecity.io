// (World 08) A region of the chart is hers (WORLD-PLAN §4; Derek, 2026-12-15: "when you win… you conquer this
// territory"): its wonder's light is lit and every outpost in it is taken. A region with no wonder needs only its
// outposts; one with no outposts needs only its wonder's light; one with neither is never hers (nothing to win).
// The conquest rules (src/life/lights/fighting/conquest) keep it as 'region:<id>', say it at the top and wash its
// whole block on the map; the name of the region's area turns her colour on the map (src/life/lights/places/marks.show.ts).
// Owner: World. Pure.

import type { WorldPlace } from '@/world/big/places';
import type { Region } from '@/world/big/regions';

/** The guarded kind whose taking a region's territory waits on. */
export const OUTPOST = 'outpost';

/** The outposts of a region, from the places on the chart. */
export const outpostsOf = (region: Pick<Region, 'id'>, places: readonly Pick<WorldPlace, 'id' | 'kind' | 'region'>[]): string[] =>
  places.filter((p) => p.region === region.id && p.kind === OUTPOST).map((p) => p.id);

/** A region is hers: `lit` says a lighthouse's light is lit (its id, 'wonder-<slot>'), `taken` a place is taken. */
export function regionHers(
  region: Pick<Region, 'id' | 'wonder'>,
  places: readonly Pick<WorldPlace, 'id' | 'kind' | 'region'>[],
  lit: (light: string) => boolean,
  taken: (id: string) => boolean,
): boolean {
  const outposts = outpostsOf(region, places);
  if (!region.wonder && !outposts.length) return false;
  return (!region.wonder || lit(`wonder-${region.wonder}`)) && outposts.every(taken);
}
