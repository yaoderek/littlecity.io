// Little Empire tuning: the Home (landfall, settlers, jobs, gold, days and nights) numbers. Re-exported whole by ../tuning.ts.

import type { ProducerKind } from '../../lights-api';

/**
 * Discovery (design 7.5): the first of each almanac building pays blocks by its size, so many for each block
 * its recipe takes, from 2 to 12; and gold, so much a block. Counting every piece (trees and paths too) made
 * a street of trees a mint of blocks and the opening three minutes long (sim).
 */
export const PRIZE_BLOCKS_MIN = 2;

export const PRIZE_BLOCKS_MAX = 12;

export const PRIZE_PER_BLOCK_SPENT = 0.5;

export const PRIZE_GOLD_PER_BLOCK = 4;

/**
 * Gold per second each building pays, the moment it stands (Platform 29, Derek 2026-12-17: "Remove happiness …"). The
 * whole of it: no happiness, no goods carried, no plaza or neighbour bonus. Each was its rate before at the town's
 * usual happiness (62 to 74 on seed 7, ×1.12 to ×1.24) with what it was usually carried folded in, so the start keeps
 * its pace (on seed 7 the mend's 150 gold at 517 s of play with the orchard alone, as before; 360 s with bread, was
 * 355; ./pace.test.ts).
 */
export const RATE: Record<ProducerKind, number> = {
  stall: 0.24, // once the town makes something to sell, anywhere (STALL_SELLS); nothing to sell: 0. Its apples, honey and part of the taught rock fisher's catch folded in
  shop: 0.38, // was 0.126 ×1.5 on a plaza with a stall, with goods carried in, ×1.24 happy: 0.42 in the chapter 2 town
  inn: 0.5,
  bakery: 0.21,
  pier: 0.075,
  windmill: 0.11, // its grain folded in
  'wheat-field': 0.04,
  orchard: 0.06,
  paddock: 0.06,
  'herb-garden': 0.05,
  hives: 0.05,
  // (Home 18) The big buildings pay for their size now: they were 0.025 to 0.3, and a second Shop beat them all.
  barn: 0.12,
  smithy: 0.12,
  watermill: 0.2,
  greenhouse: 0.08,
  bandstand: 0.2,
  theatre: 0.4,
  quay: 0.15,
  port: 0.4,
  route: 0.21, // a friendly town's trade route, paid while her trader sails (set in towns)
  sawpit: 0, // blocks, not gold (BLOCK_WORKS)
  quarry: 0, // blocks, not gold (BLOCK_WORKS)
  brickworks: 0, // blocks, not gold (Home 18)
  factory: 0, // blocks, not gold (Home 19)
};

/**
 * (Platform 29) What a Stall sells: anything the town makes, wherever it stands. One of these anywhere and every Stall
 * pays RATE.stall; a Wheat field, a Windmill and a bakery all standing (bread) adds STALL_BREAD to each Stall.
 */
export const STALL_SELLS: readonly ProducerKind[] = ['orchard', 'pier', 'herb-garden', 'hives', 'paddock', 'quay', 'port'];

export const STALL_BREAD = 0.06;

/** Ripe bonuses (design 7.2): a staffed grower ripens one in this many seconds of play… */
export const RIPEN = 60;

/** …worth this many seconds of its rate (at least RIPE_MIN): half a minute's work of it for a tap. */
export const RIPE_SECONDS = 30;

export const RIPE_MIN = 5;

/**
 * Swelling bubbles (Round A, proposal 10): a ripe bubble left alone is worth half its grower's rate more for
 * every second it waits, up to 20 minutes of play (and through time away, to the away limit): tapping often or
 * seldom earns the same in all. Its size by the wait: plain, plump from 1 minute, heavy from 5, bursting from 15.
 */
export const SWELL = { perSecond: 0.5, playMax: 1200, sizes: [0, 60, 300, 900] as const } as const;

/** A barn gathers by itself the ripe bonuses of growers within this many columns. */
export const BARN_REACH = 12;

/** A gathering whose last stop is never reported is paid anyway after this many seconds of play. */
export const GATHER_TIMEOUT = 90;

/**
 * People (design 7.3): the first boat lands this many seconds of play after homes first stand empty…
 * (Settlers are not the opening's clock: the pace of chapter 2 is how fast the player builds homes and earns.)
 */
export const FIRST_BOAT = 15;

/** …then one every this many while homes stay empty… */
export const BOAT_EVERY = 50;

/** …each bringing as many as there are empty homes, up to this many: twelve in three boats, about two minutes. */
export const BOAT_MAX = 4;

/** Round A, proposal 7(a): a boat's sail shows this many seconds before she lands (and she lands within the light). */
export const BOAT_SIGHTED = 12;

