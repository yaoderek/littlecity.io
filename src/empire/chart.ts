// The chart: the giant map as the empire's seed makes it (design 8.1). Owner: Voyage.
//
// makeChart(seed) says what every one of the 25 × 25 regions is: about 70 islands, each with a
// bounty, and a skerry everywhere else. The waters are rings of regions round home: home waters
// (rings 1 and 2), the middle sea (3 to 6), the far sea (7 to 12). Its promises, checked by
// chart.test.ts for many seeds:
//
//   - of home's eight neighbours exactly three are islands: the Forest, the Rich shoals and the
//     Fertile plain, no two sharing a side, so all three stand round home when the view
//     draws back;
//   - the middle sea always holds a Marble cliffs, a Foreign port, an Old ruins and a Raiders' nest,
//     and no nest is nearer home than that one (none in home waters);
//   - no two far-sea islands are in neighbouring regions;
//   - about a third of the islands have a special bounty.
//
// Each island's seed is drawn so that the island generator's first roll suits its bounty
// (src/terrain/empire/land.ts `suits`). regionStart(chart, id) makes its land (src/terrain/empire/land.ts)
// and its starting world (src/empire/sea/start.ts); regionNatural counts that world by stock. Names are lines for t(): the
// tables are ISLAND_NAMES below (registered in tools/translate/lines.ts).
//
// chartGen 1: once released, the same seed must give the same chart for ever. Change nothing here that
// moves an island, a bounty or a seed; add a chartGen 2 instead.

import { hash, rand } from '@/core/rand';
import type { Terrain, World } from '@/core/world';
import { empireLand, skerryLand, suits, type LandShape, type LandWant } from '@/terrain/empire/land';
import { bountyWorld } from './sea/start';
import { CHANNEL, HOME, REGION, SEA_REGIONS, type Bounty, type Chart, type ChartRegion, type RegionId, type SeaPos, type StockCount, type StockId, type Waters } from './api';

// ─────────────────────────────────────────────────────────── the lattice ──

const MID = (SEA_REGIONS - 1) / 2;

export const gxOf = (id: RegionId): number => id % SEA_REGIONS;
export const gzOf = (id: RegionId): number => Math.floor(id / SEA_REGIONS);
export const regionId = (gx: number, gz: number): RegionId => gx + gz * SEA_REGIONS;

/** Rings of regions from home (Chebyshev distance). */
export function ringOf(id: RegionId): number {
  return Math.max(Math.abs(gxOf(id) - MID), Math.abs(gzOf(id) - MID));
}

export function watersOfRing(ring: number): Waters {
  return ring <= 2 ? 'home' : ring <= 6 ? 'middle' : 'far';
}

/** The region a sea position lies in, or null off the sea. */
export function regionAt(p: SeaPos): RegionId | null {
  const gx = Math.floor(p.sx / REGION), gz = Math.floor(p.sz / REGION);
  if (gx < 0 || gz < 0 || gx >= SEA_REGIONS || gz >= SEA_REGIONS) return null;
  return regionId(gx, gz);
}

/** A region's north-west corner as a sea position. */
export function cornerOf(id: RegionId): SeaPos {
  return { sx: gxOf(id) * REGION, sz: gzOf(id) * REGION };
}

/** The middle of a region as a sea position. */
export function middleOf(id: RegionId): SeaPos {
  return { sx: gxOf(id) * REGION + REGION / 2, sz: gzOf(id) * REGION + REGION / 2 };
}

/** The regions touching a region (eight, fewer at the sea's edge). */
export function neighbours(id: RegionId, reach = 1): RegionId[] {
  const out: RegionId[] = [];
  const gx = gxOf(id), gz = gzOf(id);
  for (let dz = -reach; dz <= reach; dz++) {
    for (let dx = -reach; dx <= reach; dx++) {
      if (!dx && !dz) continue;
      const x = gx + dx, z = gz + dz;
      if (x >= 0 && z >= 0 && x < SEA_REGIONS && z < SEA_REGIONS) out.push(regionId(x, z));
    }
  }
  return out;
}

/** True when a sea position lies in a channel (the outer CHANNEL columns of its region). */
export function inChannelAt(p: SeaPos): boolean {
  const lx = p.sx - Math.floor(p.sx / REGION) * REGION, lz = p.sz - Math.floor(p.sz / REGION) * REGION;
  return lx < CHANNEL || lz < CHANNEL || lx >= REGION - CHANNEL || lz >= REGION - CHANNEL;
}

