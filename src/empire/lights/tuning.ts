// Every number of the rules of "The lights went out" (design 7, 9), each with a line on why. Owner: Rules.
// Tuned with the simulator (sim.ts): its pacing table is in docs/lights/requests/rules.md.

import type { ProducerKind, SpecialPiece } from '../lights-api';

/**
 * Landfall: the wreck's timbers. The design says 8; at 8 the model player's opening ran under 7 minutes, so 6:
 * a first house of four and two over (the coordinator allowed this lever, 2026-12-09).
 */
export const WRECK_BLOCKS = 6;

/** A new town's happiness (design 7.4). */
export const START_HAPPINESS = 50;

/** Fences and walls: one block buys this many squares (design 7.1). */
export const FENCE_SQUARES_PER_BLOCK = 3;

/** Special pieces: the gold price of the first one, and how much dearer each next one is (design 7.1, 6). */
export const SPECIAL: Record<SpecialPiece, { price: number; growth: number; chapter: number }> = {
  // A stall is the first thing gold buys, and the best earner of chapter 2. Round A made gold come sooner (spars,
  // a first fish of 10, no taper): at 50 the flag rose at 5 minutes; at 170 the stall is bought at about 7, the
  // flag at 7.1 to 7.7 (sim), with the fire built up first and something to do in every minute.
  // 2026-12-11: back to 60. Played cold by following the guide (no model player's discoveries), a newcomer had
  // 69 gold after nine minutes and never reached the Stall at 170; the first earner must come while they are learning.
  stall: { price: 60, growth: 1.25, chapter: 2 },
  // The fountain and windmill join it: a little dearer each, for green, water and the bread chain.
  fountain: { price: 60, growth: 1.25, chapter: 2 },
  windmill: { price: 90, growth: 1.3, chapter: 2 },
  // The Lighthouse paces the spread (design 6): its price climbs steeply. The first is within reach about four
  // minutes after the beacon (sim), so chapter 3 ends with the next light in sight.
  lighthouse: { price: 450, growth: 1.8, chapter: 3 },
  // The Cannon (chapter 4): about two calls of trade; its crew fires at raiders' ships by itself.
  cannon: { price: 250, growth: 1.25, chapter: 4 },
  // Chapter 2's flag (its goal) is the home flag, given; flags bought found second towns from chapter 5.
  flag: { price: 1500, growth: 1.5, chapter: 5 },
  monument: { price: 2500, growth: 1.4, chapter: 5 },
};

/**
 * Discovery (design 7.5): the first of each almanac building pays blocks by its size, so many for each block
 * its recipe takes, from 2 to 12; and gold, so much a block. Counting every piece (trees and paths too) made
 * a street of trees a mint of blocks and the opening three minutes long (sim).
 */
export const PRIZE_BLOCKS_MIN = 2;
export const PRIZE_BLOCKS_MAX = 12;
export const PRIZE_PER_BLOCK_SPENT = 0.5;
export const PRIZE_GOLD_PER_BLOCK = 4;

/** Round A, mend 5: a bought block's price eases back one step for each minute of play without buying. */
export const BLOCK_EASE = 60;

/**
 * Blocks bought with gold (design 7.1): the first costs about a minute of a young town's gold, each bought 10%
 * dearer: buying and felling side by side set the pace of homes after the first two (sim: flag at 7.6 to 8.6).
 */
export const BLOCK_PRICE = { first: 55, growth: 1.1 };

/**
 * Gold per second of each producer staffed, before chains and happiness (design 7.2). A stall at 0.3/s is
 * a coin of 2 every seven seconds: visibly alive; the inn and shop a little more. (At 0.5 the gold came so
 * fast that blocks bought with it ended the opening in five minutes.)
 */
export const RATE: Record<ProducerKind, number> = {
  stall: 0.45, // Round A, mend 7: the piece chapter 2 makes you buy is its best earner for its price
  shop: 0.36,
  inn: 0.48,
  bakery: 0.36, // a shop that bakes: a shop's rate, and it sells what reaches it like any shop
  pier: 0.18,
  windmill: 0.18,
  'wheat-field': 0.09,
  orchard: 0.15,
  paddock: 0.15,
  'herb-garden': 0.12,
  hives: 0.12,
  barn: 0.06,
  smithy: 0.12,
  watermill: 0.18,
  greenhouse: 0.12,
  bandstand: 0.06,
  theatre: 0.12,
  quay: 0.36,
  port: 0.72,
  fisher: 0, // a rock fisher earns through the stall it feeds (fish, +0.12/s: FISHER_LINK), not by itself
  route: 0.5,
  sawpit: 0, // blocks, not gold (SAWPIT)
  quarry: 0, // blocks, not gold (QUARRY) // a friendly town's trade route: what a good producer makes, paid while her trader sails (set in towns)
};

