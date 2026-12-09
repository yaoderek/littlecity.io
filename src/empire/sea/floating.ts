// Things on the water (design 8.3), pure: what each region's sea holds, seeded, and what taking one gives.
// Owner: Voyage.
//
//   crate    a few pieces (Blocks, or what the island near it is rich in); taken by sailing over it
//   barrel   coins; taken by sailing over it
//   bottle   a message: the place of a region not yet inked, which is inked at once
//   gulls    a shoal under circling gulls: stop and fish there (the jobs owner's fishing, from the deck)
//   rock     a reef just under the water: she loses way crossing it, nothing worse
//   fog      a fog bank she sails into
//   whale    a whale, out in the middle and far seas
//
// Every region's things come from its seed, in open water clear of its land and its channels, so the same
// empire always has the same crates in the same places. A taken one is remembered in `state.taken`
// (`<region>:<n>`) and never comes back.

import { rand, randInt } from '@/core/rand';
import type { Terrain } from '@/core/world';
import { CHANNEL, REGION, type Chart, type Floating, type RegionId, type SeaPos, type StockCount } from '../api';
import { cornerOf, neighbours } from '../chart';

export type ThingKind = Floating['kind'];

export interface SeaThing {
  /** `<region>:<n>`: stable, what `taken` remembers. */
  key: string;
  kind: ThingKind;
  at: SeaPos;
}

/** How many of each a region may hold, and how likely each is, by waters. */
const ODDS: Record<'home' | 'middle' | 'far', [ThingKind, number, number][]> = {
  // [kind, how many at most, chance of each]
  home: [['barrel', 2, 0.45], ['crate', 1, 0.35], ['bottle', 1, 0.08], ['gulls', 1, 0.3], ['rock', 3, 0.35]],
  middle: [['barrel', 2, 0.4], ['crate', 1, 0.35], ['bottle', 1, 0.12], ['gulls', 1, 0.35], ['rock', 4, 0.4], ['fog', 1, 0.15], ['whale', 1, 0.12]],
  far: [['barrel', 2, 0.35], ['crate', 1, 0.35], ['bottle', 1, 0.15], ['gulls', 1, 0.35], ['rock', 4, 0.45], ['fog', 1, 0.25], ['whale', 1, 0.2], ['serpent', 1, 0.03]],
};

/** Things a hull sails over to take. */
export const TAKEN_BY_SAILING: ReadonlySet<ThingKind> = new Set(['crate', 'barrel', 'bottle']);
/** Squares from her middle at which she takes a thing, or a rock slows her. */
export const REACH = 1.8;

/** A region's things on the water, `land` its land (things keep three columns off it; a rock may lie close in). */
export function thingsOf(chart: Chart, id: RegionId, land: Terrain): SeaThing[] {
  const r = chart.regions[id]!;
  const seed = r.seed;
  const out: SeaThing[] = [];
  const c = cornerOf(id);
  const near = (x: number, z: number, d: number): boolean => {
    for (let dz = -d; dz <= d; dz++) for (let dx = -d; dx <= d; dx++) {
      const xx = x + dx, zz = z + dz;
      if (xx >= 0 && zz >= 0 && xx < REGION && zz < REGION && land.height[xx + zz * REGION]! > 0) return true;
    }
    return false;
  };
  let n = 0;
  // The Rich shoals: low rocks awash all round the reef, the water working over them.
  if (r.bounty === 'shoals') {
    for (let k = 0; k < 10; k++) {
      for (let tries = 0; tries < 12; tries++) {
        const x = randInt(CHANNEL + 2, REGION - CHANNEL - 3, seed, 'awash', k, tries);
        const z = randInt(CHANNEL + 2, REGION - CHANNEL - 3, seed, 'awashZ', k, tries);
        if (near(x, z, 1) || !near(x, z, 6)) continue;
        out.push({ key: `${id}:${n++}`, kind: 'rock', at: { sx: c.sx + x + 0.5, sz: c.sz + z + 0.5 } });
        break;
      }
    }
  }
  for (const [kind, most, chance] of ODDS[r.waters]) {
    // Shoals teem round the Rich shoals.
    const p = kind === 'gulls' && r.bounty === 'shoals' ? 1 : chance;
    const count = kind === 'gulls' && r.bounty === 'shoals' ? 4 : most;
    for (let k = 0; k < count; k++) {
      if (rand(seed, 'float', kind, k) >= p) continue;
      for (let tries = 0; tries < 12; tries++) {
        const x = randInt(CHANNEL + 2, REGION - CHANNEL - 3, seed, 'fx', kind, k, tries);
        const z = randInt(CHANNEL + 2, REGION - CHANNEL - 3, seed, 'fz', kind, k, tries);
        // A shoal of the Rich shoals lies close in, over the shallows; everything else well off the land.
        const shallows = kind === 'gulls' && r.bounty === 'shoals';
        if (near(x, z, kind === 'rock' ? 1 : shallows ? 2 : 3)) continue;
        if (shallows && !near(x, z, 7)) continue;
        out.push({ key: `${id}:${n++}`, kind, at: { sx: c.sx + x + 0.5, sz: c.sz + z + 0.5 } });
        break;
      }
    }
  }
  return out;
}

/** What a barrel holds: coins, more the further from home. */
export function barrelCoins(chart: Chart, thing: SeaThing): number {
  const id = Number(thing.key.split(':')[0]);
  const ring = chart.regions[id]!.ring;
  return randInt(8, 20, chart.regions[id]!.seed, 'barrel', thing.key) + ring * 4;
}

/** What a crate holds: a few Blocks, and a piece the nearest special island is known for. */
export function crateStock(chart: Chart, thing: SeaThing): StockCount {
  const id = Number(thing.key.split(':')[0]);
  const seed = chart.regions[id]!.seed;
  const out: StockCount = { blocks: randInt(3, 6, seed, 'crate', thing.key) };
  const bounties = [id, ...neighbours(id)].map((n) => chart.regions[n]!.bounty);
  if (bounties.includes('forest')) out.tree = 4;
  else if (bounties.includes('marble')) out.marble = 2;
  else if (bounties.includes('plain')) out.garden = 4;
  else out.path = 6;
  return out;
}

/** Where a bottle's message points: a region not yet inked, within four rings of where it was found, or null. */
export function bottleRegion(chart: Chart, thing: SeaThing, inked: ReadonlySet<RegionId>): RegionId | null {
  const id = Number(thing.key.split(':')[0]);
  const near = neighbours(id, 4).filter((n) => !inked.has(n) && chart.regions[n]!.bounty !== 'skerry');
  if (!near.length) return null;
  return near[Math.floor(rand(chart.regions[id]!.seed, 'bottle', thing.key) * near.length)]!;
}
