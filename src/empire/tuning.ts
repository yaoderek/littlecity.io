// Every number of Little Empire, named, in one place (design docs/superpowers/specs/2026-12-09-little-empire-design.md).
// Owner: Ledger. Other owners import numbers from here and never copy them.
//
// TUNING LOG (what the pacing simulator, src/empire/sim.test.ts, made me change from the design's
// starting values, and why). Rules are never changed here, only numbers.
//
//   (none yet)

import { SEASON } from '@/style/season';
import { TIME } from '@/style/time';
import type { EarnerKind, PowerId, Rank, ShipKind, StockCount, StockId } from './api';

// ─────────────────────────────────────────────────────────────── stock (6.1) ──

/** Coins for one of each stock. */
export const PRICE: Record<StockId, number> = {
  blocks: 5,
  stairs: 4,
  path: 1,
  plaza: 2,
  garden: 2,
  field: 2,
  fence: 1,
  wall: 2,
  tree: 2,
  stall: 25,
  fountain: 40,
  marble: 12,
  pillar: 10,
  windmill: 120,
  cannon: 200,
  flag: 600,
};

/** The price tag's two choices. */
export const BUY_SIZES = [1, 10] as const;

// ───────────────────────────────────────────────────────── earners (6.2) ──

/** Base coins per hour of clock time. */
export const RATE: Record<EarnerKind, number> = {
  stall: 20,
  shop: 30,
  inn: 60,
  windmill: 10,
  'wheat-field': 10,
  pier: 8,
  orchard: 15,
  smithy: 30,
  watermill: 30,
  barn: 12,
  greenhouse: 12,
  bandstand: 40,
  theatre: 40,
  quay: 30,
  port: 250,
  shipyard: 0,
  chest: 0,
};

export const BONUS = {
  /** A market stall: per good the chains can deliver to it (bread, fish, apples, ship goods), to a most. */
  stallPerGood: 10,
  stallGoodsMax: 30,
  /** A shop or inn reached by ship goods. */
  shopGoods: 20,
  innGoods: 30,
  /** A windmill with a wheat field and a bakery the miller can walk to. */
  windmillChain: 30,
  /** A wheat field: per square over `fieldFree`, to `fieldMax` in all. */
  fieldFree: 4,
  fieldPerSquare: 1,
  fieldMax: 20,
  /** A fisher's pier with a fish stall or fish shop in reach: its whole rate. */
  pierWithFish: 25,
  /** A quay berth with a shop, inn or stall in reach: its whole rate. */
  quayWithShop: 80,
  /** Berths of a quay that earn, at most. */
  quayBerths: 3,
} as const;

/** Bounties that double kinds of earner while settled (design 8.1). */
export const BOUNTY_DOUBLES: Partial<Record<string, readonly EarnerKind[]>> = {
  forest: ['orchard', 'barn'],
  plain: ['wheat-field', 'windmill'],
  shoals: ['pier'],
};
/** Marble cliffs settled: Marble and Pillar cost this much, everywhere. */
export const MARBLE_CLIFFS_PRICE = 0.5;

/** One worker per this many people. */
export const PEOPLE_PER_WORKER = 3;
/** A purse holds this many hours of its rate, plus one per warehouse, to the most. */
export const PURSE_HOURS = 2;
export const PURSE_HOURS_PER_WAREHOUSE = 1;
export const PURSE_HOURS_MAX = 8;
/** A new earner's purse starts this full. */
export const PURSE_START = 0.25;
/** Purses with less than this are not drawn. */
export const PURSE_SHOWN = 5;
/** Tapping a purse collects every purse within this many squares. */
export const COLLECT_REACH = 6;
export const HOUR_MS = 3_600_000;

// ─────────────────────────────────────────────────────── requests (6.3) ──

export const REQUESTS = {
  open: 3,
  /** Play seconds before a new request replaces a done one. */
  replaceAfter: 120,
  /** The 'collect' request: coins to collect, per rank (by the earners' rate this is about an hour of one). */
  collectCoins: [20, 30, 60, 120, 240, 400] as readonly number[],
  /** The 'job' request: how many. */
  jobCount: { fishing: 3, harvest: 6 } as Record<'fishing' | 'harvest', number>,
  /** Coins of a reward, by rank. */
  coins: [30, 50, 90, 160, 280, 450] as readonly number[],
  /** Blocks in a reward, by rank. */
  blocks: [6, 8, 12, 16, 20, 25] as readonly number[],
} as const;

/** The first five requests (design 6.3) and their rewards. */
export const LESSONS = {
  homes: { houses: 3, reward: { coins: 40, stock: { blocks: 6, path: 10 } } },
  stall: { reward: { coins: 30, stock: { garden: 4 } } },
  purse: { reward: { coins: 40, stock: { tree: 4 } } },
  buy: { blocks: 10, reward: { coins: 50, stock: { stairs: 2 } } },
  pier: { docks: 1, fish: 1, reward: { coins: 60, stock: { blocks: 8 } } },
} as const;

/** The first time an empire builds an almanac building: this prize. */
export const FIRST_BUILT_PRIZE = 15;

// ─────────────────────────────────────────────────────────── ranks (6.4) ──

export interface RankRow {
  name: string;
  people: number;
  /** The gift ship's contents: stock. Landing's flag is given at the start, not by its ship. */
  gift: StockCount;
}

