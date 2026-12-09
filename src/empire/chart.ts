// The chart: the giant map as the empire's seed makes it (design 8.1). Owner: Voyage.
//
// makeChart(seed) says what every one of the 25 × 25 regions is: about a third of them islands, in
// archipelagos of a handful of neighbouring islands with open sea (skerries only) between them, each
// island with a bounty and a skerry everywhere else. The waters are rings of regions round home: home
// waters (rings 1 and 2), the middle sea (3 to 6), the far sea (7 to 12). Its promises, checked by
// chart.test.ts on 40 seeds:
//
//   - home's eight neighbours hold four to six islands, among them the Forest, the Rich shoals and the
//     Fertile plain (no two of those sharing a side): home's archipelago;
//   - the middle sea always holds a Marble quarry, a Foreign port, Old ruins and a Raiders' nest, and no
//     nest is nearer home than that one (none in home waters);
//   - most islands have another island for a neighbour; the far sea's archipelagos are smaller;
//   - about a third of the islands have a special bounty.
//
// Islands vary from an islet to one that fills its region to the channels, and sit off the middle,
// leaning toward the rest of their archipelago (ChartRegion.land); some regions are two or three islets.
// So the lattice never shows as rows and columns.
//
// Each island's seed is drawn so that the island generator's first roll suits its bounty
// (src/terrain/empire/land.ts `suits`). regionStart(chart, id) makes its land (src/terrain/empire/land.ts)
// and its starting world (src/empire/sea/start.ts); regionNatural counts that world by stock. Names are lines for t(): the
// tables are ISLAND_NAMES below (registered in tools/translate/lines.ts).
//
// chartGen 1: once released, the same seed must give the same chart for ever. Change nothing here that
// moves an island, a bounty or a seed; add a chartGen 2 instead.

