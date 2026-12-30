// Little Empire tuning: the Home (landfall, settlers, jobs, gold, days and nights) numbers. Re-exported whole by ../tuning.ts.

import type { ProducerKind, ShipKind } from '../../lights-api';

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
 *
 * (Home 33, Derek 2026-12-24: "it should soon be outpaced by the bounty from exploration") The first stall, its bread and
 * its orchard as they were; everything after them far less, and a further one of a kind under a third (FURTHER): about 0.7 a
 * second as she first sails, 1 with a cog, 1.5 with the frigate, 2.2 with the galleon, 3 with every kind built and her
 * routes out (./economy.test.ts).
 */
export const RATE: Record<ProducerKind, number> = {
  stall: 0.24, // once the town makes something to sell, anywhere (STALL_SELLS); nothing to sell: 0. Its apples, honey and part of the taught rock fisher's catch folded in
  shop: 0.2,
  inn: 0.2,
  bakery: 0.21,
  pier: 0.06,
  windmill: 0.11, // its grain folded in
  'wheat-field': 0.04,
  orchard: 0.06,
  paddock: 0.05,
  'herb-garden': 0.04,
  hives: 0.04,
  // (Home 33) The big ones a little more than a shop, no more: what the sea brings outpaces the town from the frigate on.
  barn: 0.08,
  smithy: 0.08,
  watermill: 0.12,
  greenhouse: 0.06,
  bandstand: 0.1,
  theatre: 0.22,
  quay: 0.08,
  port: 0.22,
  route: 0.08, // a friendly town's trade route, paid while her trader sails (set in towns)
  sawpit: 0, // blocks, not gold (BLOCK_WORKS)
  quarry: 0, // blocks, not gold (BLOCK_WORKS)
  brickworks: 0, // blocks, not gold (Home 18)
  factory: 0, // blocks, not gold (Home 19)
  // (Home 38) The five that earn, a bigger one with each class of ship (EARNERS): each an eighth or more on all her town
  // brings as it comes, and its price (../shared/tuning.ts) back in 12 to 15 minutes (docs/studio/economy/model.py).
  fishmarket: 0.14,
  countinghouse: 0.16,
  glassworks: 0.25,
  exchange: 0.4,
  mint: 0.8,
  // (Sea 54) By a trader's plans; what they make for her ships is worth more than the gold.
  rocketworks: 0.16,
  charthouse: 0.25,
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
 * (Home 18) The block works. `level`: Blocks a minute at levels 1 to 3; `size`: a brickworks is half as big again; `ground`:
 * more a minute on the best ground.
 *
 * (Home 33) What they cost is one law, in gold alone (./works.ts `makingPrice`): each further Block a minute is dearer
 * than the one before, `first` gold for the third she makes (her first works bring the first two, for the same), `growth`
 * times it for each after. A yard more, a level more, a factory: whichever way she takes it. So each makes in full,
 * however many she has.
 */
export const WORKS = {
  level: [1, 2, 4],
  size: { sawpit: 1, quarry: 1, brickworks: 1.5, factory: 1 },
  ground: 1,
  price: { first: 100, growth: 1.17, free: 2 },
} as const;

/** (Home 19) The Factory: Blocks a minute at its two levels (a brickworks at its third makes 6), whatever ground it stands on. */
export const FACTORY = { level: [12, 20] } as const;

/**
 * (Home 30) The more is built onto one, the more it is. `works`: how many of a kind set side by side are each level (never
 * less than they make each by itself); `factory`: the same for its two. `pier`: how
 * many Docks joined make each level of a dock, which pays its rate once, twice, three times.
 */
export const GROWS = { works: [1, 2, 5], factory: [1, 2], pier: [1, 8, 16] } as const;

/**
 * (Home 33) Of each kind of building her first `full`, in whichever of her towns, pays in full; each one after pays `fall` of
 * the one before, never under `least`. Without it a Stall for one Block paid more than a Theatre for thirty, for ever.
 */
export const FURTHER = { full: 1, fall: 0.3, least: 0.02 } as const;

/**
 * (Home 38, Derek 2026-12-25: "orchards and fields are like extremely ineffective at late game prices") What her town sells is
 * worth more the more of the world she reaches: `each` of a building's first pay more for every town that joined her (kindly or
 * by force) and every lighthouse lit, on every building that pays gold (a fifth: at a half, home out-earned the sea). So the first orchard is still worth keeping at the end.
 * (Sea 49) And `area` more for every area of the chart she has discovered: said as one rule, "×2.2 for 12 areas".
 * RATE is what each pays before any of it (docs/studio/economy/model.py).
 */
export const REACH_PAYS = { each: 0.2, area: 0.1 } as const;

/**
 * (Home 39, Derek 2026-12-25: "returns proportional to the size of wheat field or size of orchard") What pays by its size, no
 * ceiling: how many of its squares (an orchard's trees, a paddock's sides of fence) are the smallest one, which pays RATE. The biggest of
 * a kind is the one that pays in full (FURTHER), so one field split in five pays less than the one.
 */
export const SIZE: Readonly<Partial<Record<ProducerKind, number>>> = { 'wheat-field': 4, 'herb-garden': 4, orchard: 4, paddock: 10, barn: 6, theatre: 24 };
/** (Home 39) A dock pays its rate again for each so many Docks past the first (its level 2 at 8: GROWS). */
export const PIER_MORE = 7;

/**
 * (Home 39, Derek: "number of connected houses with a road would like boost the gold production of like of like a bank") Each house by
 * road adds STEP of its own pay to a building that sells, up to as many as it can serve: the grander, the more (./roads.ts;
 * docs/studio/economy/model.py SELLS). Growers are not here: they pay by size.
 */
export const STEP = 0.05;
/** (Home 43) A house this near a building that sells (squares between them, less one) is its customer without a road. */
export const NEAR = 5;
export const SERVES: Readonly<Partial<Record<ProducerKind, number>>> = {
  stall: 4, smithy: 4, bakery: 6, shop: 6, bandstand: 6, inn: 8, fishmarket: 10, theatre: 12, glassworks: 12, countinghouse: 16, rocketworks: 8, charthouse: 12, exchange: 24, mint: 32,
};

/** (Home 38) The kind of ship each of these comes with, once unlocked; the Fish market comes with her pier, the Counting house with her first launch. */
export const EARNERS = { glassworks: 'frigate', exchange: 'galleon', mint: 'ironclad' } as const;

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
export const SETTLERS = ['shop', 'inn', 'smithy', 'watermill', 'barn', 'greenhouse', 'bandstand', 'theatre', 'port', 'brickworks', 'factory', 'countinghouse', 'glassworks', 'exchange', 'mint', 'rocketworks', 'charthouse'] as const;
/** Columns of land looked over, at the most, to tell whether a building stands on her landing's own island. */
export const ISLAND_MOST = 9000;

/**
 * A settlement's charter, one of three. `timber`: its block works make this many times the Blocks; `trade`: its buildings
 * this many times the gold; `harbour`: ships from a yard there cost this share and take this share of the time, and a
 * route with an end there pays `route` times. The first is free; `change`: gold to take another.
 */
export const CHARTER = { timber: 1.5, trade: 1.25, harbour: { price: 0.75, minutes: 0.5, route: 1.25 }, change: 1000 } as const;

/**
 * A trade route: gold a second by the columns between its two harbours, `base + columns × per`, `least` to `most` (Home 33:
 * a fifth of what they were; Home 38: a cog's, and a bigger ship carries more, `by` times it, so a cog and a frigate pay
 * their own price back in about 25 minutes, a galleon in 35, an ironclad in an hour). One end is always a harbour of her own. `slots`: routes a harbour takes; the great market makes it one more.
 */
export const ROUTE = { base: 0.24, per: 1 / 1250, least: 0.28, most: 0.56, slots: 2, by: { cog: 1, pathfinder: 1.25, frigate: 1.75, galleon: 6, ironclad: 12 } as Partial<Record<ShipKind, number>> } as const;

/** Raiders on a route: robbed, she earns nothing for `robbed` seconds of play (she limps home and mends). */
export const ROUTE_RAID = {
  /** (Home 38) Guns from which a trader needs no escort: she drives it off herself (a frigate and up). */
  armed: 8,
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
  /** Sunk by her own guns, its wreckage pays ../sea/pay.ts PAY.routeRaider. */
} as const;

/**
 * What stands on her harbour's water (Home 18; Home 30: pieces on the build bar, their price in ../shared/tuning.ts SPECIAL).
 * Each comes to the bar once there is a use for it: the dry dock by a shipyard and the sea fort, each to a fleet of `ships`,
 * the great market once a market post stands. `slots`: routes more at every harbour, for each. A yard builds one time
 * faster for each dry dock. No raider touches a trader within `guards` columns of a fort.
 */
export const GREAT = {
  drydock: { ships: 2 },
  greatmarket: { slots: 1 },
  seafort: { guards: 90, ships: 3 },
} as const;