export const RANKS: readonly RankRow[] = [
  { name: 'Landing', people: 0, gift: { blocks: 16, stairs: 2, path: 30, fence: 10, garden: 6, tree: 4, stall: 1 } },
  { name: 'Hamlet', people: 12, gift: { fountain: 1, windmill: 1, plaza: 12, garden: 10, blocks: 12 } },
  { name: 'Village', people: 35, gift: { blocks: 30, wall: 12, field: 12 } },
  { name: 'Town', people: 80, gift: { marble: 12, pillar: 8, cannon: 2, blocks: 30 } },
  { name: 'City', people: 160, gift: { flag: 1, marble: 20, blocks: 40 } },
  { name: 'Capital', people: 400, gift: { flag: 2 } },
];
/** The stock an empire starts with (the settlers' Flag). */
export const START_STOCK: StockCount = { flag: 1 };
/** Islands settled for Capital (home is one). */
export const CAPITAL_ISLANDS = 3;

/** The rank whose gift ship first brings each stock's button. */
export const STOCK_FROM: Record<StockId, Rank> = {
  flag: 0,
  blocks: 0,
  stairs: 0,
  path: 0,
  fence: 0,
  garden: 0,
  tree: 0,
  stall: 0,
  fountain: 1,
  windmill: 1,
  plaza: 1,
  wall: 2,
  field: 2,
  marble: 3,
  pillar: 3,
  cannon: 3,
};
/** Blocks buttons and when they come: Auto, House and Dock at Landing; Tower, Arch and Light at Village. */
export const PIECE_FROM: Record<string, Rank> = { auto: 0, house: 0, dock: 0, tower: 2, arch: 2, lighthouse: 2 };
/** Raise, Dig, Level. */
export const LAND_FROM: Rank = 3;

// ──────────────────────────────────────────────────────── raids (6.6) ──

export const RAID = {
  /** Rank raids begin at, and play seconds into the empire before the first. */
  fromRank: 2 as Rank,
  firstAt: 20 * 60,
  /** Seconds of play between raids: seeded in this range. */
  gapMin: 18 * 60,
  gapMax: 30 * 60,
  /** Never within this many play seconds of arriving on an island. */
  afterArrival: 3 * 60,
  /** Seconds of warning; with a sound lighthouse. */
  warning: 15,
  warningLighthouse: 75,
  /** A sack from a purse: all of it, to this many. */
  sackPurseMax: 40,
  /** A sack from the treasury: this share of coins held, at least, at most. */
  sackShare: 0.05,
  sackMin: 10,
  sackMax: 200,
  /** One raid takes at most this share of the coins held when it was sighted (plus purses). */
  limitShare: 0.3,
  /** Hits to sink the longship, by rank (below Village counts as Village). */
  hull: [4, 4, 4, 6, 8, 10] as readonly number[],
  /** Hits by cause. */
  hits: { cannon: 1, lightning: 1, bomb: 2, nuke: Infinity } as const,
  /** Repelled: coins × the rank's number (Landing counts as one), and a piece one time in this many. */
  prizePerRank: 20,
  prizePieceOneIn: 4,
  /** Rules of today's raid system (it checks them; recorded here for the record). */
  minBuildings: 14,
  maxWrecked: 0.4,
} as const;

// ─────────────────────────────────────────────────────── powers (6.7) ──

export const POWER_FROM: Record<PowerId, Rank> = { hand: 0, mallet: 0, mend: 0, torch: 2, bomb: 3, nuke: 5 };
export const POWER_COST: Record<PowerId, number> = { hand: 0, mallet: 0, mend: 2, torch: 0, bomb: 60, nuke: 2000 };
export const LIGHTNING = { charges: 3, /** Play seconds for one charge to come back. */ every: 5 * 60 } as const;

// ─────────────────────────────────────────────────────── ships (8.2, 8.4) ──

export const SHIPS: Record<ShipKind, { speed: number; keel: number; buildMs: number; slip: number; cargo: number }> = {
  skiff: { speed: 5, keel: 0, buildMs: 0, slip: 0, cargo: 0 },
  cog: { speed: 8, keel: 400, buildMs: 30 * 60_000, slip: 6, cargo: 8 },
  galleon: { speed: 11, keel: 1200, buildMs: 3 * HOUR_MS, slip: 8, cargo: 20 },
};
export const TRADE = {
  /** Minutes a trading ship lies at each end. */
  layMinutes: 5,
  /** Pay per call: squares sailed ÷ this × cargo. */
  perSquares: 100,
  /** Half as much again between islands of different bounties. */
  differentBounty: 1.5,
  /** The next call at home after a foreign port pays this many times. */
  afterForeign: 2,
  /** A harbour chest holds this many hours of its routes' pay. */
  chestHours: 8,
} as const;

// ──────────────────────────────────────────────────────────── jobs (10) ──

export const FISHING = {
  /** Fish a day before the worth halves ("the shoal thins"). */
  perDay: 10,
  thinned: 0.5,
  worthMin: 3,
  worthMax: 40,
  chestMin: 60,
  chestMax: 150,
} as const;
export const HARVEST = { square: 2, clean: 3 } as const;
/** Seconds of the calendar in one day-night loop, and in one year (four seasons of SEASON.days loops), as the town's clock has them. */
export const CALENDAR_DAY = TIME.day + TIME.dusk + TIME.night + TIME.dawn;
export const CALENDAR_YEAR = 4 * SEASON.days * CALENDAR_DAY;

// ───────────────────────────────────────────────────────── budgets (12) ──

export const BUDGET = { seeMs: 2, tickMs: 0.05 } as const;
