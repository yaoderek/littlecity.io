// The chart: the giant map as the empire's seed makes it (design 8.1). Owner: Voyage.
//
// STEP 0 STAND-IN, to be replaced by its owner: home is an ordinary island and every other region is
// open water. The three signatures are the contract (docs/empire/CONTRACTS.md); everything else here
// is the owner's.

import { rand } from '@/core/rand';
import type { Terrain, World } from '@/core/world';
import { generateTerrain, initialWorld } from '@/terrain/terrain';
import { HOME, SEA_REGIONS, type Chart, type ChartRegion, type RegionId, type StockCount, type Waters } from './api';

/** The chart of an empire: pure, the same for a seed for ever (chartGen 1). */
export function makeChart(seed: number): Chart {
  const regions: ChartRegion[] = [];
  for (let id = 0; id < SEA_REGIONS * SEA_REGIONS; id++) {
    const ring = Math.max(Math.abs((id % SEA_REGIONS) - 12), Math.abs(Math.floor(id / SEA_REGIONS) - 12));
    const waters: Waters = ring <= 2 ? 'home' : ring <= 6 ? 'middle' : 'far';
    regions.push({ id, bounty: id === HOME ? 'island' : 'skerry', seed: (seed ^ Math.floor(rand(seed, 'region', id) * 0x7fffffff)) | 0, waters, ring, name: id === HOME ? 'Home' : 'A skerry' });
  }
  return { seed, gen: 1, regions };
}

/** A region as the chart makes it, before the player has touched it: its land (channels deep water), and its world (trees, a pier, ruins…). */
export function regionStart(chart: Chart, id: RegionId): { terrain: Terrain; world: World } {
  const region = chart.regions[id]!;
  const terrain = generateTerrain(region.seed, 2);
  if (region.bounty === 'skerry') terrain.height.fill(0);
  return { terrain, world: initialWorld(region.seed, terrain, 2) };
}

/** What stands in a region's starting world, by stock: the census of regionStart(chart, id).world (design 6.1, "natural"). */
export function regionNatural(_chart: Chart, _id: RegionId): StockCount {
  return {};
}