/**
 * Chains (design 7.2): what a good is worth arriving, in chain units ("grain 1, flour 1.5, loaves at a
 * stall 4"); the others sit between, a gathered good worth a little more than grain, fish and ship goods
 * more (they come from the sea).
 */
export const GOOD_VALUE = { grain: 1, flour: 1.5, loaves: 4, fish: 2, apples: 1.5, wool: 1.5, herbs: 1.5, honey: 1.5, ship: 3 } as const;
/** Gold per second one chain unit adds to the building it reaches: loaves at a stall nearly double it (4 × 0.06 = 0.24 on 0.3). */
export const CHAIN_UNIT = 0.06;
/**
 * Chains by carrying (Stage 4, "Sacks at the door"): a source makes a load every 40 s; one carrier's round
 * trip is 2 × steps ÷ 0.8 + 6 s; a walk that is path or plaza all the way goes by handcart, three loads a trip;
 * a link's share is loads carried over loads made, at most 1: full to 12 steps on foot (as before), 0.6 at 24,
 * 0.38 at 40; by handcart full to about 45. A seller sells a load every 30 s; more than that waits at its counter.
 * Takers are looked for out to 60 steps.
 */
export const CARRY = { loadEvery: 40, speed: 0.8, turn: 6, cartLoads: 3, sellEvery: 30, reach: 60, stack: 6 } as const;
/** (Kept for the tests and the first build's words: the walk within which a link on foot is full.) */
export const LINK_FULL = 12;
/** A walk past which a link on foot carries less than two fifths of what is made. */
export const LINK_NONE = 40;
/** A source feeds at most this many takers, nearest first (as the bread chain sells in three places). */
export const LINK_TAKERS = 3;

/** Ripe bonuses (design 7.2): a staffed grower ripens one in this many seconds of play… */
export const RIPEN = 60;
/** …worth this many seconds of its rate (at least RIPE_MIN): half a minute's work of it for a tap. */
export const RIPE_SECONDS = 30;
export const RIPE_MIN = 5;
/** A golden bubble (its good carried in full) is worth this much more; a job's gathering half as much again (design 9). */
export const RIPE_GOLDEN = 1.5;
export const RIPE_BY_JOB = 1.5;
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

/** Round A, mend 7: a shop, inn or bakery on a plaza with a stall earns half as much again. */
export const MARKET_BONUS = 1.5;

/** Round A, proposal 3: a worker walks this many steps at most from their door to their work (as a chain's link). */
export const WORK_REACH = 40;

/** One worker per this many people, oldest building first (design 7.2); the first person works at once (ceil). */
export const PEOPLE_PER_WORKER = 3;

/** A coin rises when a producer has made at least this many seconds of its rate (rounded to a nice sum). */
export const COIN_SECONDS = 4;
/** The round sums a coin may be. */
export const COIN_SUMS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000] as const;

/**
 * People (design 7.3): the first boat lands this many seconds of play after homes first stand empty…
 * (Settlers are not the opening's clock: the pace of chapter 2 is how fast the player builds homes and earns.)
 */
export const FIRST_BOAT = 15;
/** …then one every this many while homes stay empty (faster as happiness multiplies the town's work, ×1.5 at 100)… */
export const BOAT_EVERY = 50;
/** …each bringing as many as there are empty homes, up to this many: twelve in three boats, about two minutes. */
export const BOAT_MAX = 4;
/** Round A, proposal 7(a): a boat's sail shows this many seconds before she lands (and she lands within the light). */
export const BOAT_SIGHTED = 12;
/** Past the first twelve, the time between boats grows by one BOAT_EVERY for every this many people more (Stage 4). */
export const BOAT_GROWTH = 11;
/** The first this many come regardless of happiness; past them only at `HAPPY_TO_ARRIVE` or more. */
export const FIRST_SETTLERS = 12;
export const HAPPY_TO_ARRIVE = 40;