// ─────────────────────────────────────────────────────────────── names ──

/**
 * A region's name before the player gives one, by bounty: lines for t(). Islands of one bounty take
 * the names in a seeded order; a long list runs out only for plain islands and skerries, which repeat.
 */
export const ISLAND_NAMES: Record<Bounty, readonly string[]> = {
  island: [
    'Gull Island', 'Long Isle', 'Hollow Isle', 'Saltholm', 'Windward Isle', 'Little Haven', 'Greystone', 'Heron Isle', 'Middle Isle',
    'Puffin Isle', 'Cormorant Isle', 'Shell Island', 'Lantern Isle', 'Brightwater', 'Kelp Island', 'Tern Isle', 'Mussel Isle',
    'Driftwood Isle', 'Sandy Isle', 'Crab Island', 'Bramble Isle', 'Calm Isle', 'Westholm', 'Eastholm', 'Northholm', 'Southholm',
    'Anchor Isle', 'Otter Isle', 'Lark Island', 'Fair Isle', 'Moss Isle', 'Pebble Isle', 'Curlew Isle', 'Teal Island',
    'Rope Isle', 'Fog Isle', 'Morning Isle', 'Evening Isle', 'Wren Isle', 'Clover Isle', 'Stony Isle', 'Fern Isle',
    'Starfish Isle', 'Whistle Isle', 'Bell Isle', 'Lonely Isle', 'Mackerel Isle', 'Sorrel Isle',
  ],
  forest: ['The Forest', 'Oakholm', 'Pine Isle', 'Greenwood Isle', 'Birch Isle', 'Deepwood', 'Fir Island', 'Elm Isle'],
  plain: ['The Fertile Plain', 'Wheat Isle', 'Golden Isle', 'Barley Isle', 'Meadow Isle', 'Harvest Isle', 'Haystack Isle', 'Oat Isle'],
  shoals: ['The Rich Shoals', 'Herring Bank', 'Cod Shoals', 'Reef Isles', 'Pearl Shoals', 'Sandbar Isles', 'Shrimp Shoals', 'Coral Isles'],
  marble: ['The Marble Cliffs', 'White Cliffs', 'Chalk Isle', 'Quarry Isle', 'Bright Cliffs', 'Alabaster Isle'],
  ruins: ['The Old Ruins', 'Fallen Temple', 'Broken Isle', 'Ghost Isle', 'Old Stones', 'Ancient Isle'],
  snow: ['Frost Isle', 'Snowcap', 'Winter Isle', 'Ice Isle', 'Cold Harbour', 'White Isle'],
  port: ['The Foreign Port', 'Far Harbour', 'Spice Port', 'Silk Harbour', 'Amber Port', 'Copper Harbour'],
  nest: ["The Raiders' Nest", 'Wolf Isle', 'Black Isle', 'Skull Rock', 'Raven Isle', 'Dragon Isle', 'Axe Isle', 'Grim Isle'],
  skerry: ['Seal Rock', 'Gull Rock', 'The Stack', 'Black Rock', 'Lone Rock', 'Shag Rock', 'Bird Rock', 'Sand Spit', 'Cockle Bank', 'The Needle', 'Whale Rock', 'Little Rock'],
};
/** Home's name until the player gives it one. */
export const HOME_NAME = 'Home';

// ─────────────────────────────────────────────────────────── the making ──

/** How many islands each water holds beyond the promised ones, and how often one there is special. */
const PLAN = {
  /** Home waters' second ring: islands, and the chance each is special. */
  ring2: { islands: 5, special: 0.2 },
  /** The middle sea: islands besides the four promised, and the chance each is special. */
  middle: { islands: 22, special: 0.22 },
  /** The far sea. */
  far: { islands: 36, special: 0.32 },
};
/** Special bounties drawn for islands beyond the promised ones, by waters (weights). */
const SPECIALS: Record<Waters, [Bounty, number][]> = {
  home: [['forest', 3], ['plain', 3], ['shoals', 3]],
  middle: [['forest', 3], ['plain', 3], ['shoals', 3], ['marble', 2], ['ruins', 2], ['snow', 1], ['port', 1]],
  far: [['forest', 2], ['plain', 2], ['shoals', 2], ['marble', 2], ['ruins', 2], ['snow', 4], ['port', 2], ['nest', 3]],
};

