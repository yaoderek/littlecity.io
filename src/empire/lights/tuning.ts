// Every number of the rules of "The lights went out" (design 7, 9), each with a line on why. Owner: Rules.
// Tuned with the simulator (sim.ts): its pacing table is in docs/lights/requests/rules.md.

import type { ProducerKind, SpecialPiece } from '../lights-api';

/** Landfall (design 7.1): the wreck gives 8 blocks: a first house of four and something beside it. */
export const WRECK_BLOCKS = 8;

/** A new town's happiness (design 7.4). */
export const START_HAPPINESS = 50;

/** Fences and walls: one block buys this many squares (design 7.1). */
export const FENCE_SQUARES_PER_BLOCK = 3;

/** Special pieces: the gold price of the first one, and how much dearer each next one is (design 7.1, 6). */
export const SPECIAL: Record<SpecialPiece, { price: number; growth: number; chapter: number }> = {
  // A stall is the first thing gold buys: the early discoveries' gold and a few fish (sim: bought at ~4 min).
  stall: { price: 60, growth: 1.25, chapter: 2 },
  // The fountain and windmill join it: a little dearer each, for green, water and the bread chain.
  fountain: { price: 60, growth: 1.25, chapter: 2 },
  windmill: { price: 90, growth: 1.3, chapter: 2 },
  // The Lighthouse paces the spread (design 6): its price climbs steeply.
  lighthouse: { price: 600, growth: 1.8, chapter: 3 },
  cannon: { price: 200, growth: 1.2, chapter: 4 },
  // Chapter 2's flag (its goal) is the home flag, given; flags bought found second towns from chapter 5.
  flag: { price: 1500, growth: 1.5, chapter: 5 },
  monument: { price: 2500, growth: 1.4, chapter: 5 },
};

/**
 * Discovery (design 7.5): the first of each almanac building pays blocks by its size, one per three pieces
 * of its recipe, from 2 to 12; and gold, so much a block. One per two made blocks so plentiful that the
 * model player never needed a tree felled; one per three keeps felling in the opening (sim).
 */
export const PRIZE_BLOCKS_MIN = 2;
export const PRIZE_BLOCKS_MAX = 12;
export const PRIZE_SIZE_PER_BLOCK = 3;
export const PRIZE_GOLD_PER_BLOCK = 4;

/** Blocks bought with gold (design 7.1): the first costs about a catch of fish; each bought makes the next 3% dearer. */
export const BLOCK_PRICE = { first: 6, growth: 1.03 };

/**
 * Gold per second of each producer staffed, before chains and happiness (design 7.2). A stall at 0.5/s is
 * a coin of 2 every four seconds: visibly alive in the first minutes; the inn and shop a little more.
 */
export const RATE: Record<ProducerKind, number> = {
  stall: 0.5,
  shop: 0.6,
  inn: 0.8,
  bakery: 0.6, // a shop that bakes: a shop's rate, and it sells what reaches it like any shop
  pier: 0.3,
  windmill: 0.3,
  'wheat-field': 0.15,
  orchard: 0.25,
  paddock: 0.25,
  'herb-garden': 0.2,
  hives: 0.2,
  barn: 0.1,
  smithy: 0.2,
  watermill: 0.3,
  greenhouse: 0.2,
  bandstand: 0.1,
  theatre: 0.2,
  quay: 0.6,
  port: 1.2,
};

/**
 * Chains (design 7.2): what a good is worth arriving, in chain units ("grain 1, flour 1.5, loaves at a
 * stall 4"); the others sit between, a gathered good worth a little more than grain, fish and ship goods
 * more (they come from the sea).
 */
export const GOOD_VALUE = { grain: 1, flour: 1.5, loaves: 4, fish: 2, apples: 1.5, wool: 1.5, herbs: 1.5, honey: 1.5, ship: 3 } as const;
/** Gold per second one chain unit adds to the building it reaches: loaves at a stall nearly double it. */
export const CHAIN_UNIT = 0.1;
/** A link is worth its full bonus within this many steps' walk (design 7.2)… */
export const LINK_FULL = 12;
/** …falling to nothing at this many. */
export const LINK_NONE = 40;
/** A source feeds at most this many takers, nearest first (as the bread chain sells in three places). */
export const LINK_TAKERS = 3;