/** Wants (design 7.4) begin to count at these many people (safety: from the first raid). */
export const WANT_FROM = { food: 6, green: 12, fun: 20, pride: 30 } as const;
/** Round A, mend 6: a playing field, bandstand, theatre or inn serves the 20 people of the homes nearest it, within 30 columns. */
export const FUN_SERVES = 20;
export const FUN_REACH = 30;
/** Green counts near homes: within this many columns of a house. */
export const GREEN_NEAR = 6;
/** Green things (a tree, a garden square, two squares of park) wanted per 20 people: a row of trees and a garden. */
export const GREEN_PER_20 = 8;
/** Wall squares that guard as much as one cannon. */
export const WALL_SQUARES_PER_GUARD = 10;
/** Goods that are food (for the food want). */
export const FOODS = ['loaves', 'fish', 'apples', 'honey', 'herbs'] as const;

/**
 * Keep the fire in (Round A, proposal 5): through the first night the fire burns down in three steps by thirds
 * of the night (bright, low, embers); a spar makes it bright again and brings the next of five things to the
 * edge of the light; a block burnt keeps it bright all night. Never to embers: +2 blocks at dawn.
 */
export const FIRE_NIGHT = {
  spars: 5,
  glow: [1, 0.6, 0.2] as const,
  barrelGold: 10,
  chestBlocks: 2,
  heldBlocks: 2,
} as const;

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
/** A town day: one loop of the sky (dusk 60, night 105, dawn 45, day 270), in seconds of play. The first fish, the taught trades' doubled goes and big days count by it. */
export const TOWN_DAY = 480;

/** Chapter 3 (design 4, 8): repairing the settlers' boat costs this many blocks: two to three minutes of felling and buying after the flag (sim). */
export const BOAT_REPAIR = 20;
/** A dead beacon relit: gold, dearer for each relit before it. 900 is about twelve minutes of the flagged town's gold: with the wreck's chest, the beacon is relit at 20 to 24 minutes of play (sim). */
export const BEACON = { price: 900, growth: 1.5 };
/** What salvage pays, once (design 8): a wreck's chest (half the boat's repair again, and two minutes' gold), the good timber's stand (a house's worth of blocks), a chart fragment's bottle (a little gold: its worth is the shape it shows). */
export const SALVAGE = {
  wreck: { blocks: 10, gold: 80 },
  timber: { blocks: 12, gold: 0 },
  fragment: { blocks: 0, gold: 40 },
} as const;
/** A survivor town the player's Flag was dropped on (its clearing's reach, 12) becomes the player's: an ally. */
export const ALLY_REACH = 12;
/** The good timber's stand: its trees within this many columns of the find (the woodcutter leaves them to salvage). */
export const TIMBER_STAND = 4;
/** A mended ruin's buildings count as the player's within this many columns of its find. */
export const MEND_NEAR = 6;

/**
 * Survivor towns' standing (design 10): 0–100, from 30; neutral from 25, friendly from 50. Meeting a town +5,
 * a deal +4 (the contract's +8 made a town friendly after two calls; +4 makes it about three, as asked), a
 * gift 1 per 25 gold, at most 10 a town day.
 */
export const STANDING = { start: 30, neutral: 25, friendly: 50, met: 5, deal: 4, giftGold: 25, giftDayMax: 10 } as const;
/**
 * The trader (docs/lights/CONTRACTS.md, Stage 3): the first call 45 s of play after chapter 4 begins; she waits
 * 120 s, then calls again 4 minutes after she last landed. Her blocks: a lot of 10 to 20 at half the first
 * bought block's price each, however many the player has bought (the cheapest blocks in the game, about
 * five minutes of a flagged town's gold for a lot). Her load: about three minutes of the
 * producer's gold (a quarter more for the good the town wants), at least 30; a load of hand-caught fish 40
 * (a little more than a catch is worth: the trade is the point).
 */
export const TRADE = {
  firstCall: 45,
  waits: 120,
  every: 240,
  blocksMin: 10,
  blocksMax: 20,
  blockShare: 0.5,
  loadSeconds: 180,
  wantedBonus: 1.25,
  loadMin: 30,
  fishLoad: 40,
} as const;
/**
 * Raids (design 11.1, 11.2). The first sets out 10 minutes of play after the first deal (the contract said
 * 90 s; at 90 s chapter 4 was over in under five minutes, before a second call or a friend to warn; at 10
 * minutes three calls come first, the town turns friendly and warns, and the cannon can be afforded), then at most one in 12
 * minutes of play after the last one ended; only in a game touched in the last 120 s of play. Sails show 60 s
 * from shore when a friendly town warned, 25 s if not. One raider per 8 people (2–12), a longship per four
 * (1–3); the first is 3 raiders in one ship. Raiders at the treasury take 10% of it, 150 at most; the first 40
 * at most. A raid never reported over is closed, nothing lost, after 5 minutes of play.
 */