import { hash, rand, randInt } from '@/core/rand';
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
    'Gull Island',
    'Brackenrise',
    'Saltholm',
    'Merrow Isle',
    'Copperstrand',
    'Holloway',
    'Wrenmouth',
    'Eelbrook',
    'Larkspur',
    'Cormorant Holm',
    'Hob Key',
    'Lantern Isle',
    'Kestrel Island',
    'Oysterbed',
    'Blackwater',
    'Heron Isle',
    'Puffin Island',
    'Tern Isle',
    'Curlew Holm',
    'Otter Key',
    'Mussel Isle',
    'Kelp Island',
    'Driftwood Isle',
    'Bramble Island',
    'Clover Isle',
    'Sorrel Holm',
    'Fern Key',
    'Moss Isle',
    'Pebble Island',
    'Shell Isle',
    'Starfish Island',
    'Whistle Isle',
    'Bell Holm',
    'Rope Key',
    'Anchor Isle',
    'Calm Island',
    'Fair Isle',
    'Teal Island',
    'Wren Isle',
    'Lark Holm',
    'Mackerel Key',
    'Plover Isle',
    'Sandpiper Island',
    'Gannet Isle',
    'Shearwater Island',
    'Guillemot Isle',
    'Fulmar Holm',
    'Petrel Key',
    'Dunlin Isle',
    'Redshank Island',
    'Godwit Isle',
    'Avocet Island',
    'Osprey Isle',
    'Merlin Holm',
    'Corncrake Key',
    'Linnet Isle',
    'Siskin Island',
    'Bunting Isle',
    'Thrift Island',
    'Samphire Isle',
    'Sea Lavender Holm',
    'Bladderwrack Key',
    'Limpet Isle',
    'Whelk Island',
    'Cockle Isle',
    'Razorshell Island',
    'Barnacle Isle',
    'Periwinkle Holm',
    'Scallop Key',
    'Lobster Isle',
    'Crab Island',
    'Shrimp Isle',
    'Prawn Island',
    'Herring Isle',
    'Pilchard Holm',
    'Bream Key',
    'Pollock Isle',
    'Haddock Island',
    'Sprat Isle',
    'Gurnard Island',
    'Wrasse Isle',
    'Conger Holm',
    'Ling Key',
    'Turbot Isle',
    'Brill Island',
    'Dab Isle',
    'Plaice Island',
    'Sole Isle',
    'Mullet Holm',
    'Bass Key',
    'Garfish Isle',
    'Sandeel Island',
    'Oarweed Isle',
    'Wrack Island',
    'Lugworm Isle',
    'Rockpool',
    'Tidewater',
    'Spindrift',
    'Foam Holm',
    'Breaker Key',
    'Swell Isle',
    'Squall Island',
    'Gale Isle',
    'Mistral Island',
    'Drizzle Isle',
    'Haze Holm',
    'Dawn Key',
    'Dusk Isle',
    'Noon Island',
    'Beacon Isle',
    'Compass Island',
    'Sextant Isle',
    'Bowline Holm',
    'Capstan Key',
    'Halyard Isle',
    'Bosun Island',
    'Mainstay Isle',
    'Topsail Island',
    'Spritsail Isle',
    'Jib Holm',
    'Keel Key',
    'Rudder Isle',
    'Tiller Island',
    'Oar Isle',
    'Paddle Island',
    'Coracle Isle',
    'Lugger Holm',
    'Smack Key',
    'Ketch Isle',
    'Yawl Island',
    'Pinnace Isle',
    'Shallop Island',
    'Hoy Isle',
    'Barque Holm',
  ],
  forest: ['The Forest', 'Oakholm', 'Pine Isle', 'Greenwood Isle', 'Birch Isle', 'Deepwood', 'Fir Island', 'Elm Isle', 'Ashgrove', 'Beechwood Isle', 'Yew Island', 'Larchholm', 'Hornbeam Isle', 'Wildwood'],
  plain: ['The Fertile Plain', 'Wheat Isle', 'Golden Isle', 'Barley Isle', 'Meadow Isle', 'Harvest Isle', 'Haystack Isle', 'Oat Isle', 'Cornfield Isle', 'Sheaf Island', 'Millholm', 'Rye Island', 'Threshing Isle', 'Granary Isle'],
  shoals: ['The Rich Shoals', 'Herring Bank', 'Cod Shoals', 'Reef Isles', 'Pearl Shoals', 'Sandbar Isles', 'Shrimp Shoals', 'Coral Isles', 'Shoal Water', 'Netmenders Isles', 'Silverfin Shoals', 'Mackerel Banks', 'Tunny Shoals', 'Seine Isles'],
  marble: ['The Marble Quarry', 'White Quarry', 'Chalk Isle', 'Quarry Isle', 'Stonecutters Isle', 'Alabaster Isle', 'Masons Isle', 'Chisel Island', 'Whitestone', 'Pale Isle', 'Lime Island', 'Cutstone Isle'],
  ruins: ['The Old Ruins', 'Fallen Temple', 'Broken Isle', 'Ghost Isle', 'Old Stones', 'Ancient Isle', 'Forgotten Isle', 'Pillar Isle', 'Ashen Isle', 'Tumbledown', 'Sunken Court', 'Lost Isle'],
  snow: ['Frost Isle', 'Snowcap', 'Winter Isle', 'Ice Isle', 'Cold Harbour', 'White Isle', 'Rime Island', 'Hailstone', 'Glacier Isle', 'Sleet Isle', 'Northlight', 'Icehaven'],
  port: ['The Foreign Port', 'Far Harbour', 'Spice Port', 'Silk Harbour', 'Amber Port', 'Copper Harbour', 'Saffron Port', 'Indigo Harbour', 'Cinnamon Port', 'Pepper Harbour', 'Ivory Port', 'Jade Harbour'],
  nest: ["The Raiders' Nest", 'Wolf Isle', 'Black Isle', 'Skull Rock', 'Raven Isle', 'Dragon Isle', 'Axe Isle', 'Grim Isle', 'Dread Isle', 'Blood Bay', 'Spear Isle', 'Howling Isle'],
  skerry: ['Seal Rock', 'Gull Rock', 'The Stack', 'Black Rock', 'Lone Rock', 'Shag Rock', 'Bird Rock', 'Sand Spit', 'Cockle Bank', 'The Needle', 'Whale Rock', 'Little Rock', 'The Carr', 'Grey Stone', 'The Brandies', 'Scar Rock', 'The Mew Stone', 'Old Man Rock', 'The Pinnacle', 'Barrel Rock', 'Cow Rock', 'The Anvil', 'Horse Rock', 'Kittiwake Rock', 'The Chimney', 'Tooth Rock', 'The Saddle', 'Hen Rock', 'Bishop Rock', 'The Washer', 'Weed Rock', 'Shingle Bank', 'Bass Rock', 'The Gannets', 'Puffin Rock', 'The Boar'],
};
/** Pairs of islands that stand side by side in one archipelago, the bigger named Great and the smaller Little: whole lines for t(). */
export const ISLAND_PAIRS: readonly (readonly [great: string, little: string])[] = [
    ['Great Skua Isle', 'Little Skua Isle'],
    ['Great Hare Isle', 'Little Hare Isle'],
    ['Great Ram Isle', 'Little Ram Isle'],
    ['Great Mew Isle', 'Little Mew Isle'],
    ['Great Tarn Isle', 'Little Tarn Isle'],
    ['Great Ness Isle', 'Little Ness Isle'],
    ['Great Brock Isle', 'Little Brock Isle'],
    ['Great Corrie Isle', 'Little Corrie Isle'],
    ['Great Cairn Isle', 'Little Cairn Isle'],
    ['Great Thorn Isle', 'Little Thorn Isle'],
    ['Great Rowan Isle', 'Little Rowan Isle'],
    ['Great Alder Isle', 'Little Alder Isle'],
    ['Great Hazel Isle', 'Little Hazel Isle'],
    ['Great Holly Isle', 'Little Holly Isle'],
    ['Great Juniper Isle', 'Little Juniper Isle'],
    ['Great Heather Isle', 'Little Heather Isle'],
    ['Great Gorse Isle', 'Little Gorse Isle'],
    ['Great Broom Isle', 'Little Broom Isle'],
    ['Great Kittle Isle', 'Little Kittle Isle'],
    ['Great Linn Isle', 'Little Linn Isle'],
];
/** Home's name until the player gives it one. */
export const HOME_NAME = 'Home';

