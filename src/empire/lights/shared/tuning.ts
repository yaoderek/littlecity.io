// Little Empire tuning: the shared (gold, blocks, the chapters, time away) numbers. Re-exported whole by ../tuning.ts.

import type { SpecialPiece } from '../../lights-api';

/**
 * Landfall: the wreck's timbers. The design says 8; at 8 the model player's opening ran under 7 minutes, so 6:
 * a first house of four and two over (the coordinator allowed this lever, 2026-12-09).
 */
export const WRECK_BLOCKS = 6;

/** Fences and walls: one block buys this many squares (design 7.1). */
export const FENCE_SQUARES_PER_BLOCK = 3;

/** Special pieces: the gold price of the first one, and how much dearer each next one is (design 7.1, 6). */
export const SPECIAL: Record<SpecialPiece, { price: number; growth: number; chapter: number; step?: number }> = {
  // A stall is the first thing gold buys, and the best earner of chapter 2. Round A made gold come sooner (spars,
  // a first fish of 10, no taper): at 50 the flag rose at 5 minutes; at 170 the stall is bought at about 7, the
  // flag at 7.1 to 7.7 (sim), with the fire built up first and something to do in every minute.
  // 2026-12-11: back to 60. Played cold by following the guide (no model player's discoveries), a newcomer had
  // 69 gold after nine minutes and never reached the Stall at 170; the first earner must come while they are learning.
  // (Slice 04) On the bar from the start: "Build a stall." is the first thing asked after the roof.
  stall: { price: 60, growth: 1.25, chapter: 1 },
  // The fountain and windmill join it: a little dearer each, for green, water and the bread chain.
  fountain: { price: 60, growth: 1.25, chapter: 2 },
  windmill: { price: 90, growth: 1.3, chapter: 2 },
  // The Lighthouse paces the spread (design 6): its price climbs steeply. The first is within reach about four
  // minutes after the beacon (sim), so chapter 3 ends with the next light in sight. Platform 05: 300, under the
  // beacon's 400, about four minutes of the town's gold when the beacon is relit (1.30 g/s; 450 was 5.1 to 5.7).
  lighthouse: { price: 300, growth: 1.8, chapter: 3 },
  // The Cannon (chapter 4): about two calls of trade; its crew fires at raiders' ships by itself. Kept by Platform 05:
  // 3.2 minutes of chapter 4's town (1.30 g/s).
  cannon: { price: 250, growth: 1.25, chapter: 4 },
  // Platform 05, at chapter 5's start (1.26 g/s): a Monument 12 minutes (2,500 was 33). (The Flag is cut, Slice 03b.)
  monument: { price: 2000, growth: 1.4, chapter: 5 },
  // (Home 19) The works, brought by no chapter (0): home/offer.ts says when each is on the bar. (Home 33) Their prices are
  // not these: one law prices every Block a minute she adds (home/works.ts `makingPrice`; ctx.specialPrice). These are the first's.
  brickworks: { price: 100, growth: 1, chapter: 0 },
  factory: { price: 2240, growth: 1, chapter: 0 },
  sawpit: { price: 100, growth: 1, chapter: 0 },
  quarry: { price: 100, growth: 1, chapter: 0 },
  // (Home 30) Her harbour's, one price paid once: the post was 150 and 4 Blocks, the three on the water four stages each
  // (5,200, 3,600 and 7,200 in all, and Blocks). A second does as much again (home/realm.ts), so it is dearer.
  // (The post 100, not 200: played from a new game it was two minutes of waiting, and it adds no income of its own.)
  marketpost: { price: 100, growth: 2, chapter: 0 },
  // (Home 46) `step`: for each of its kind she has, this share of the first's price more. Even steps, never multiplied.
  greatmarket: { price: 2500, growth: 1, step: 0.2, chapter: 0 },
  drydock: { price: 6000, growth: 1, step: 0.2, chapter: 0 },
  seafort: { price: 12000, growth: 1, step: 0.2, chapter: 0 },
  // (Home 38) The five that earn: 12 to 15 minutes of what each brings, with the towns and lights she has by then.
  fishmarket: { price: 120, growth: 1, chapter: 0 },
  countinghouse: { price: 200, growth: 1, chapter: 0 },
  glassworks: { price: 480, growth: 1, chapter: 0 },
  exchange: { price: 1000, growth: 1, chapter: 0 },
  mint: { price: 2700, growth: 1, chapter: 0 },
  // (Sea 54) Offered once she has their plans (home/realm.ts `due`).
  rocketworks: { price: 200, growth: 1, chapter: 0 },
  charthouse: { price: 480, growth: 1, chapter: 0 },
  // (Sea 43) An older town's boathouse. (Home 37) No longer sold: the price is what one taken up was worth.
  boatyard: { price: 250, growth: 1.5, chapter: 0 },
  // (Fighting 40) The Mortar, offered by home/offer.ts with the second raid or the frigate. What a gun grows into is never
  // sold: these are what one is worth, the gun and its upgrades (src/life/lights/fighting/town-guns/town-guns.rules.ts UPGRADE).
  mortar: { price: 1200, growth: 1.25, chapter: 0 },
  longgun: { price: 450, growth: 1, chapter: 0 },
  greatgun: { price: 2950, growth: 1, chapter: 0 },
  greatmortar: { price: 5200, growth: 1, chapter: 0 },
  // (Fighting 48) The planes' hangar and strip, offered once a ship is launched: about ten minutes of the town then.
  runway: { price: 900, growth: 1.5, chapter: 0 },
};