export const RAID = {
  afterFirstDeal: 600,
  every: 720,
  touchedWithin: 120,
  warnedLead: 60,
  unwarnedLead: 25,
  peoplePerRaider: 8,
  raidersMin: 2,
  raidersMax: 12,
  shipsMax: 3,
  firstRaiders: 3,
  stealShare: 0.1,
  stealMax: 150,
  firstStealMax: 40,
  staleAfter: 300,
} as const;
/** Mend (design 11.2): one block per three damaged squares, or gold at 80% of those blocks' price. */
export const MEND = { squaresPerBlock: 3, goldShare: 0.8 } as const;
/**
 * Powers (design 11.5), one use each. Lightning 60 gold: a minute of a flagged town's gold, buyable in the 25 s
 * before a first raid lands. The bomb 400: a real purchase. The Big One 5,000: far off (chapter 6's money).
 * Each bought makes the next 15% dearer.
 */
export const POWER = { lightning: 60, bomb: 400, 'big-one': 5000, growth: 1.15 } as const;

/**
 * Build up the fire (Round A, proposal 1): the landing's fire, fed with gold, reaches further: 60 gold for
 * reach 13, 160 for 16, 360 for 19 (a Lighthouse, 22, stays the next step). Gold → light → land → homes.
 */
export const FIRE_LEVELS = [
  { price: 60, reach: 13 },
  { price: 160, reach: 16 },
  { price: 360, reach: 19 },
] as const;

/**
 * Show them once (Round A, proposal 11): a job done by hand teaches the settler watching. Woodcutter after
 * three trees felled (fells a tree in the light within 12 columns of home every 120 s: +1 block); rock fisher
 * after three fish (carries to the nearest stall within 40 steps: +0.12 gold/s there, the stall's first good);
 * gatherer after five bubbles tapped (picks plump bubbles within 12 columns). Each is one of the town's workers.
 * Afterwards the job by hand pays double for its first five goes of a town day.
 */
export const TAUGHT = {
  after: { woodcutter: 3, fisher: 3, gatherer: 5 },
  woodcutterEvery: 120,
  woodcutterBlocks: 1,
  fisherRate: 0.12,
  reach: 12,
  doubleGoes: 5,
} as const;

/**
 * Big days pay (Round A, proposal 4), each on the play clock, so the rules and the town agree; the offsets are
 * seconds into a town day (one loop of the sky: 0 is 30 s before dusk; dawn ends at 240, the day runs to 480).
 * Market day: a plaza of 9 squares or more with two stalls, every third town day, its first 200 s of daylight:
 * every stall, shop and inn on it earns x2. A show (bandstand or theatre): 60 s each day: fun met for the rest
 * of that day. A wedding (a chapel, and a plaza in the town): 60 s each day; at its end a couple fill an empty
 * home at once, and happiness is +5 until the next town day. A harvest supper: the evening (dusk) after a
 * wheat field's bubble is gathered: food counts double the next town day.
 */
export const BIG = {
  market: { from: 240, lasts: 200 },
  marketEvery: 3,
  marketStalls: 2,
  marketPlaza: 9,
  marketMultiplier: 2,
  show: { from: 300, lasts: 60 },
  wedding: { from: 380, lasts: 60 },
  weddingPeople: 2,
  weddingHappiness: 5,
  supper: { from: 30, lasts: 60 },
} as const;

/** Pencil on the ground (Round A, proposal 8): the pencilled building made within 300 s of play, within 3 columns of the pencil: its prize ×1.5 (rounded up). */
export const PENCIL = { within: 300, reach: 3, bonus: 1.5 } as const;

/** Chapter 5's goal (design 4): 80 people, happiness 60, a shipyard, a ship launched. */
export const CH5 = { people: 80, happiness: 60 } as const;

/**
 * The shipyard (design 12; Stage 4): what a slip builds, its price in gold, minutes on the slip (clock time, also
 * while away) and the slipway it needs. A skiff for scouting; a cog for trade (six slipways); a galleon (eight).
 */