// ─────────────────────────────────────────────────────────── the making ──

/** The sea's geography (design 8.1, as the orchestrator revised it 2026-12-09): islands in clusters. */
const PLAN = {
  /** About this share of all regions hold an island. */
  share: 0.35,
  /** Home's eight neighbours: this many islands (the three promised among them). */
  homeRing: [4, 6] as [number, number],
  /** Archipelagos: islands in one, by waters (the far sea's are smaller: lonelier islands far out). */
  cluster: { home: [4, 9], middle: [5, 10], far: [3, 7] } as Record<Waters, [number, number]>,
  /** Clusters' middles stand at least this many regions apart (Chebyshev), so open sea lies between. */
  apart: 3,
  /** The chance an island beyond the promised ones has a special bounty, by waters. */
  special: { home: 0.25, middle: 0.3, far: 0.36 } as Record<Waters, number>,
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

/** Regions in a seeded order. */
function shuffled(seed: number, tag: string, ids: RegionId[]): RegionId[] {
  return ids.map((id) => [id, rand(seed, tag, id)] as const).sort((a, b) => a[1] - b[1]).map(([id]) => id);
}

const chebyshev = (a: RegionId, b: RegionId): number => Math.max(Math.abs(gxOf(a) - gxOf(b)), Math.abs(gzOf(a) - gzOf(b)));

/** The chart of an empire: pure, the same for a seed for ever (chartGen 1). */
export function makeChart(seed: number): Chart {
  const bounty = new Map<RegionId, Bounty>();
  /** Which archipelago each island belongs to. */
  const clusterOf = new Map<RegionId, number>();
  const all: RegionId[] = [];
  for (let id = 0; id < SEA_REGIONS * SEA_REGIONS; id++) all.push(id);
  const ring = (id: RegionId): number => ringOf(id);
  const free = (id: RegionId): boolean => !bounty.has(id);
  bounty.set(HOME, 'island');
  clusterOf.set(HOME, 0);

  // Home's archipelago: the three promised among home's eight neighbours, none two sharing a side, then
  // one to three more neighbours, then a few in the second ring touching them.
  const round: [number, number][] = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
  const gaps = [[2, 2, 4], [2, 4, 2], [4, 2, 2], [2, 3, 3], [3, 2, 3], [3, 3, 2]][Math.floor(rand(seed, 'gaps') * 6)]!;
  const start = Math.floor(rand(seed, 'start') * 8);
  const three: Bounty[] = shuffledBounties(seed, ['forest', 'shoals', 'plain']);
  for (let k = 0, at = start; k < 3; at += gaps[k]!, k++) {
    const [dx, dz] = round[at % 8]!;
    const id = regionId(MID + dx, MID + dz);
    bounty.set(id, three[k]!);
    clusterOf.set(id, 0);
  }
  const homeMore = randInt(PLAN.homeRing[0], PLAN.homeRing[1], seed, 'homeRing') - 3;
  for (const id of shuffled(seed, 'ring1', all.filter((r) => ring(r) === 1 && free(r))).slice(0, homeMore)) {
    // Plain islands: the three promised are the only specials beside home.
    bounty.set(id, 'island');
    clusterOf.set(id, 0);
  }
  const homeOuter = randInt(1, 3, seed, 'homeOuter');
  for (const id of shuffled(seed, 'ring2', all.filter((r) => ring(r) === 2 && neighbours(r).some((n) => clusterOf.get(n) === 0 && n !== HOME))).slice(0, homeOuter)) {
    bounty.set(id, rand(seed, 'special', id) < PLAN.special.home ? weighted(SPECIALS.home, rand(seed, 'kind', id)) : 'island');
    clusterOf.set(id, 0);
  }

  // Archipelagos over the rest of the sea, their middles apart, each grown from its middle into
  // neighbouring regions that touch no other archipelago (open sea, skerries only, lies between).
  const target = Math.round(PLAN.share * all.length);
  const middles: RegionId[] = [HOME];
  let next = 1;
  for (const c of shuffled(seed, 'middles', all.filter((r) => ring(r) >= 3))) {
    if (bounty.size >= target) break;
    if (middles.some((m) => chebyshev(m, c) < PLAN.apart)) continue;
    if (neighbours(c).some((n) => clusterOf.has(n))) continue;
    const w = watersOfRing(ring(c));
    const want = randInt(PLAN.cluster[w][0], PLAN.cluster[w][1], seed, 'clusterSize', c);
    const n = next++;
    middles.push(c);
    const members: RegionId[] = [c];
    clusterOf.set(c, n);
    bounty.set(c, 'island');
    for (let tries = 0; members.length < want && tries < want * 12; tries++) {
      const from = members[Math.floor(rand(seed, 'grow', c, tries) * members.length)]!;
      const around = neighbours(from).filter((r) => free(r) && ring(r) >= 3 && neighbours(r).every((x) => !clusterOf.has(x) || clusterOf.get(x) === n));
      if (!around.length) continue;
      const pickR = around[Math.floor(rand(seed, 'growTo', c, tries) * around.length)]!;
      members.push(pickR);
      clusterOf.set(pickR, n);
      bounty.set(pickR, 'island');
    }
  }

  // Short of the share still: the archipelagos grow on, a region at a time each in turn, never touching another.
  for (let pass = 0; bounty.size < target && pass < 40; pass++) {
    let grew = false;
    for (let n = 1; n < next && bounty.size < target; n++) {
      const members = all.filter((r) => clusterOf.get(r) === n);
      const around = [...new Set(members.flatMap((m) => neighbours(m)))].filter((r) => free(r) && ring(r) >= 3 && neighbours(r).every((x) => !clusterOf.has(x) || clusterOf.get(x) === n));
      if (!around.length) continue;
      const r = around[Math.floor(rand(seed, 'more', n, pass) * around.length)]!;
      clusterOf.set(r, n);
      bounty.set(r, 'island');
      grew = true;
    }
    if (!grew) break;
  }

  // The middle sea's promises, on islands already there: a nest in its outer rings (none in home waters
  // nor nearer), then a port, a marble quarry and old ruins.
  const middleIslands = shuffled(seed, 'middle', all.filter((r) => ring(r) >= 3 && ring(r) <= 6 && bounty.get(r) === 'island'));
  const promise = (b: Bounty, rings: number[]): void => {
    const id = middleIslands.find((r) => bounty.get(r) === 'island' && rings.includes(ring(r)));
    if (id !== undefined) bounty.set(id, b);
  };
  promise('nest', [5, 6]);
  promise('port', [3, 4, 5]);
  promise('marble', [3, 4, 5, 6]);
  promise('ruins', [3, 4, 5, 6]);
  // The rest: about a third special. Raiders' nests only in the far sea.
  for (const id of all) {
    if (bounty.get(id) !== 'island' || ring(id) < 3) continue;
    const w = watersOfRing(ring(id));
    if (rand(seed, 'special', id) < PLAN.special[w]) bounty.set(id, weighted(SPECIALS[w], rand(seed, 'kind', id)));
  }

  // Where each island sits: its size, its middle leaning toward the rest of its archipelago, islets.
  const lean = (id: RegionId): [number, number] => {
    const c = clusterOf.get(id);
    let sx = 0, sz = 0, n = 0;
    for (const r of neighbours(id)) {
      if (clusterOf.get(r) !== c) continue;
      sx += gxOf(r) - gxOf(id);
      sz += gzOf(r) - gzOf(id);
      n++;
    }
    const len = Math.hypot(sx, sz);
    return n && len > 0 ? [sx / len, sz / len] : [0, 0];
  };
  const layout = (id: RegionId, b: Bounty): ChartRegion['land'] => {
    if (id === HOME || b === 'skerry') return undefined;
    // Specials need room to show what they are; a port room for its town.
    const lo = b === 'port' ? 0.95 : b === 'island' ? 0.2 : 0.62;
    const r = rand(seed, 'size', id);
    const scale = lo + (1.12 - lo) * Math.sqrt(r);
    const islets = b === 'island' && scale < 0.75 && rand(seed, 'islets', id) < 0.55 ? randInt(2, 3, seed, 'isletN', id) : 1;
    // The middle may wander as far as the land still clears the channels (the land spans about 34 × scale).
    const room = Math.max(0, (REGION - 2 * (CHANNEL + 2)) / 2 - (islets > 1 ? 14 : 17) * scale);
    const [lx, lz] = lean(id);
    const wx = (rand(seed, 'wx', id) * 2 - 1) * 0.6 + lx * 0.7;
    const wz = (rand(seed, 'wz', id) * 2 - 1) * 0.6 + lz * 0.7;
    const clamp = (v: number): number => Math.max(-1, Math.min(1, v));
    return { cx: REGION / 2 + clamp(wx) * room, cz: REGION / 2 + clamp(wz) * room, scale, islets };
  };

  const regions: ChartRegion[] = all.map((id) => {
    const b = bounty.get(id) ?? 'skerry';
    const base = hash(seed, 'region', id) | 0;
    const land = layout(id, b);
    return { id, bounty: b, seed: landSeed(b, base, id === HOME), waters: watersOfRing(ring(id)), ring: ring(id), name: '', ...(land ? { land } : {}) };
  });
  nameRegions(seed, regions, clusterOf);
  return { seed, gen: 1, regions };
}

/**
 * Every region's name (whole lines of ISLAND_NAMES and ISLAND_PAIRS, never assembled), nearest home first so
 * the promised names fall on the promised islands. No two islands share a name until a list runs out, and
 * then never within three regions of each other; two plain neighbours in one archipelago are now and then a
 * Great and a Little; skerries never share a name with one within two regions.
 */
function nameRegions(seed: number, regions: ChartRegion[], clusterOf: ReadonlyMap<RegionId, number>): void {
  const order = new Map<Bounty, string[]>();
  const listOf = (b: Bounty): string[] => {
    let list = order.get(b);
    if (!list) {
      const names = ISLAND_NAMES[b];
      const head = b === 'island' || b === 'skerry' ? [] : [names[0]!];
      const rest = names.slice(head.length).map((n) => [n, rand(seed, 'name', b, n)] as const).sort((a, z) => a[1] - z[1]).map(([n]) => n);
      list = [...head, ...rest];
      order.set(b, list);
    }
    return list;
  };
  const used = new Set<string>();
  const near = (id: RegionId, name: string, reach: number): boolean => neighbours(id, reach).some((n) => regions[n]!.name === name);
  const pairs = ISLAND_PAIRS.map((p) => [p, rand(seed, 'pair', p[0])] as const).sort((a, z) => a[1] - z[1]).map(([p]) => p);
  const byNearness = regions.map((r) => r.id).sort((a, b) => ringOf(a) - ringOf(b) || rand(seed, 'near', a) - rand(seed, 'near', b));
  for (const id of byNearness) {
    const r = regions[id]!;
    if (r.name) continue;
    if (id === HOME) {
      r.name = HOME_NAME;
      continue;
    }
    // A Great and a Little: this plain island and an unnamed plain neighbour of its archipelago.
    if (r.bounty === 'island' && pairs.length && rand(seed, 'pairs', id) < 0.3) {
      const mate = neighbours(id).find((n) => regions[n]!.bounty === 'island' && !regions[n]!.name && n !== HOME && clusterOf.get(n) === clusterOf.get(id));
      if (mate !== undefined) {
        const [great, little] = pairs.shift()!;
        const big = (r.land?.scale ?? 1) >= (regions[mate]!.land?.scale ?? 1);
        r.name = big ? great : little;
        regions[mate]!.name = big ? little : great;
        continue;
      }
    }
    const list = listOf(r.bounty);
    const reach = r.bounty === 'skerry' ? 2 : 3;
    const fresh = list.find((n) => !used.has(n) && !near(id, n, reach));
    const name = fresh ?? list.find((n) => !near(id, n, reach)) ?? list[Math.floor(rand(seed, 'anyName', id) * list.length)]!;
    r.name = name;
    if (r.bounty !== 'skerry') used.add(name);
  }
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
  nest: { want: 'rolling', shape: 'plain' },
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
  if (region.bounty === 'skerry') return skerryLand(region.seed);
  return empireLand(LAND[region.bounty].shape, region.seed, region.land);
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