function weighted(items: [Bounty, number][], r: number): Bounty {
  let total = 0;
  for (const [, w] of items) total += w;
  let x = r * total;
  for (const [b, w] of items) {
    if (x < w) return b;
    x -= w;
  }
  return items[items.length - 1]![0];
}

/** Regions of a ring band, in a seeded order. */
function shuffled(seed: number, tag: string, ids: RegionId[]): RegionId[] {
  return ids.map((id) => [id, rand(seed, tag, id)] as const).sort((a, b) => a[1] - b[1]).map(([id]) => id);
}

/** The chart of an empire: pure, the same for a seed for ever (chartGen 1). */
export function makeChart(seed: number): Chart {
  const bounty = new Map<RegionId, Bounty>();
  const all: RegionId[] = [];
  for (let id = 0; id < SEA_REGIONS * SEA_REGIONS; id++) all.push(id);
  const ring = (id: RegionId): number => ringOf(id);
  bounty.set(HOME, 'island');

  // Home's eight neighbours, round the ring in order: three islands with a gap of at least one between.
  const round: [number, number][] = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
  const gaps = [[2, 2, 4], [2, 4, 2], [4, 2, 2], [2, 3, 3], [3, 2, 3], [3, 3, 2]][Math.floor(rand(seed, 'gaps') * 6)]!;
  const start = Math.floor(rand(seed, 'start') * 8);
  const three: Bounty[] = shuffledBounties(seed, ['forest', 'shoals', 'plain']);
  for (let k = 0, at = start; k < 3; at += gaps[k]!, k++) {
    const [dx, dz] = round[at % 8]!;
    bounty.set(regionId(MID + dx, MID + dz), three[k]!);
  }

  // Home waters' second ring.
  const ring2 = shuffled(seed, 'ring2', all.filter((id) => ring(id) === 2));
  for (const id of ring2.slice(0, PLAN.ring2.islands)) bounty.set(id, rand(seed, 'special', id) < PLAN.ring2.special ? weighted(SPECIALS.home, rand(seed, 'kind', id)) : 'island');

  // The middle sea: first the promised four (the nest in the outer two rings of it), then the rest.
  const middle = shuffled(seed, 'middle', all.filter((id) => ring(id) >= 3 && ring(id) <= 6));
  const free = (id: RegionId): boolean => !bounty.has(id);
  const promise = (b: Bounty, rings: number[]): void => {
    const id = middle.find((r) => free(r) && rings.includes(ring(r)) && neighbours(r).every(free));
    if (id !== undefined) bounty.set(id, b);
  };
  promise('nest', [5, 6]);
  promise('port', [3, 4, 5]);
  promise('marble', [3, 4, 5, 6]);
  promise('ruins', [3, 4, 5, 6]);
  let placed = 0;
  for (const id of middle) {
    if (placed >= PLAN.middle.islands) break;
    if (!free(id)) continue;
    const b = rand(seed, 'special', id) < PLAN.middle.special ? weighted(SPECIALS.middle, rand(seed, 'kind', id)) : 'island';
    bounty.set(id, b);
    placed++;
  }

  // The far sea: no two islands in neighbouring regions; a nest there never nearer home than the middle sea's.
  const far = shuffled(seed, 'far', all.filter((id) => ring(id) >= 7));
  placed = 0;
  for (const id of far) {
    if (placed >= PLAN.far.islands) break;
    if (neighbours(id).some((n) => ring(n) >= 7 && bounty.has(n))) continue;
    const b = rand(seed, 'special', id) < PLAN.far.special ? weighted(SPECIALS.far, rand(seed, 'kind', id)) : 'island';
    bounty.set(id, b);
    placed++;
  }

  // Names, each bounty's list in a seeded order; then seeds that suit each bounty.
  const used = new Map<Bounty, number>();
  const order = new Map<Bounty, string[]>();
  const nameFor = (b: Bounty): string => {
    let list = order.get(b);
    if (!list) {
      const names = ISLAND_NAMES[b];
      // The first name of a special list is its promised one ("The Forest"): it goes to the nearest.
      const head = b === 'island' || b === 'skerry' ? [] : [names[0]!];
      const rest = names.slice(head.length).map((n) => [n, rand(seed, 'name', b, n)] as const).sort((a, z) => a[1] - z[1]).map(([n]) => n);
      list = [...head, ...rest];
      order.set(b, list);
    }
    const n = used.get(b) ?? 0;
    used.set(b, n + 1);
    return list[n % list.length]!;
  };
  // Names go nearest home first, so the promised names land on the promised islands.
  const byNearness = [...all].sort((a, b) => ring(a) - ring(b) || rand(seed, 'near', a) - rand(seed, 'near', b));
  const names = new Map<RegionId, string>();
  for (const id of byNearness) names.set(id, id === HOME ? HOME_NAME : nameFor(bounty.get(id) ?? 'skerry'));

  const regions: ChartRegion[] = all.map((id) => {
    const b = bounty.get(id) ?? 'skerry';
    const base = hash(seed, 'region', id) | 0;
    return { id, bounty: b, seed: landSeed(b, base, id === HOME), waters: watersOfRing(ring(id)), ring: ring(id), name: names.get(id)! };
  });
  return { seed, gen: 1, regions };
}