export const SHIPS = {
  skiff: { price: 150, minutes: 2, slip: 0, trades: false },
  cog: { price: 600, minutes: 4, slip: 6, trades: true },
  galleon: { price: 12000, minutes: 12, slip: 8, trades: true }, // a warship: twelve guns, three squads (Stage 5a)
} as const;
export const SHIP_KINDS = ['skiff', 'cog', 'galleon'] as const;
/** A ship on a route to a friendly town: about two good stalls (1.2 gold/s) at standing 50, growing with standing (2.4 at 100). */
export const SHIP_ROUTE = { rate: 1.2 } as const;
/** A staffed sawpit or quarry cuts a block every 60 s of play: they matter, but never replace discovery and trade. */
export const BLOCK_WORKS = { every: 60 } as const;

/** A second town by Flag (Stage 4): a Flag planted on lit land more than 40 columns from every town's flag founds one. */
export const FLAG_TOWN = { apart: 40 } as const;

/**
 * Stage 5a, chapter 6: soldiers, warships, bridges, the nations.
 * A squad: 4,000 gold (about ten minutes of a chapter-5 town's gold: two of them and the cogs are the war's chest,
 * at 300 the Red Sails fell 25 minutes into the chapter) and eight people of its town, trained in two minutes of
 * clock time. A cog carries one gun and one squad; a galleon six guns a side and three squads. The
 * player at the helm aims the flagship's guns: they count twice.
 */
export const SQUAD = { price: 4000, people: 8, minutes: 2 } as const;
export const SHIP_WAR = {
  guns: { skiff: 0, cog: 1, galleon: 12 },
  carries: { skiff: 0, cog: 1, galleon: 3 },
  helm: 2,
  squadSoldiers: 8,
} as const;
/** A bridge: free up to six squares in a span (the base game's arch), 40 gold each square beyond (about a bought block). */
export const BRIDGE = { free: 6, gold: 40 } as const;
/**
 * The nations' forts (design 11.2): the Red Sails fall to "a few cogs with cannon and two squads" once a beaten
 * assault has weakened them: five longships and twenty soldiers at full strength, four and sixteen weakened
 * (three cogs and the helm's double gun beat four; two squads beat sixteen). So the player beats an assault off,
 * then strikes within its thirty minutes. A galleon (twelve guns, three squads) takes them at full strength. The Iron Fleet and
 * the Grey Court come in Stage 5b; their numbers are placeholders. Fort ships lost in a sea fight are rebuilt,
 * one every 10 minutes of play.
 */
export const FORTS = {
  'red-sails': { ships: 5, garrison: 20, tier: 1 },
  'iron-fleet': { ships: 8, garrison: 32, tier: 2 },
  'grey-court': { ships: 14, garrison: 56, tier: 3 },
} as const;
export const FORT_REBUILD = 600;
/** A beaten fort's beacon relit: a great light of reach 60 (its part of the world clears). */
export const FORT_REACH = 60;
/**
 * Assaults (design 11.2): the first 25 minutes of play after the nation notices the player (they gather a fleet:
 * it gives the player time to train squads and lay down cogs), then at most one in
 * 20 minutes, only while the game is played (touched in the last 120 s). 3–5 longships, more the stronger the
 * town's own defence (a cannon counts 1, a squad at home 2; a ship more for every 3), four raiders a ship, so
 * the town's guns and squads save about half of it and the player's hands the rest. Sails show 60 s out (from
 * their waters). A beaten assault weakens the fort for 30 minutes (a ship and 4 of its garrison fewer). An
 * unreported assault is closed after 5 minutes, nothing lost. What it carries off is a raid's (RAID).
 */
export const ASSAULT = {
  first: 1500,
  every: 1200,
  lead: 60,
  shipsMin: 3,
  shipsMax: 5,
  defencePerShip: 3,
  squadWorth: 2,
  raidersPerShip: 4,
  weakenFor: 1800,
  weakenShips: 1,
  weakenGarrison: 4,
  minGarrison: 8,
  staleAfter: 300,
} as const;
/** A survivor town may be asked to join at standing 80, its route (friendly) run ten minutes of play. */
export const JOIN = { standing: 80, routeFor: 600 } as const;

/** Away (design 7.2): earnings go on for 2 hours, a town hall adds 2 and each warehouse 1, to 8 at most. */
export const AWAY_BASE_HOURS = 2;
export const AWAY_PER_TOWN_HALL = 2;
export const AWAY_PER_WAREHOUSE = 1;
export const AWAY_MAX_HOURS = 8;
/** Less than this many seconds away is a pause, not time away (no shower of coins for a blink). */
export const AWAY_MIN = 60;

/** A tick longer than this (seconds of play) is a hitch, not play: counted only up to it. */
export const MAX_TICK = 5;
