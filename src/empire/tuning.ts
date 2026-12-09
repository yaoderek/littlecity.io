// Every number of Little Empire, named, in one place (design docs/superpowers/specs/2026-12-09-little-empire-design.md).
// Owner: Ledger. Other owners import numbers from here and never copy them.
//
// TUNING LOG (what the pacing simulator, src/empire/sim.test.ts, made me change from the design's
// starting values, and why). Rules are never changed here, only numbers.
//
// The model player (sim.ts) plays eight seeds two ways: one long sitting, and three sittings a day
// (20, 25 and 45 minutes). With the design's starting numbers it reached City in 80 minutes and
// Capital in 4 hours of play (1.6 days with time away). Two things ran away: purses, because a full
// town earns ~800 coins an hour and a purse held 2 to 8 hours of it, so every absence paid thousands;
// and the late goals, which cost a few hundred coins. The windows also say the same play time is
// needed with and without time away, so an absence can only be worth a little play.
//
//   Purses: hours 2 → 0.5, per warehouse 1 → 0.25, most 8 → 3. A purse holds half an hour of its rate.
//     New purses start half full (0.25 → 0.5) so a new stall's purse shows (5 coins) and pays at once.
//   Late earners' rates cut to a fifth, early ones kept (the first purses teach the loop): shop 30 → 6,
//     inn 60 → 12, smithy and watermill 30 → 6, barn and greenhouse 12 → 4, bandstand and theatre
//     40 → 8, quay 30 → 6, container port 250 → 50. The bonuses the chains give are unchanged, so
//     an inn the ships supply earns 42, a quay with a shop 80: where goods flow is what pays.
//   Prices: Blocks 5 → 8; Flag 600 → 20 000 (the third island is the road to Capital).
//   Ships: a cog's keel 400 → 4 000, a galleon's 1 200 → 12 000 (City's big purchase).
//   Ranks: City 160 → 280 people; Capital 400 → 800 people on all islands.
//   Requests: rewards by rank coins 30/50/90/160/280/450 → 30/50/90/100/120/140 and Blocks
//     6/8/12/16/20/25 → 6/8/12/10/10/10 (late requests were half the income); a new one comes 240 s
//     after one is paid (was 120); "fill a purse" asks for half an hour of what that kind makes now
//     (at least 10), not a fixed sum (a pier's 8 an hour made a 20-coin ask take hours).
//
// Times to each rank with these numbers (minutes of play; with time away also the day), seeds 1–8:
//   one sitting:   Hamlet 5–6, Village 15–17, Town 29–33, City 217–293 (3.6–4.9 h)
//   three a day:   Hamlet 5–6, Village 15–17, Town 28–31 (day 0), City 152–196 (day 1.6–2.1),
//                  Capital 726–857 min of play (day 8.0–9.5)
// Never stuck (no income and no stock) on any seed.

import { SEASON } from '@/style/season';
import { TIME } from '@/style/time';
import type { EarnerKind, PowerId, Rank, ShipKind, StockCount, StockId } from './api';

// ─────────────────────────────────────────────────────────────── stock (6.1) ──

/** Coins for one of each stock. */
export const PRICE: Record<StockId, number> = {
  blocks: 8,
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
  flag: 20000,
};

/** The price tag's two choices. */
export const BUY_SIZES = [1, 10] as const;

// ───────────────────────────────────────────────────────── earners (6.2) ──

/** Base coins per hour of clock time. */
export const RATE: Record<EarnerKind, number> = {
  stall: 20,
  shop: 6,
  inn: 12,
  windmill: 10,
  'wheat-field': 10,
  pier: 8,
  orchard: 15,
  smithy: 6,
  watermill: 6,
  barn: 4,
  greenhouse: 4,
  bandstand: 8,
  theatre: 8,
  quay: 6,
  port: 50,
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
export const PURSE = {
  /** A purse holds this many hours of its rate, plus `perWarehouse` for each warehouse on the island, to `max`. */
  hours: 0.5,
  perWarehouse: 0.25,
  max: 3,
  /** A new earner's purse starts this full. */
  start: 0.5,
  /** Purses with less than this are not drawn. */
  shown: 5,
};
/** Tapping a purse collects every purse within this many squares. */
export const COLLECT_REACH = 6;
export const HOUR_MS = 3_600_000;

// ─────────────────────────────────────────────────────── requests (6.3) ──

export const REQUESTS = {
  open: 3,
  /** A build request picks among this many of the smallest almanac buildings the island lacks. */
  buildChoices: 5,
  /** Play seconds before a new request replaces a done one. */
  replaceAfter: 240,
  /** The 'collect' request: this many hours of what the island's earners of the kind make now, at least `collectMin` coins. */
  collectHours: 0.5,
  collectMin: 10,
  /** The 'job' request: how many. */
  jobCount: { fishing: 3, harvest: 6 } as Record<'fishing' | 'harvest', number>,
  /** Coins of a reward, by rank. */
  coins: [30, 50, 90, 100, 120, 140] as readonly number[],
  /** Blocks in a reward, by rank. */
  blocks: [6, 8, 12, 10, 10, 10] as readonly number[],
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
  { name: 'City', people: 280, gift: { flag: 1, marble: 20, blocks: 40 } },
  { name: 'Capital', people: 800, gift: { flag: 2 } },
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
  cog: { speed: 8, keel: 4000, buildMs: 30 * 60_000, slip: 6, cargo: 8 },
  galleon: { speed: 11, keel: 12000, buildMs: 3 * HOUR_MS, slip: 8, cargo: 20 },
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
export const HARVEST = {
  square: 2,
  clean: 3,
  /** The harvest season, as positions in the year from the start of spring (src/life/town/chains/harvest.ts: late summer, from 35% through it, and autumn). */
  from: 0.25 + 0.35 * 0.25,
  to: 0.75,
} as const;
/** Where in the year the empire's calendar starts (a new town's: the second day of summer). The session starts the town's clock here. */
export const CALENDAR_START = SEASON.start;
/** Seconds of the calendar in one day-night loop, and in one year (four seasons of SEASON.days loops), as the town's clock has them. */
export const CALENDAR_DAY = TIME.day + TIME.dusk + TIME.night + TIME.dawn;
export const CALENDAR_YEAR = 4 * SEASON.days * CALENDAR_DAY;

/** Where in the year (0 to 1 from the start of spring) the empire's calendar stands. */
export function yearPosition(calendar: number): number {
  const p = CALENDAR_START + calendar / CALENDAR_YEAR;
  return p - Math.floor(p);
}
/** The wheat is ripe and being cut: a harvest request can be done now. */
export function harvestSeason(calendar: number): boolean {
  const p = yearPosition(calendar);
  return p >= HARVEST.from && p < HARVEST.to;
}

// ───────────────────────────────────────────────────────── budgets (12) ──

export const BUDGET = { seeMs: 2, tickMs: 0.05 } as const;