/** Round A, mend 5: a bought block's price eases back one step for each minute of play without buying. */
export const BLOCK_EASE = 60;

/**
 * Blocks bought with gold (design 7.1): each bought 10% dearer than the last, buying and felling side by side
 * set the pace of homes after the first two. The first ten ease in (Home 06a3): the `i`-th bought (from 0)
 * costs `first × growth^i × min(1, ease.from + ease.by × i)`: 14, 20, 27, 36, 46, 58, 72, 88, 106, 127
 * gold, then the full curve from the eleventh (143). `ease.from` is sized by one Stall: the first Block 52 to
 * 53 s after the first sale on seeds 7, 1 and 12 (home/first-block.test.ts; 0.18 gave 36 to 37 s).
 */
export const BLOCK_PRICE = { first: 55, growth: 1.1, ease: { from: 0.24, by: 0.082 } };

/** A coin rises when a producer has made at least this many seconds of its rate (rounded to a nice sum). */
export const COIN_SECONDS = 4;

/** The round sums a coin may be. */
export const COIN_SUMS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000] as const;

/** A mended ruin's buildings count as the player's within this many columns of its find. */
export const MEND_NEAR = 6;

/** Chapter 5's goal (design 4): 80 people, a shipyard, a ship launched. */
export const CH5 = { people: 80 } as const;

/** Away (design 7.2): the hours counted, a town hall 2 more and each warehouse 1, to 8 at most. (Home 33: what is earned in them is IDLE's.) */
export const AWAY_BASE_HOURS = 2;

export const AWAY_PER_TOWN_HALL = 2;

export const AWAY_PER_WAREHOUSE = 1;

export const AWAY_MAX_HOURS = 8;

/**
 * (Home 33, Derek 2026-12-24) The town rests while nobody plays: no input for `after` seconds of play and it makes this
 * `share` of its gold and its Blocks, whole again at the first touch; away it makes that share too, of `most` seconds at the
 * most (away.ts). No attack begins while it rests.
 */
export const IDLE = { after: 180, share: 0.25, most: 1200 } as const;

/** Less than this many seconds away is a pause, not time away (no shower of coins for a blink). */
export const AWAY_MIN = 60;

/** A tick longer than this (seconds of play) is a hitch, not play: counted only up to it. */
export const MAX_TICK = 5;