/** Past the first twelve, the time between boats grows by one BOAT_EVERY for every this many people more (Stage 4). */
export const BOAT_GROWTH = 11;

/** The first boats' people: past this many, the time between boats grows (BOAT_GROWTH). */
export const FIRST_SETTLERS = 12;

/**
 * Mini-games (design 9; Round A, mend 3): no taper, the world is the limit. Felling pays 2 blocks (3 for a
 * near-perfect go, quality 0.9 or more), and the tree is a stump until it grows back (6 minutes of play).
 * Fishing pays 4 to 12 gold by the catch; the first fish of a town day at least 10.
 */
export const JOB = {
  fellBlocks: 2,
  fellPerfect: 3,
  perfect: 0.9,
  regrow: 360,
  fishMin: 4,
  fishMax: 12,
  firstFish: 10,
};

/** A town day: one loop of the sky (dusk 60, night 105, dawn 45, day 270), in seconds of play. The first fish counts by it. */
export const TOWN_DAY = 480;

/**
 * Build up the fire (Round A, proposal 1): the landing's fire, fed with gold, reaches further: 60 gold for
 * reach 13, 160 for 16, 360 for 19 (a Lighthouse, 22, stays the next step). Gold → light → land → homes.
 */
export const FIRE_LEVELS = [
  { price: 60, reach: 23 },
  { price: 160, reach: 26 },
  { price: 360, reach: 29 },
] as const;

/**
 * (Slice 04) The fire's light at the start (the world is still shaped for src/empire/light.ts FIRE_REACH, 10): room
 * for the first houses, the stall and its orchard, her dock and a whole four-part shipyard on the shore. Derek,
 * 2026-12-15: "I just think you need a little bit more space"; the rest of the island stays under the mist.
 */
export const FIRE_START_REACH = 20;

/** Pencil on the ground (Round A, proposal 8): the pencilled building made within 300 s of play, within 3 columns of the pencil: its prize ×1.5 (rounded up). */
export const PENCIL = { within: 300, reach: 3, bonus: 1.5 } as const;

/** The works' Blocks are counted over this many seconds of play: `WORKS.level` Blocks in each. */
export const BLOCK_WORKS = { every: 60 } as const;

/**
 * (Home 18) The block works, chosen with the middle game's model (./middle.test.ts). `level`: Blocks a minute at levels 1
 * to 3; `size`: a brickworks is half as big again, in what it makes and what its levels cost; `ground`: more a minute on
 * the best ground; `up`: what levels 2 and 3 cost; `fall`: each further yard of a kind in a town makes this share of the
 * one before (the woods and the rock are shared), so a level is worth more than a third yard.
 */
export const WORKS = {
  level: [1, 2, 4],
  size: { sawpit: 1, quarry: 1, brickworks: 1.5, factory: 1 },
  ground: 1,
  up: [
    { gold: 120, blocks: 4 },
    { gold: 500, blocks: 16 },
  ],
  fall: 0.5,
} as const;

/**
 * (Home 19) The Factory: Blocks a minute at its two levels (a brickworks at its third makes 6), whatever ground it stands
 * on, and what the second costs. The first two in a town make this in full, each further one less (FURTHER).
 */
export const FACTORY = { level: [12, 20], up: [{ gold: 1500, blocks: 40 }] } as const;

/**
 * (Home 30) The more is built onto one, the more it is. `works`: how many of a kind set side by side are each level (five
 * sawpits, 500 gold, are a third level's 720 and its Blocks: ground for gold); `factory`: the same for its two. `pier`: how
 * many Docks joined make each level of a dock, which pays its rate once, twice, three times.
 */
export const GROWS = { works: [1, 2, 5], factory: [1, 2], pier: [1, 8, 16] } as const;

/**
 * (Home 18) Of each kind of building the first `full` in a town pay in full; each one after pays `fall` of the one
 * before, never under `least`. Without it a Stall for one Block paid more than a Theatre for thirty, for ever.
 */
export const FURTHER = { full: 2, fall: 0.65, least: 0.05 } as const;

/**
 * (Home 18) The market post: a Block's home price and what each one bought adds to it (gentler than BLOCK_PRICE, never
 * dearer: ten cost 194, the next ten 381); what one sells for and what each one sold takes off it. `sell` is under the cheapest Block there is (13.2), so
 * trading makes no gold. A step home each BLOCK_EASE. `price`: what the post costs; `swing`: how many steps lay the arrow right over.
 */
export const MARKET = { home: 14, growth: 1.07, sell: 12, fall: 0.96, swing: 20 } as const;

/** A second town by Flag (Stage 4): a Flag planted on lit land more than 40 columns from every town's flag founds one. */
export const FLAG_TOWN = { apart: 40 } as const;

