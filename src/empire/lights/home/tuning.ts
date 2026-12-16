// Little Empire tuning: the Home (landfall, settlers, jobs, chains, happiness, days and nights) numbers. Re-exported whole by ../tuning.ts.

import type { ProducerKind } from '../../lights-api';

/** A new town's happiness (design 7.4). */
export const START_HAPPINESS = 50;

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
 * Gold per second of each producer staffed, before chains and happiness (design 7.2). Home 03: a little over a
 * third of what it was (×0.35, with CHAIN_UNIT): the core set laid well by 14 people at the Flag makes about a
 * gold a second, so a price is worth saving for (it was 2.9). The coins of steady income are not shown (passive
 * income); the inn and shop a little more than a stall. (At 0.5 the gold came so fast that blocks bought with it
 * ended the opening in five minutes.)
 */
export const RATE: Record<ProducerKind, number> = {
  stall: 0.1575, // Round A, mend 7: the piece chapter 2 makes you buy is its best earner for its price
  shop: 0.126,
  inn: 0.168,
  bakery: 0.126, // a shop that bakes: a shop's rate, and it sells what reaches it like any shop
  pier: 0.063,
  windmill: 0.063,
  'wheat-field': 0.0315,
  orchard: 0.0525,
  paddock: 0.0525,
  'herb-garden': 0.042,
  hives: 0.042,
  barn: 0.021,
  smithy: 0.042,
  watermill: 0.063,
  greenhouse: 0.042,
  bandstand: 0.021,
  theatre: 0.042,
  quay: 0.126,
  port: 0.252,
  fisher: 0, // a rock fisher earns through the stall it feeds (fish, +0.042/s: TAUGHT.fisherRate), not by itself
  route: 0.175,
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
export const CHAIN_UNIT = 0.021;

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

/** Round A, proposal 3: a place's worker comes from a home this many steps away on foot at most (else the nearest along the grid; Home 12), and a rock fisher's stall is within it. */
export const WORK_REACH = 40;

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
  fisherRate: 0.042, // Home 03: ×0.35 with RATE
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

/** A staffed sawpit or quarry cuts a block every 60 s of play: they matter, but never replace discovery and trade. */
export const BLOCK_WORKS = { every: 60 } as const;

/** A second town by Flag (Stage 4): a Flag planted on lit land more than 40 columns from every town's flag founds one. */
export const FLAG_TOWN = { apart: 40 } as const;

/**
 * Lend a hand (Home 02): a tap sends the nearest free person by the walk. A hand is offered only when a free
 * person can walk to it in `reach` steps or fewer. Until the town has two awake, `castaways` free people sit at
 * the fire. The wreck's `spars` spars lie within `sparReach` steps of the fire, at least `sparMin` from it and
 * `sparApart` columns from each other. A tree felled by hand pays `fellBlocks` and leaves a sapling that is a
 * tree again after `saplingDays` town days.
 */
export const HANDS = { reach: 40, spars: 5, castaways: 2, sparReach: 12, sparMin: 3, sparApart: 3, fellBlocks: 1, saplingDays: 2 } as const;

/**
 * Blocks before gold (Home 02): until the town knows gold, nothing pays gold, a Discovery pays Blocks only
 * (`prizeMin` to `prizeMax` for the first `first`), Blocks cannot be bought, the wreck's barrel pays
 * `barrelBlocks`, and the first Stall costs `stallBlocks` Blocks. (Slice 04d) Every Stall costs `stallBlocks`, a
 * Block like a house (Derek, 2026-12-16: "Stalls should only cost 1 block"), never gold.
 */
export const BEFORE_GOLD = { prizeMin: 2, prizeMax: 4, first: 3, stallBlocks: 1, barrelBlocks: 1 } as const;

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

/**
 * Goods eaten (Home 03): a home's happiness is a roof's 30, 12 for each different good reaching its door (at
 * most five), and 10 for a green, fountain or plaza near it. A good reaches a home when a stocked seller stands
 * within `seller` steps of its door on foot, or the good's own source within `source`; the green within `green`.
 */
export const EATEN = { roof: 30, perGood: 12, goods: 5, green: 10, seller: 16, source: 10, greenReach: 8 } as const;

/**
 * The till (Home 03): while the player is away a seller sells only until its till holds `loads` loads (a load
 * every CARRY.sellEvery seconds), and each till pays once on return.
 */
export const TILL = { loads: 40 } as const;

/** Kept for traders (Home 03): a seller's unsold loads are kept up to `max`; those above `keep` are a trader's stock. */
export const STOCK = { keep: 10, max: 40 } as const;

/** Offered in turn (Slice 03b): the LATER producers are offered from this many people (was the Flag's offer). */
export const LATER_FROM = { people: 12 } as const;