function shuffledBounties(seed: number, list: Bounty[]): Bounty[] {
  return list.map((b) => [b, rand(seed, 'three', b)] as const).sort((a, z) => a[1] - z[1]).map(([b]) => b);
}

/** What each bounty's island is made from, and how it is finished. */
export const LAND: Readonly<Record<Bounty, { want: LandWant; shape: LandShape }>> = {
  island: { want: 'any', shape: 'as-generated' },
  forest: { want: 'rolling', shape: 'as-generated' },
  plain: { want: 'flat', shape: 'plain' },
  shoals: { want: 'archipelago', shape: 'shoals' },
  marble: { want: 'steep', shape: 'marble' },
  ruins: { want: 'rolling', shape: 'as-generated' },
  snow: { want: 'high', shape: 'as-generated' },
  port: { want: 'coast', shape: 'as-generated' },
  nest: { want: 'rolling', shape: 'as-generated' },
  skerry: { want: 'any', shape: 'as-generated' },
};

/** The first seed drawn from `base` whose island suits the bounty (home: a gentle or hilly island, like Free build's). */
function landSeed(b: Bounty, base: number, home: boolean): number {
  if (b === 'skerry') return base;
  const want = home ? 'rolling' : LAND[b].want;
  for (let n = 0; n < 400; n++) {
    const s = n === 0 ? base : hash(base, 'bounty-seed', n) | 0;
    if (suits(want, s)) return s;
  }
  return base;
}

// ───────────────────────────────────────────────────── a region's start ──

/** A region's land alone, as the chart makes it (cheap: no town is grown). */
export function regionLand(chart: Chart, id: RegionId): Terrain {
  const region = chart.regions[id]!;
  return region.bounty === 'skerry' ? skerryLand(region.seed) : empireLand(LAND[region.bounty].shape, region.seed);
}

/** A region as the chart makes it, before the player has touched it: its land (channels deep water), and its world (trees, a pier, ruins…). */
export function regionStart(chart: Chart, id: RegionId): { terrain: Terrain; world: World } {
  const region = chart.regions[id]!;
  const terrain = regionLand(chart, id);
  return { terrain, world: bountyWorld(region.bounty, region.seed, terrain, id === HOME) };
}

/** The stock a placed piece draws on, by the kind's name (design 6.1): the six Blocks kinds and Auto share one. */
function stockOfKind(kind: string): StockId | null {
  if (kind === 'auto' || kind === 'house' || kind === 'tower' || kind === 'lighthouse' || kind === 'arch' || kind === 'dock') return 'blocks';
  const own: readonly string[] = ['stairs', 'windmill', 'marble', 'pillar', 'path', 'plaza', 'garden', 'field', 'fence', 'wall', 'stall', 'tree', 'fountain', 'cannon', 'flag'];
  return own.includes(kind) ? (kind as StockId) : null;
}

/** What stands in a world, by stock: blocks by placed kind, floors, edge pieces. */
export function countStock(world: World): StockCount {
  const out: StockCount = {};
  const add = (s: StockId | null): void => {
    if (s) out[s] = (out[s] ?? 0) + 1;
  };
  for (const b of world.blocks.values()) add(stockOfKind(b.kind));
  for (const f of world.floors.values()) add(stockOfKind(f));
  for (const e of world.edges.values()) add(stockOfKind(e));
  return out;
}

/** What stands in a region's starting world, by stock: the census of regionStart(chart, id).world (design 6.1, "natural"). */
export function regionNatural(chart: Chart, id: RegionId): StockCount {
  return countStock(regionStart(chart, id).world);
}