/**
 * Felling (Platform 29: direct, where she right-clicks; it was Home 02's lent hand): a tree pays `fellBlocks` and
 * leaves a sapling that is a tree again after `saplingDays` town days.
 */
export const HANDS = { fellBlocks: 1, saplingDays: 2 } as const;

/**
 * Blocks before gold (Home 02): until the town knows gold, nothing pays gold, a Discovery pays Blocks only
 * (`prizeMin` to `prizeMax` for the first `first`), Blocks cannot be bought, and the first Stall costs `stallBlocks` Blocks. (Slice 04d) Every Stall costs `stallBlocks`, a
 * Block like a house (Derek, 2026-12-16: "Stalls should only cost 1 block"), never gold.
 */
export const BEFORE_GOLD = { prizeMin: 2, prizeMax: 4, first: 3, stallBlocks: 1 } as const;

/**
 * (Slice 04e) The special pieces priced in Blocks, never gold: every Stall (Slice 04d, Derek: "Stalls should only cost 1
 * block") and every Windmill. Derek, 2026-12-16, on the bread chain: "make the field pretty cheap … otherwise blocks are
 * unequal, because a house is a block too". The Windmill was 90 gold, two minutes of the orchard's whole income in the wait
 * for the mend's 150; at 2 Blocks the chain (a field 1, the Windmill 2, the bakery's House 1) is the 4 Blocks she holds
 * once the orchard is found on seed 7, and it never slows the mend.
 */
export const IN_BLOCKS: Readonly<Partial<Record<'stall' | 'windmill', number>>> = { stall: BEFORE_GOLD.stallBlocks, windmill: 2 };

/**
 * The first dusk (Home 02): a new Empire opens at dawn, so its first dusk comes after dawn and the whole day,
 * 315 s of play (the order asks no sooner than 240; today's opening has night at 90). Seconds of play.
 */
export const FIRST_DUSK = 315;

/** Offered in turn (Slice 03b): the LATER producers are offered from this many people (was the Flag's offer). */
export const LATER_FROM = { people: 12 } as const;

// ── (Home 18, part 2) Settlements and their charters, trade routes, great works (./realm.ts) ──

/** A settlement: one of these of hers on another island than her landing's, more than FLAG_TOWN.apart columns from every town of hers, founds one. */
export const SETTLERS = ['shop', 'inn', 'smithy', 'watermill', 'barn', 'greenhouse', 'bandstand', 'theatre', 'port', 'brickworks', 'factory'] as const;
/** Columns of land looked over, at the most, to tell whether a building stands on her landing's own island. */
export const ISLAND_MOST = 9000;

/**
 * A settlement's charter, one of three. `timber`: its block works make this many times the Blocks; `trade`: its buildings
 * this many times the gold; `harbour`: ships from a yard there cost this share and take this share of the time, and a
 * route with an end there pays `route` times. The first is free; `change`: gold to take another.
 */
export const CHARTER = { timber: 1.5, trade: 1.25, harbour: { price: 0.75, minutes: 0.5, route: 1.25 }, change: 400 } as const;

/**
 * A trade route: gold a second by the columns between its two harbours, `base + columns × per`, `least` (what every route
 * paid before) to `most`. `slots`: routes a harbour takes; the great market makes it one more.
 */
export const ROUTE = { base: 0.3, per: 1 / 320, least: 0.5, most: 1.8, slots: 2 } as const;

/** Raiders on a route: robbed, she earns nothing for `robbed` seconds of play (she limps home and mends). */
export const ROUTE_RAID = {
  robbed: 240,
  /** Seconds of play from her first route to the first raider, and between one raider and the next (least, most). */
  first: 240,
  every: [420, 780],
  /** Columns off the trader it is first seen, its pace (a trader sails 1.8 a second), the balls it takes, the seconds it lies alongside. */
  from: 22,
  speed: 2.5,
  hits: 4,
  alongside: 8,
  /** An escort fires on it within `reach` columns, a ball each `each` seconds, and `off` hits drive it away. */
  guard: { reach: 11, each: 2.4, off: 3 },
  /** Sunk by her own guns: what floats up. */
  prize: { gold: 80, blocks: 4 },
} as const;

/**
 * What stands on her harbour's water (Home 18; Home 30: pieces on the build bar, their price in ../shared/tuning.ts SPECIAL).
 * Each comes to the bar once there is a use for it: the dry dock by a yard of tier `yard`, the sea fort to a fleet of `ships`,
 * the great market once a market post stands. `slots`: routes more at every harbour, for each. A yard builds one time
 * faster for each dry dock. No raider touches a trader within `guards` columns of a fort.
 */
export const GREAT = {
  drydock: { yard: 3 },
  greatmarket: { slots: 1 },
  seafort: { guards: 90, ships: 3 },
} as const;