/** Ripe bonuses (design 7.2): a staffed grower ripens one in this many seconds of play… */
export const RIPEN = 60;
/** …worth this many seconds of its rate (at least RIPE_MIN): a tap is worth a minute's work of it, and more. */
export const RIPE_SECONDS = 45;
export const RIPE_MIN = 5;
/** A golden bubble (its good carried in full) is worth this much more; a job's gathering half as much again (design 9). */
export const RIPE_GOLDEN = 1.5;
export const RIPE_BY_JOB = 1.5;
/** A barn gathers by itself the ripe bonuses of growers within this many columns. */
export const BARN_REACH = 12;
/** A gathering whose last stop is never reported is paid anyway after this many seconds of play. */
export const GATHER_TIMEOUT = 90;

/** One worker per this many people, oldest building first (design 7.2); the first person works at once (ceil). */
export const PEOPLE_PER_WORKER = 3;

/** A coin rises when a producer has made at least this many seconds of its rate (rounded to a nice sum). */
export const COIN_SECONDS = 4;
/** The round sums a coin may be. */
export const COIN_SUMS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000] as const;

/**
 * People (design 7.3): a boat comes every this many seconds of play while homes are empty (faster as
 * happiness multiplies, ×1.5 at 100)… The settlers are the opening's clock: at 170 s and two a boat the
 * model player's twelve are in and the flag up at 12.3 minutes (the target is 10 to 20); at 100 s it was
 * 7.3, at 150 s 10.9 (too near the floor).
 */
export const BOAT_EVERY = 170;
/** …bringing at most this many. */
export const BOAT_MAX = 2;
/** The first this many come regardless of happiness; past them only at `HAPPY_TO_ARRIVE` or more. */
export const FIRST_SETTLERS = 12;
export const HAPPY_TO_ARRIVE = 40;

/** Wants (design 7.4) begin to count at these many people (safety: from the first raid). */
export const WANT_FROM = { food: 6, green: 12, fun: 20, pride: 30 } as const;
/** Green counts near homes: within this many columns of a house. */
export const GREEN_NEAR = 6;
/** Green things (a tree, a garden square, two squares of park) wanted per 20 people: a row of trees and a garden. */
export const GREEN_PER_20 = 8;
/** Wall squares that guard as much as one cannon. */
export const WALL_SQUARES_PER_GUARD = 10;
/** Goods that are food (for the food want). */
export const FOODS = ['loaves', 'fish', 'apples', 'honey', 'herbs'] as const;

/** Chapter 1's first night lasts this many seconds of play after the first house stands (design 4): long enough to be a night, short enough that chapter 2 begins at 1.5 minutes. */
export const FIRST_NIGHT = 90;

/**
 * Mini-games (design 9). Fishing: a catch of 3 to 8 gold by its quality (a few seconds of a stall: worth it
 * before the stall, a bonus after). Felling: a block or two by its quality, never none (never stuck, Review
 * Focus 3). Each pays in full for the first FULL_GOES in a town day, then TAPER as much again each go after,
 * never under 1 (a town day is ten minutes: the opening's fishing is not tapered away).
 */
export const JOB = {
  fishGold: 5,
  fellBlocks: 1.5,
  fullGoes: 5,
  taper: 0.6,
};
/** A town day, in seconds of play (the tapers start afresh each day). */
export const TOWN_DAY = 600;

/** Away (design 7.2): earnings go on for 2 hours, a town hall adds 2 and each warehouse 1, to 8 at most. */
export const AWAY_BASE_HOURS = 2;
export const AWAY_PER_TOWN_HALL = 2;
export const AWAY_PER_WAREHOUSE = 1;
export const AWAY_MAX_HOURS = 8;
/** Less than this many seconds away is a pause, not time away (no shower of coins for a blink). */
export const AWAY_MIN = 60;

/** A tick longer than this (seconds of play) is a hitch, not play: counted only up to it. */
export const MAX_TICK = 5;
