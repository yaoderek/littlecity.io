// The empire's rules (design 7): createEmpire() returns the `Empire` of src/empire/lights-api.ts that the
// town, the interface and the shell use. Owner: Rules.
//
// Pure: it never reads the clock, the DOM or storage. Time comes in through tick(now, play), the town
// through see(); what it holds is plain data, given out by snapshot() and taken back by createEmpire().

import { key, keyX, keyZ, type CellKey, type EdgeKey } from '@/core/grid';
import { rand } from '@/core/rand';
import { COLLECTION } from '@/guide/collection';
import type { Edit, World } from '@/core/world';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { ruinedStructures } from '@/resolve/ruins';
import { BEACON_REACH, FIRE_REACH, type Light, type LightMask } from '../light';
import { SPECIAL_PIECES, WANTS, type ChainLink, type Deal, type Empire, type EarnedWhy, type EmpireEvents, type Find, type Gathering, type BigDayKind, type NationId, type Power, type ShipKind, type SparGrant, type Town, type Trade, type TownState, type Goal, type Producer, type ProducerKind, type Ripe, type SpecialPiece, type Want } from '../lights-api';
import { findLinks, MADE_FROM, type Link } from './chains';
import { editCost, edgesOf, spentIn, squaresToBlocks, type Cost, type Spent } from './blocks';
import { awayEarnings, awayHours } from './away';
import { GIFTS, goalOf, LAST_RULED } from './chapters';
import { entryAt, madeCost, newlyMade, playerContents, prizeFor, suggest } from './discover';
import { findProducers, type Found } from './gold';
import { raidSize, stolenFrom } from './raids';
import { assaultSize, fortNow } from './war';
import { findWalks, homesFor, staff, type Home, type Walks } from './staff';
import { ownerOf, type Owner } from './own';
import { householdOf } from '@/rules/life/people.lib';
import { drawDeals, giftStanding, stanceOf } from './towns';
import { countWants, happinessOf, lowestOf, wantsOf, type WantCounts } from './happiness';
import {
  AWAY_MIN,
  BARN_REACH,
  ASSAULT,
  BRIDGE,
  FORT_REACH,
  FORT_REBUILD,
  FORTS,
  JOIN,
  SHIP_WAR,
  SQUAD,
  TIMBER_STAND,
  BLOCK_WORKS,
  SHIP_KINDS,
  SHIP_ROUTE,
  SHIPS,
  FLAG_TOWN,
  CARRY,
  PENCIL,
  BIG,
  TAUGHT,
  WORK_REACH,
  FIRE_LEVELS,
  SWELL,
  MEND,
  POWER,
  RAID,
  RATE,
  STANDING,
  TRADE,
  BEACON,
  BOAT_REPAIR,
  SALVAGE,
  BLOCK_PRICE,
  BOAT_EVERY,
  CHAIN_UNIT,
  GATHER_TIMEOUT,
  GOOD_VALUE,
  RIPE_BY_JOB,
  RIPE_GOLDEN,
  RIPE_MIN,
  RIPE_SECONDS,
  RIPEN,
  BOAT_MAX,
  FIRST_BOAT,
  BOAT_SIGHTED,
  BOAT_GROWTH,
  COIN_SECONDS,
  COIN_SUMS,
  FIRE_NIGHT,
  FIRST_SETTLERS,
  FOODS,
  HAPPY_TO_ARRIVE,
  JOB,
  MAX_TICK,
  SPECIAL,
  START_HAPPINESS,
  TOWN_DAY,
  BLOCK_EASE,
  WRECK_BLOCKS,
} from './tuning';

/** What is saved (version 1). Plain data: numbers, strings, arrays, records. */
export interface LightsState {
  v: 1;
  seed: number;
  gold: number;
  /** Blocks come in from the wreck, discoveries, felling, salvage and purchase: their sum. */
  blocksIn: number;
  /** Costs written off (ruins erased): blocks, squares, specials. */
  lost: { blocks: number; squares: number; specials: Partial<Record<SpecialPiece, number>> };
  /** Specials bought or given, in all. */
  owned: Partial<Record<SpecialPiece, number>>;
  /** How many of each were bought (prices rise with it); blocks bought. */
  bought: { blocks: number; specials: Partial<Record<SpecialPiece, number>> };
  /** The world's next placing order when the empire first saw it (null: not seen yet); and its natural edges. */
  baseSeq: number | null;
  naturalEdges: EdgeKey[];
  people: number;
  chapter: number;
  /** Seconds of play in all. */
  played: number;
  /** The clock (ms) at the last tick. */
  now: number;
  /** Seconds of play when the first house stood (null: not yet). */
  houseAt: number | null;
  /** Seconds of play when the last boat landed, and since when homes have stood empty (null: none). */
  lastBoat: number | null;
  emptySince: number | null;
  /** Gold each producer has made that has not yet risen as a coin, by key. */
  made: Record<string, number>;
  /** Almanac entries made (discovery paid). */
  discovered: string[];
  raided: boolean;
  /** Seconds each grower has ripened towards its next bonus, by key; and the growers whose bonus is ripe. */
  grow: Record<string, number>;
  ripe: string[];
  /** Gatherings under way: paid at their last stop, or when `due` (seconds of play) comes. */
  carrying: { id: number; gold: number; at: CellKey; last: number; due: number; deal?: { town: string; index: number } }[];
  nextGathering: number;
  /** Chapter 3: the boat repaired; finds seen, salvaged, relit (with their column, for their light), mended. */
  boatRepaired: boolean;
  seen: string[];
  salvaged: string[];
  relit: { id: string; x: number; z: number }[];
  mended: { id: string; x: number; z: number }[];
  /**
   * Round A: the first night as the sky gives it, and its fire: before it falls, through it (with how far), or
   * done; where the fire was last made bright, burnt bright all night, fell to embers; spars left, grants given.
   */
  night: {
    first: 'before' | 'night' | 'done';
    progress: number;
    brightAt: number;
    allNight: boolean;
    embers: boolean;
    spars: number;
    grants: number;
    survivorOwed: boolean;
  };
  /** Stage 4: the player's ships (building on clock time from `startedAt`), a ship ever launched, the blocks the sawpits and quarries are cutting. */
  ships: { id: number; kind: ShipKind; state: 'building' | 'idle' | 'route'; startedAt: number; yard: string; route: string | null; inFleet?: boolean }[];
  /** Stage 5a: squads; the flagship; bridges' gold taken and whether one was ever built; the nations; the expedition under way; forts taken. */
  squads: { id: number; barracks: string; town: string; state: 'training' | 'ready' | 'aboard' | 'ashore'; ship: number | null; startedAt: number }[];
  nextSquad: number;
  flagship: number | null;
  bridgeCharged: number;
  bridgeBuilt: boolean;
  nations: Partial<Record<NationId, { noticed: boolean; nextAt: number | null; count: number; under: { id: number; startedAt: number } | null; weakUntil: number; lost: number; rebuiltAt: number; beaten: boolean }>>;
  expedition: { nation: NationId; ships: number[]; squads: number[]; phase: 'sailing' | 'battle' | 'landing' } | null;
  forts: { id: NationId; x: number; z: number }[];
  nextShip: number;
  launchedEver: boolean;
  cut: Record<string, number>;
  /** Round A: big days: which began (kind@day), and their effects' days. */
  big: { begun: string[]; showDay: number | null; weddingDay: number | null; supperDay: number | null; supperFeeds: number | null; harvestDay: number | null };
  /** Round A: goes done by hand toward each trade, and the trades taught (the learner's home; the woodcutter's next tree). */
  hands: Partial<Record<Trade, number>>;
  taught: Partial<Record<Trade, { home: CellKey; next: number }>>;
  /** Round A: a settlers' boat whose sail has shown: how many aboard, and when she lands (seconds of play). */
  sail: { n: number; landsAt: number } | null;
  /** Round A: the landing's fire: how far it has been built up, and where it stands. */
  fire: { level: number; x: number | null; z: number | null };
  /** Round A: how long each ripe bubble has waited (play, and time away). */
  swell: Record<string, { play: number; away: number }>;
  /** Round A: trees felled by hand or by a woodcutter, and when each grows back (seconds of play). */
  stumps: { at: CellKey; back: number }[];
  /** When the bought blocks' price last eased (or a block was bought): seconds of play. */
  eased: number;
  /** Stage 3: each town's standing, met, and the gifts given this town day. */
  towns: Record<string, { met: boolean; standing: number; giftDay: number; given: number; joined?: boolean; friendlySince?: number }>;
  /** The first town's trader: when she next lands (seconds of play), her calls so far, and her call now. */
  trader: { nextAt: number | null; calls: number; here: { town: string; deals: Deal[]; leavesAt: number } | null; fish: { town: string; index: number } | null };
  /** A deal has been done (chapter 4's first part). */
  traded: boolean;
  /** Raids: when the next sets out, how many have come, the one under way; a raid's ruins owed a mend; chapter 4's second part. */
  raid: { nextAt: number | null; count: number; nextId: number; under: { id: number; startedAt: number; first: boolean } | null; owed: boolean; answered: boolean };
  /** Seconds of play at the last input (null: none yet this session counts as untouched). */
  lastTouch: number | null;
  /** Powers held, and bought in all (prices rise). */
  powers: Partial<Record<Power, number>>;
  powersBought: Partial<Record<Power, number>>;
  /** The mini-games played this town day, for their taper. */
  jobs: { day: number; goes: Record<string, number> };
}

export function newState(seed: number, now: number): LightsState {
  return {
    v: 1,
    seed,
    gold: 0,
    blocksIn: WRECK_BLOCKS,
    lost: { blocks: 0, squares: 0, specials: {} },
    owned: {},
    bought: { blocks: 0, specials: {} },
    baseSeq: null,
    naturalEdges: [],
    people: 0,
    chapter: 1,
    played: 0,
    now,
    houseAt: null,
    lastBoat: null,
    emptySince: null,
    made: {},
    discovered: [],
    raided: false,
    grow: {},
    ripe: [],
    carrying: [],
    nextGathering: 1,
    jobs: { day: 0, goes: {} },
    boatRepaired: false,
    seen: [],
    salvaged: [],
    relit: [],
    mended: [],
    night: { first: 'before', progress: 0, brightAt: 0, allNight: false, embers: false, spars: FIRE_NIGHT.spars, grants: 0, survivorOwed: false },
    ships: [],
    nextShip: 1,
    squads: [],
    nextSquad: 1,
    flagship: null,
    bridgeCharged: 0,
    bridgeBuilt: false,
    nations: {},
    expedition: null,
    forts: [],
    launchedEver: false,
    cut: {},
    big: { begun: [], showDay: null, weddingDay: null, supperDay: null, supperFeeds: null, harvestDay: null },
    hands: {},
    taught: {},
    sail: null,
    fire: { level: 0, x: null, z: null },
    swell: {},
    stumps: [],
    eased: 0,
    towns: {},
    trader: { nextAt: null, calls: 0, here: null, fish: null },
    traded: false,
    raid: { nextAt: null, count: 0, nextId: 1, under: null, owed: false, answered: false },
    lastTouch: null,
    powers: {},
    powersBought: {},
  };
}

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const counts = (x: unknown): Partial<Record<SpecialPiece, number>> => {
  const out: Partial<Record<SpecialPiece, number>> = {};
  if (x && typeof x === 'object') for (const p of SPECIAL_PIECES) if (num((x as Record<string, unknown>)[p], 0) > 0) out[p] = num((x as Record<string, unknown>)[p], 0);
  return out;
};

/** A saved state read back; anything missing or broken takes its new value (never throws). */
export function readState(saved: unknown, seed: number, now: number): LightsState {
  const s = newState(seed, now);
  if (!saved || typeof saved !== 'object' || (saved as { v?: unknown }).v !== 1) return s;
  const o = saved as Partial<Record<keyof LightsState, unknown>>;
  const lost = (o.lost ?? {}) as Record<string, unknown>;
  const bought = (o.bought ?? {}) as Record<string, unknown>;
  s.seed = num(o.seed, seed);
  s.gold = Math.max(0, num(o.gold, 0));
  s.blocksIn = num(o.blocksIn, WRECK_BLOCKS);
  s.lost = { blocks: num(lost.blocks, 0), squares: num(lost.squares, 0), specials: counts(lost.specials) };
  s.owned = counts(o.owned);
  s.bought = { blocks: num(bought.blocks, 0), specials: counts(bought.specials) };
  s.baseSeq = o.baseSeq === null ? null : num(o.baseSeq, 0);
  s.naturalEdges = Array.isArray(o.naturalEdges) ? o.naturalEdges.filter((e): e is number => typeof e === 'number') : [];
  s.people = Math.max(0, Math.floor(num(o.people, 0)));
  s.chapter = Math.max(1, Math.floor(num(o.chapter, 1)));
  s.played = Math.max(0, num(o.played, 0));
  s.now = num(o.now, now);
  s.houseAt = o.houseAt === null || o.houseAt === undefined ? null : num(o.houseAt, 0);
  s.lastBoat = o.lastBoat === null || o.lastBoat === undefined ? null : num(o.lastBoat, 0);
  s.emptySince = o.emptySince === null || o.emptySince === undefined ? null : num(o.emptySince, 0);
  s.made = {};
  if (o.made && typeof o.made === 'object') for (const [k, v] of Object.entries(o.made)) if (num(v, -1) >= 0) s.made[k] = v as number;
  s.discovered = Array.isArray(o.discovered) ? o.discovered.filter((e): e is string => typeof e === 'string') : [];
  s.raided = o.raided === true;
  if (o.grow && typeof o.grow === 'object') for (const [k, v] of Object.entries(o.grow)) if (num(v, -1) >= 0) s.grow[k] = v as number;
  s.ripe = Array.isArray(o.ripe) ? o.ripe.filter((e): e is string => typeof e === 'string') : [];
  if (Array.isArray(o.carrying))
    for (const c of o.carrying as Record<string, unknown>[]) if (c && num(c.gold, -1) >= 0) {
        const d = c.deal as { town?: unknown; index?: unknown } | undefined;
        s.carrying.push({ id: num(c.id, 0), gold: num(c.gold, 0), at: num(c.at, 0), last: num(c.last, 0), due: num(c.due, 0), ...(d && typeof d.town === 'string' ? { deal: { town: d.town, index: num(d.index, 0) } } : {}) });
      }
  const jobs = (o.jobs ?? {}) as { day?: unknown; goes?: unknown };
  s.jobs = { day: num(jobs.day, 0), goes: {} };
  if (jobs.goes && typeof jobs.goes === 'object') for (const [k, v] of Object.entries(jobs.goes)) if (num(v, -1) >= 0) s.jobs.goes[k] = v as number;
  s.boatRepaired = o.boatRepaired === true;
  const ids = (x: unknown) => (Array.isArray(x) ? x.filter((e): e is string => typeof e === 'string') : []);
  const cols = (x: unknown) =>
    Array.isArray(x) ? (x as Record<string, unknown>[]).filter((e) => e && typeof e.id === 'string').map((e) => ({ id: e.id as string, x: num(e.x, 0), z: num(e.z, 0) })) : [];
  s.seen = ids(o.seen);
  s.salvaged = ids(o.salvaged);
  s.relit = cols(o.relit);
  s.mended = cols(o.mended);
  const rec = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' ? (x as Record<string, unknown>) : {});
  // Round A (absent in older saves: the defaults stand). A save from before the sky ran the first night: past
  // chapter 1, or inside the old timed night (a house stood), opens with the night passed.
  const nt = rec(o.night);
  if (typeof nt.first === 'string' && ['before', 'night', 'done'].includes(nt.first)) {
    s.night = {
      first: nt.first as 'before' | 'night' | 'done',
      progress: num(nt.progress, 0),
      brightAt: num(nt.brightAt, 0),
      allNight: nt.allNight === true,
      embers: nt.embers === true,
      spars: Math.max(0, num(nt.spars, 0)),
      grants: Math.max(0, num(nt.grants, 0)),
      survivorOwed: nt.survivorOwed === true,
    };
  } else if (s.chapter > 1 || s.houseAt !== null) s.night = { ...s.night, first: 'done', spars: 0 };
  s.stumps = Array.isArray(o.stumps) ? (o.stumps as Record<string, unknown>[]).filter((t) => t && typeof t.at === 'number').map((t) => ({ at: t.at as number, back: num(t.back, 0) })) : [];
  s.eased = num(o.eased, s.played);
  for (const tr of ['woodcutter', 'fisher', 'gatherer'] as const) {
    const h = num(rec(o.hands)[tr], 0);
    if (h > 0) s.hands[tr] = h;
    const t = rec(o.taught)[tr];
    if (t && typeof rec(t).home === 'number') s.taught[tr] = { home: rec(t).home as number, next: num(rec(t).next, 0) };
  }
  // Stage 4 (absent in older saves: the defaults stand).
  if (Array.isArray(o.ships))
    for (const x of o.ships as Record<string, unknown>[]) {
      if (!x || !SHIP_KINDS.includes(x.kind as ShipKind)) continue;
      const state = x.state === 'building' || x.state === 'route' ? x.state : 'idle';
      s.ships.push({ id: num(x.id, 0), kind: x.kind as ShipKind, state, startedAt: num(x.startedAt, 0), yard: typeof x.yard === 'string' ? x.yard : '', route: typeof x.route === 'string' ? x.route : null });
    }
  s.nextShip = Math.max(1, num(o.nextShip, 1), ...s.ships.map((x) => x.id + 1));
  s.launchedEver = o.launchedEver === true;
  // Stage 5a (absent in older saves: the defaults stand).
  for (const [i, x] of (Array.isArray(o.ships) ? (o.ships as Record<string, unknown>[]) : []).entries()) if (s.ships[i] && x?.inFleet === true) s.ships[i]!.inFleet = true;
  if (Array.isArray(o.squads))
    for (const q of o.squads as Record<string, unknown>[]) {
      if (!q || typeof q.barracks !== 'string') continue;
      const state = q.state === 'training' || q.state === 'aboard' || q.state === 'ashore' ? q.state : 'ready';
      s.squads.push({ id: num(q.id, 0), barracks: q.barracks, town: typeof q.town === 'string' ? q.town : 'landing', state, ship: typeof q.ship === 'number' ? q.ship : null, startedAt: num(q.startedAt, 0) });
    }
  s.nextSquad = Math.max(1, num(o.nextSquad, 1), ...s.squads.map((q) => q.id + 1));
  s.flagship = typeof o.flagship === 'number' ? o.flagship : null;
  s.bridgeCharged = Math.max(0, num(o.bridgeCharged, 0));
  s.bridgeBuilt = o.bridgeBuilt === true;
  for (const id of NATION_IDS) {
    const n = rec(rec(o.nations)[id]);
    if (n.noticed !== true && n.beaten !== true) continue;
    const u = n.under ? rec(n.under) : null;
    s.nations[id] = {
      noticed: n.noticed === true,
      nextAt: n.nextAt === null || n.nextAt === undefined ? null : num(n.nextAt, 0),
      count: Math.max(0, num(n.count, 0)),
      under: u ? { id: num(u.id, 0), startedAt: num(u.startedAt, 0) } : null,
      weakUntil: num(n.weakUntil, 0),
      lost: Math.max(0, num(n.lost, 0)),
      rebuiltAt: num(n.rebuiltAt, 0),
      beaten: n.beaten === true,
    };
  }
  const ex = o.expedition ? rec(o.expedition) : null;
  if (ex && NATION_IDS.includes(ex.nation as NationId)) {
    const nums = (x: unknown) => (Array.isArray(x) ? x.filter((v): v is number => typeof v === 'number') : []);
    const phase = ex.phase === 'battle' || ex.phase === 'landing' ? ex.phase : 'sailing';
    s.expedition = { nation: ex.nation as NationId, ships: nums(ex.ships), squads: nums(ex.squads), phase };
  }
  if (Array.isArray(o.forts)) for (const f of o.forts as Record<string, unknown>[]) if (f && NATION_IDS.includes(f.id as NationId)) s.forts.push({ id: f.id as NationId, x: num(f.x, 0), z: num(f.z, 0) });
  for (const [k, v] of Object.entries(rec(o.cut))) if (num(v, -1) >= 0) s.cut[k] = v as number;
  const bg = rec(o.big);
  const dayOf = (x: unknown) => (typeof x === 'number' ? x : null);
  s.big = {
    begun: Array.isArray(bg.begun) ? bg.begun.filter((x): x is string => typeof x === 'string') : [],
    showDay: dayOf(bg.showDay),
    weddingDay: dayOf(bg.weddingDay),
    supperDay: dayOf(bg.supperDay),
    supperFeeds: dayOf(bg.supperFeeds),
    harvestDay: dayOf(bg.harvestDay),
  };
  const sl = o.sail ? rec(o.sail) : null;
  s.sail = sl ? { n: Math.max(0, num(sl.n, 0)), landsAt: num(sl.landsAt, 0) } : null;
  const fr = rec(o.fire);
  s.fire = { level: Math.max(0, Math.min(FIRE_LEVELS.length, Math.floor(num(fr.level, 0)))), x: typeof fr.x === 'number' ? fr.x : null, z: typeof fr.z === 'number' ? fr.z : null };
  for (const [k, v] of Object.entries(rec(o.swell))) s.swell[k] = { play: num(rec(v).play, 0), away: num(rec(v).away, 0) };
  // Stage 3 (absent in older saves: the defaults stand).
  for (const [id, t] of Object.entries(rec(o.towns))) {
    const v = rec(t);
    s.towns[id] = {
      met: v.met === true,
      standing: Math.max(0, Math.min(100, num(v.standing, STANDING.start))),
      giftDay: num(v.giftDay, 0),
      given: num(v.given, 0),
      ...(v.joined === true ? { joined: true } : {}),
      ...(typeof v.friendlySince === 'number' ? { friendlySince: v.friendlySince } : {}),
    };
  }
  const tr = rec(o.trader);
  const here = tr.here ? rec(tr.here) : null;
  s.trader = {
    nextAt: tr.nextAt === null || tr.nextAt === undefined ? null : num(tr.nextAt, 0),
    calls: Math.max(0, num(tr.calls, 0)),
    here: here && typeof here.town === 'string' && Array.isArray(here.deals) ? { town: here.town, deals: here.deals as Deal[], leavesAt: num(here.leavesAt, 0) } : null,
    fish: tr.fish && typeof rec(tr.fish).town === 'string' ? { town: rec(tr.fish).town as string, index: num(rec(tr.fish).index, 0) } : null,
  };
  s.traded = o.traded === true;
  const rd = rec(o.raid);
  const under = rd.under ? rec(rd.under) : null;
  s.raid = {
    nextAt: rd.nextAt === null || rd.nextAt === undefined ? null : num(rd.nextAt, 0),
    count: Math.max(0, num(rd.count, 0)),
    nextId: Math.max(1, num(rd.nextId, 1)),
    under: under ? { id: num(under.id, 0), startedAt: num(under.startedAt, 0), first: under.first === true } : null,
    owed: rd.owed === true,
    answered: rd.answered === true,
  };
  s.lastTouch = o.lastTouch === null || o.lastTouch === undefined ? null : num(o.lastTouch, 0);
  for (const pw of ['lightning', 'bomb', 'big-one'] as const) {
    const h = num(rec(o.powers)[pw], 0);
    const b = num(rec(o.powersBought)[pw], 0);
    if (h > 0) s.powers[pw] = h;
    if (b > 0) s.powersBought[pw] = b;
  }
  s.nextGathering = Math.max(1, num(o.nextGathering, 1), ...s.carrying.map((c) => c.id + 1));
  return s;
}

/** Happiness multiplies what the town makes: ×0.6 at 0, ×1 at 50, ×1.5 at 100 (design 7.4). */
export function happinessFactor(h: number): number {
  const c = Math.max(0, Math.min(100, h));
  return c <= 50 ? 0.6 + (0.4 * c) / 50 : 1 + (0.5 * (c - 50)) / 50;
}

/** The round sum a producer's coin is: the smallest of COIN_SUMS at least COIN_SECONDS of its rate. */
export function coinOf(rate: number): number {
  const want = rate * COIN_SECONDS;
  for (const c of COIN_SUMS) if (c >= want) return c;
  return COIN_SUMS[COIN_SUMS.length - 1]!;
}

/** A relit beacon's great light (design 6: reach 16). */
const beaconLight = (id: string, x: number, z: number): Light => ({ id: `beacon:${id}`, x, z, great: true, reach: BEACON_REACH });

/** The nations, in the order the player meets them. */
const NATION_IDS: readonly NationId[] = ['red-sails', 'iron-fleet', 'grey-court'];

/** The producers that sell what reaches them (a load every CARRY.sellEvery seconds). */
const SELLERS = new Set<ProducerKind>(['stall', 'shop', 'inn', 'bakery']);

/** The rock fisher's key among the producers. */
const FISHER_KEY = 'fisher@taught';

/** What each spar brings to the edge of the light, in order (Round A, proposal 5). */
const SPAR_GRANTS: readonly SparGrant[] = ['barrel', 'survivor', 'chest', 'far-light', 'cat'];

/** Growers ripen bonuses (design 7.2). */
const GROWERS = new Set<ProducerKind>(['wheat-field', 'orchard', 'paddock', 'herb-garden', 'hives']);

type Listener = (p: unknown) => void;

export function createEmpire(seed: number, saved: unknown | null, now: number): Empire {
  const s = readState(saved, seed, now);
  const listeners = new Map<keyof EmpireEvents, Set<Listener>>();
  const emit = <E extends keyof EmpireEvents>(e: E, p: EmpireEvents[E]): void => {
    const set = listeners.get(e);
    if (set) for (const fn of [...set]) fn(p);
  };

  // What the last see() found.
  let world: World | null = null;
  let spent: Spent | null = null;
  let found: Found[] = [];
  let homes = 0;
  let homesAll = 0;
  let homeList: Home[] = [];
  /** Stage 5a: where the sea is; the bridges' squares (columns); the barracks; the nations' forts. */
  let isWater: ((x: number, z: number) => boolean) | null = null;
  let bridgeSquares = new Set<number>();
  let barracksList: { key: string; at: CellKey; town: string }[] = [];
  /** What is the player's (the last look's). */
  let owner: Owner | null = null;
  let ownerWorld: World | null = null;
  let ownerMask: LightMask | null = null;
  let ownerKey = '';
  /** Stage 4: the shipyards standing. */
  let yardList: { key: string; at: CellKey; slip: number }[] = [];
  /** Stage 4: the player's own towns, which town each house and producer belongs to, and each town's wants, people, happiness. */
  let homeTownsAt: { id: string; x: number; z: number; flag: CellKey }[] = [];
  let houseTown = new Map<number, number>();
  let producerTown = new Map<string, number>();
  let countsIn: WantCounts[] = [];
  let townHappy: number[] = [];
  let townPeople: number[] = [];
  /** Loads waiting at each producer's door or counter (Stage 4). */
  let waiting = new Map<string, number>();
  /** Big days on now, and the plaza whose market is on. */
  let bigNow: { kind: BigDayKind; at: CellKey; from: number; lasts: number }[] = [];
  let bigOn: { market?: number } = {};
  /** Plazas by size (cells), and a chapel's cell, for the big days. */
  let plazaSize = new Map<number, number>();
  let chapelAt: CellKey | null = null;
  /** Trees standing in the light (for the woodcutter). */
  let trees: CellKey[] = [];
  let walks: Walks = { nav: null, at: new Map(), door: new Map() };
  let lastMask: LightMask | null = null;
  const findsById = new Map<string, Find>();
  let townList: Town[] = [];
  /** The suggestion the town has pencilled on the ground, where, and since when (not saved). */
  let pencilled: { entry: string; at: CellKey; since: number } | null = null;
  /** The first house's cell (where trade lands when there is no producer yet). */
  let firstHome: CellKey | null = null;
  let flags = 0;
  let natural = new Set<EdgeKey>(s.naturalEdges);
  // Staffing and rates, worked out again whenever people, producers or happiness change.
  let list: Producer[] = [];
  let byKey = new Map<string, Producer>();
  let allLinks: Link[] = [];
  /** The links last found, and what they were found from (see's look). */
  let linksOf: { nav: DressingPlan['nav'] | null; key: string; links: Link[] } | null = null;
  let links: ChainLink[] = [];
  let rate = 0;
  let happiness = START_HAPPINESS;
  let wants: Record<Want, number | null> = { food: null, green: null, fun: null, pride: null, safety: null };
  let counts: WantCounts = { green: 0, fun: 0, pride: 0, guards: 0, ruins: 0 };
  // Time: `play` counts only by its differences; the first tick of a session anchors it.
  let lastPlay: number | null = null;
  let lastNow: number | null = null;
  // Time away not yet paid (seconds): paid once the town has been seen.
  let awaySeconds = saved && s.now < now ? (now - s.now) / 1000 : 0;
  let halls = 0;
  let warehouses = 0;
  let seen = false;

  /** People counted: those whose homes stand on clear land (a lost light's people sleep with its land). */
  function awake(): number {
    return Math.min(s.people, homes);
  }
  function restaff(): void {
    // Hands wanted: each worker takes the shut producer nearest their door by walk (Round A, proposal 3).
    // The taught trades (woodcutter, fisher, gatherer) are hands added: they never take a worker from a building.
    // Stage 4: each of the player's own towns staffs only its own producers, with its own people (homes fill in
    // the order they were built, so the boats land at the town with empty homes).
    const n = Math.max(1, homeTownsAt.length);
    const peopleIn = new Array<number>(n).fill(0);
    let left = awake();
    for (const h of homeList) {
      const k = Math.min(left, h.cap);
      peopleIn[houseTown.get(h.id) ?? 0]! += k;
      left -= k;
    }
    const doorOf = new Map<string, CellKey>();
    for (let t = 0; t < n; t++) {
      const fs = found.filter((p) => (producerTown.get(p.key) ?? 0) === t);
      const hs = homeList.filter((h) => (houseTown.get(h.id) ?? 0) === t);
      for (const [k, d] of staff(fs, hs, walks, peopleIn[t]!)) doorOf.set(k, d);
    }
    const staffed = new Set<string>(doorOf.keys());
    const at = new Map<string, CellKey>(found.map((p) => [p.key, p.at]));
    const kindOf = new Map<string, ProducerKind>(found.map((p) => [p.key, p.kind]));
    // What arrives where: a made good (loaves) is worth only as much as its own input (flour) reaches its maker.
    const input = new Map<string, number>();
    for (const l of allLinks) if (staffed.has(l.from) && staffed.has(l.to)) input.set(`${l.to}|${l.good}`, Math.max(input.get(`${l.to}|${l.good}`) ?? 0, l.share));
    const bonus = new Map<string, number>();
    links = [];
    // A seller sells a load every CARRY.sellEvery seconds: what else arrives waits at its counter (Stage 4).
    const working = allLinks.filter((l) => staffed.has(l.from) && staffed.has(l.to));
    const arriving = new Map<string, number>();
    for (const l of working) if (SELLERS.has(kindOf.get(l.to)!)) arriving.set(l.to, (arriving.get(l.to) ?? 0) + l.carried);
    const sells = 60 / CARRY.sellEvery;
    waiting = new Map();
    for (const [k, a] of arriving) if (a > sells) waiting.set(k, Math.min(CARRY.stack, Math.round((CARRY.stack * (a - sells)) / a)));
    for (const l of working) {
      const sold = SELLERS.has(kindOf.get(l.to)!) ? Math.min(1, sells / Math.max(sells, arriving.get(l.to) ?? 0)) : 1;
      const share = l.share * sold;
      // Loads made and not carried stack at the source's door.
      if (l.share < 1) waiting.set(l.from, Math.max(waiting.get(l.from) ?? 0, Math.min(CARRY.stack, Math.round(CARRY.stack * (1 - l.share)))));
      const from = MADE_FROM[l.good];
      const fed = from ? (input.get(`${l.from}|${from}`) ?? 0) : 1;
      const worth = CHAIN_UNIT * GOOD_VALUE[l.good] * share * fed;
      if (worth <= 0) continue;
      bonus.set(l.to, (bonus.get(l.to) ?? 0) + worth);
      links.push({ from: l.from, to: l.to, fromAt: at.get(l.from)!, toAt: at.get(l.to)!, good: l.good, steps: l.steps, share, rate: worth, cart: l.cart, made: l.made, carried: l.carried * sold });
    }
    // A taught rock fisher carries the catch to the nearest staffed stall within WORK_REACH steps (proposal 11).
    const fisher = s.taught.fisher;
    if (fisher) {
      let best: Found | null = null;
      let bd = WORK_REACH + 1;
      for (const p of found) {
        if (p.kind !== 'stall' || !staffed.has(p.key)) continue;
        const d = Math.abs(keyX(p.at) - keyX(fisher.home)) + Math.abs(keyZ(p.at) - keyZ(fisher.home));
        if (d < bd) {
          bd = d;
          best = p;
        }
      }
      if (best) {
        bonus.set(best.key, (bonus.get(best.key) ?? 0) + TAUGHT.fisherRate);
        links.push({ from: FISHER_KEY, to: best.key, fromAt: fisher.home, toAt: best.at, good: 'fish', steps: bd, share: 1, rate: TAUGHT.fisherRate });
      }
    }
    // The wants of each town, now that what reaches where is known; then each town's happiness multiplies its
    // producers. The empire's happiness is the average over its people (design 7.3).
    const today = Math.floor(s.played / TOWN_DAY);
    const happyIn = new Array<number>(n).fill(START_HAPPINESS);
    const wantsIn: Record<Want, number | null>[] = [];
    for (let t = 0; t < n; t++) {
      const foods = new Set<string>();
      for (const l of links) if ((FOODS as readonly string[]).includes(l.good) && (producerTown.get(l.to) ?? 0) === t) foods.add(l.good);
      const market = found.some((p) => staffed.has(p.key) && (producerTown.get(p.key) ?? 0) === t && (p.kind === 'stall' || p.kind === 'inn'));
      // Big days: a harvest supper doubles the food the next town day; a show meets fun for the rest of its day;
      // a wedding lifts happiness until the next town day (Round A, proposal 4).
      const kinds = foods.size + (market ? 1 : 0);
      const w = wantsOf(countsIn[t] ?? counts, peopleIn[t]!, s.big.supperFeeds === today ? kinds * 2 : kinds, s.raided);
      if (s.big.showDay === today && w.fun !== null) w.fun = 1;
      wantsIn.push(w);
      happyIn[t] = Math.min(100, happinessOf(w, START_HAPPINESS) + (s.big.weddingDay === today ? BIG.weddingHappiness : 0));
    }
    const all = peopleIn.reduce((a, b) => a + b, 0);
    happiness = all > 0 ? Math.round(peopleIn.reduce((a, p, t) => a + p * happyIn[t]!, 0) / all) : happyIn[0]!;
    wants = { food: null, green: null, fun: null, pride: null, safety: null };
    for (const want of WANTS) {
      let sum = 0;
      let weight = 0;
      wantsIn.forEach((w, t) => {
        if (w[want] === null) return;
        sum += w[want]! * Math.max(1, peopleIn[t]!);
        weight += Math.max(1, peopleIn[t]!);
      });
      wants[want] = weight > 0 ? sum / weight : null;
    }
    townHappy = happyIn;
    townPeople = peopleIn;
    const factorOf = (key: string) => happinessFactor(happyIn[producerTown.get(key) ?? 0]!);
    const f = happinessFactor(happiness);
    for (const l of links) l.rate *= factorOf(l.to);
    rate = 0;
    list = found.map((p) => {
      const on = staffed.has(p.key);
      const marketDay = bigOn.market !== undefined && p.plaza === bigOn.market && (p.kind === 'stall' || p.kind === 'shop' || p.kind === 'inn' || p.kind === 'bakery');
      const r = on ? (p.base + (bonus.get(p.key) ?? 0)) * factorOf(p.key) * (marketDay ? BIG.marketMultiplier : 1) : 0;
      rate += r;
      return { key: p.key, kind: p.kind, at: p.at, rate: r, staffed: on, worker: doorOf.get(p.key) ?? null, waiting: on ? (waiting.get(p.key) ?? 0) : 0 };
    });
    // A friendly town's route pays a steady rate (no workers of the player's: her crew sails it).
    const shore = landingAt();
    for (const t of townList) {
      if (stanceOf(townOf(t.id).standing) !== 'friendly' || shore === null) continue;
      const r = RATE.route * f;
      rate += r;
      list.push({ key: `route@${t.id}`, kind: 'route', at: shore, rate: r, staffed: true, worker: null });
    }
    // A ship of the player's on a route to a friendly town (Stage 4): about two good stalls, growing with standing.
    for (const sh of s.ships) {
      if (sh.state !== 'route' || sh.route === null || shore === null) continue;
      const r = SHIP_ROUTE.rate * (townOf(sh.route).standing / STANDING.friendly) * f;
      rate += r;
      list.push({ key: `ship@${sh.id}`, kind: 'route', at: shore, rate: r, staffed: true, worker: null });
    }
    // The rock fisher is a worker of the town, earning through the stall she feeds.
    if (s.taught.fisher) list.push({ key: FISHER_KEY, kind: 'fisher', at: s.taught.fisher.home, rate: 0, staffed: true, worker: s.taught.fisher.home });
    byKey = new Map(list.map((p) => [p.key, p]));
  }

  // ── ripe bonuses ──
  function golden(key: string): boolean {
    return links.some((l) => l.from === key && l.share >= 1);
  }
  /** Seconds a ripe bubble has waited (play up to SWELL.playMax, and time away up to the away limit). */
  function waited(key: string): number {
    const w = s.swell[key];
    return w ? Math.min(SWELL.playMax, w.play) + w.away : 0;
  }
  /** A bubble's size by how long it has waited: plain, plump, heavy, bursting (Round A, proposal 10). */
  function sizeOf(key: string): 0 | 1 | 2 | 3 {
    const t = waited(key);
    return t >= SWELL.sizes[3] ? 3 : t >= SWELL.sizes[2] ? 2 : t >= SWELL.sizes[1] ? 1 : 0;
  }
  function ripeGold(p: Producer): number {
    // Its worth when it ripens, and half its grower's rate for every second it has waited since.
    const swell = SWELL.perSecond * p.rate * waited(p.key);
    return Math.round((Math.max(RIPE_MIN, RIPE_SECONDS * p.rate) + swell) * (golden(p.key) ? RIPE_GOLDEN : 1));
  }
  /** The taught gatherer picks plump bubbles within TAUGHT.reach columns of home. */
  function gathererFor(p: Producer): boolean {
    const g = s.taught.gatherer;
    return !!g && (keyX(g.home) - keyX(p.at)) ** 2 + (keyZ(g.home) - keyZ(p.at)) ** 2 <= TAUGHT.reach * TAUGHT.reach;
  }
  function barnFor(p: Producer): Producer | null {
    const x = keyX(p.at), z = keyZ(p.at);
    for (const b of list) if (b.kind === 'barn' && b.staffed && (keyX(b.at) - x) ** 2 + (keyZ(b.at) - z) ** 2 <= BARN_REACH * BARN_REACH) return b;
    return null;
  }
  function payGold(gold: number, at: CellKey, why: EarnedWhy): void {
    pay(gold, at, why);
  }
  function pay(gold: number, at: CellKey, why: EarnedWhy): void {
    if (gold <= 0) return;
    s.gold += gold;
    emit('earned', { at, gold, why });
  }
  function gather(key: string, by: 'tap' | 'job' | 'auto'): Gathering | null {
    const i = s.ripe.indexOf(key);
    const p = byKey.get(key);
    if (i < 0 || !p) return null;
    let twice = 1;
    if (by === 'tap') {
      const day = Math.floor(s.played / TOWN_DAY);
      if (s.jobs.day !== day) s.jobs = { day, goes: {} };
      const goes = (s.jobs.goes.tap ?? 0) + 1;
      s.jobs.goes.tap = goes;
      twice = handBonus('gatherer', goes);
    }
    const gold = Math.round(ripeGold(p) * (by === 'job' ? RIPE_BY_JOB : 1) * twice);
    const crew = sizeOf(key) + 1;
    s.ripe.splice(i, 1);
    delete s.swell[key];
    const to = links.find((l) => l.from === key);
    const stops: CellKey[] = to ? [p.at, to.toAt] : [p.at];
    const id = s.nextGathering++;
    if (by === 'auto') {
      const barn = barnFor(p);
      pay(gold, barn ? barn.at : p.at, 'gather');
    } else s.carrying.push({ id, gold, at: stops[stops.length - 1]!, last: stops.length - 1, due: s.played + GATHER_TIMEOUT });
    if (by === 'tap') learn('gatherer', p.at);
    if (p.kind === 'wheat-field') s.big.harvestDay = Math.floor(s.played / TOWN_DAY);
    emit('changed', null);
    return { id, key, kind: p.kind, gold, stops, crew };
  }
  function carried(id: number, stop: number): void {
    const i = s.carrying.findIndex((c) => c.id === id);
    if (i < 0) return;
    const c = s.carrying[i]!;
    if (stop < c.last) return;
    s.carrying.splice(i, 1);
    pay(c.gold, c.at, c.deal ? 'deal' : 'gather');
    if (c.deal) dealDone(c.deal.town, c.deal.index);
    emit('changed', null);
  }
  function ripen(dt: number): boolean {
    let changed = false;
    for (const p of list) {
      if (!p.staffed || !GROWERS.has(p.kind)) continue;
      if (s.ripe.includes(p.key)) {
        // A ripe bubble left alone goes on swelling; a barn beside it gathers it once it is plump.
        const w = (s.swell[p.key] ??= { play: 0, away: 0 });
        const before = sizeOf(p.key);
        w.play += dt;
        if (sizeOf(p.key) !== before) changed = true;
        if (sizeOf(p.key) >= 1 && (barnFor(p) || gathererFor(p))) {
          gather(p.key, 'auto');
          changed = true;
        }
        continue;
      }
      const g = (s.grow[p.key] ?? 0) + dt;
      if (g < RIPEN) {
        s.grow[p.key] = g;
        continue;
      }
      s.grow[p.key] = 0;
      s.ripe.push(p.key);
      s.swell[p.key] = { play: 0, away: 0 };
      changed = true;
      emit('ripe', { key: p.key });
    }
    for (let i = s.carrying.length - 1; i >= 0; i--) {
      const c = s.carrying[i]!;
      if (c.due > s.played) continue;
      s.carrying.splice(i, 1);
      pay(c.gold, c.at, c.deal ? 'deal' : 'gather');
      if (c.deal) dealDone(c.deal.town, c.deal.index);
      changed = true;
    }
    return changed;
  }

  function blocksLeft(): number {
    if (!spent) return s.blocksIn - s.lost.blocks - squaresToBlocks(s.lost.squares);
    return s.blocksIn - spent.blocks - s.lost.blocks - squaresToBlocks(spent.squares + s.lost.squares);
  }
  function held(p: SpecialPiece): number {
    return (s.owned[p] ?? 0) - (spent?.specials[p] ?? 0) - (s.lost.specials[p] ?? 0);
  }

  function goal(): Goal {
    return goalOf(s.chapter, {
      houseBuilt: homes > 0 || s.houseAt !== null,
      nightPassed: nightPassed(),
      people: awake(),
      stallEarning: list.some((p) => p.kind === 'stall' && p.staffed && p.rate > 0),
      flags,
      boatRepaired: s.boatRepaired,
      happiness,
      bridge: s.bridgeBuilt,
      squad: s.squads.some((q) => q.state !== 'training'),
      redSails: !!s.nations['red-sails']?.beaten,
      shipyard: yardList.length > 0,
      launched: s.launchedEver,
      beaconsRelit: s.relit.length,
      traded: s.traded,
      raidAnswered: s.raid.answered,
    });
  }
  function nightPassed(): boolean {
    return s.night.first === 'done';
  }
  /** The first night's fire: bright, low, embers by thirds of the night since it was last made bright. */
  function glow(): number {
    const n = s.night;
    if (n.first !== 'night' || n.allNight) return 1;
    const step = Math.min(2, Math.floor(Math.max(0, n.progress - n.brightAt) * 3));
    return FIRE_NIGHT.glow[step]!;
  }
  function sky(part: 'day' | 'dusk' | 'night' | 'dawn', progress: number): void {
    const n = s.night;
    if (n.first === 'before' && part === 'night') n.first = 'night';
    if (n.first !== 'night') return;
    if (part === 'night') {
      n.progress = Math.max(n.progress, Math.min(1, progress));
      if (glow() <= FIRE_NIGHT.glow[2]) n.embers = true;
      return;
    }
    if (part === 'dusk') return;
    // Dawn: the first night is over.
    n.first = 'done';
    n.progress = 1;
    n.spars = 0;
    if (!n.embers) {
      s.blocksIn += FIRE_NIGHT.heldBlocks;
      emit('fireHeld', { blocks: FIRE_NIGHT.heldBlocks });
      emit('blocks', { at: firstHome, n: FIRE_NIGHT.heldBlocks, why: 'fire' });
    }
    checkChapter();
    emit('changed', null);
  }
  function feedSpar(): SparGrant | null {
    const n = s.night;
    if (n.first !== 'night' || n.spars <= 0) return null;
    n.spars--;
    n.brightAt = n.progress;
    const grant = SPAR_GRANTS[Math.min(n.grants, SPAR_GRANTS.length - 1)]!;
    n.grants++;
    const at = firstHome ?? found[0]?.at ?? 0;
    if (grant === 'barrel') pay(FIRE_NIGHT.barrelGold, at, 'spar');
    else if (grant === 'chest') addBlocks(FIRE_NIGHT.chestBlocks, at, 'fire');
    else if (grant === 'survivor') {
      if (awake() < homes) {
        s.people++;
        restaff();
        emit('settlers', { n: 1 });
      } else n.survivorOwed = true; // she waits by the fire for a bed
    }
    emit('changed', null);
    return grant;
  }
  function checkChapter(): void {
    for (;;) {
      const g = goal();
      if (s.chapter > LAST_RULED || g.done < g.of) return;
      s.chapter++;
      for (const [p, n] of Object.entries(GIFTS[s.chapter] ?? {}) as [SpecialPiece, number][]) s.owned[p] = (s.owned[p] ?? 0) + n;
      emit('chapter', { n: s.chapter });
      emit('changed', null);
    }
  }

  function specialPrice(p: SpecialPiece): number {
    return Math.round(SPECIAL[p].price * SPECIAL[p].growth ** (s.bought.specials[p] ?? 0));
  }
  function blockPrice(n: number): number {
    let sum = 0;
    for (let i = 0; i < n; i++) sum += BLOCK_PRICE.first * BLOCK_PRICE.growth ** (s.bought.blocks + i);
    return Math.ceil(sum - 1e-9);
  }

  function see(w: World, shape: ShapePlan, dressing: DressingPlan | null, mask: LightMask | null): void {
    if (s.baseSeq === null) {
      s.baseSeq = w.nextSeq;
      s.naturalEdges = edgesOf(w);
      natural = new Set(s.naturalEdges);
    }
    const now = spentIn(w, s.baseSeq, natural);
    // A ruin of the player's that is gone now was erased: its cost is written off, not given back.
    if (spent)
      for (const [cell, c] of spent.ruins) {
        if (w.blocks.has(cell)) continue;
        writeOff(c);
      }
    spent = now;
    world = w;
    const ruined = ruinedStructures(shape);
    // Only the player's own things count (own.ts): the player's pieces, a mended ruin, an ally's town.
    const playerFlags: [CellKey, number][] = [];
    for (const [c, b] of w.blocks) if (b.kind === 'flag' && !b.ruin && b.seq >= (s.baseSeq ?? 0)) playerFlags.push([c, b.seq]);
    const flagCells = playerFlags.sort((a, b) => a[1] - b[1]).map(([c]) => c);
    // The same world, light and mends: the same owner (its readings of the dressing are kept).
    const joinedAt = [
      ...townList.filter((t) => townOf(t.id).joined).map((t) => ({ x: t.x, z: t.z })),
      ...s.forts.filter((f) => s.nations[f.id]?.beaten).map((f) => ({ x: f.x, z: f.z })),
    ];
    const ownKey = `${s.baseSeq}|${mask?.version ?? -1}|${s.mended.length}|${flagCells.join(',')}|${joinedAt.map((p) => `${p.x},${p.z}`).join(';')}`;
    if (!owner || ownerWorld !== w || ownerMask !== mask || ownerKey !== ownKey) {
      owner = ownerOf(w, mask, s.baseSeq ?? 0, s.mended, flagCells, joinedAt);
      ownerWorld = w;
      ownerMask = mask;
      ownerKey = ownKey;
    }
    const own = owner;
    counts = countWants(shape, mask, ruined, undefined, own.owns);
    // Every producer of the player's, and those on clear land: one under mist (a lost light) sleeps, keeping what it had made.
    const all = findProducers(shape, dressing, null, ruined).filter((p) => own.owns(p.structure !== null ? (shape.structures.get(p.structure)?.cells ?? p.cells) : p.cells));
    found = mask ? all.filter((p) => mask.clear(keyX(p.anchor), keyZ(p.anchor))) : all;
    // (Perf: the same producers on the same walking graph have the same links; the look after an edit, before
    // its dressing, reads the graph the last dressing made.)
    const linkNav = dressing?.nav ?? null;
    const linkKey = found.map((p) => `${p.key}|${p.kind}|${p.structure}|${p.cells.join(',')}`).join(';');
    if (!linksOf || linksOf.nav !== linkNav || linksOf.key !== linkKey) linksOf = { nav: linkNav, key: linkKey, links: findLinks(found, linkNav) };
    allLinks = linksOf.links;
    if (dressing) {
      // What belonged to buildings no longer there is let go (not while the dressing is pending: hives and quays need it).
      const keys = new Set(all.map((p) => p.key));
      for (const k of Object.keys(s.made)) if (!keys.has(k)) delete s.made[k];
      for (const k of Object.keys(s.grow)) if (!keys.has(k)) delete s.grow[k];
      s.ripe = s.ripe.filter((k) => keys.has(k));
    }
    homes = 0;
    homesAll = 0;
    for (const st of shape.structures.values()) {
      if (st.kind !== 'house' || st.cells.length === 0 || !own.owns(st.cells)) continue;
      const n = householdOf(st);
      // Every house of the player's standing, ruins too: a burnt house's people wait for its mend.
      homesAll += n;
      if (!ruined.has(st.id) && own.clear(st.cells[0]!)) homes += n;
    }
    // The homes on clear land and the walks from each producer to their doors (staffing by walk).
    const awakeHouses = [...shape.structures.values()].filter(
      (st) => st.kind === 'house' && st.cells.length > 0 && !ruined.has(st.id) && own.mine(st.cells),
    );
    homeList = homesFor(awakeHouses, dressing?.nav ?? null);
    // Stage 4: the player's own towns: the landing, and each Flag planted more than FLAG_TOWN.apart columns from
    // every town before it. A building belongs to the town whose anchor is nearest.
    const landing = s.fire.x !== null && s.fire.z !== null ? { x: s.fire.x, z: s.fire.z } : null;
    const firstHouse = awakeHouses[0]?.cells[0];
    const anchor0 = landing ?? (flagCells[0] !== undefined ? { x: keyX(flagCells[0]), z: keyZ(flagCells[0]) } : firstHouse !== undefined ? { x: keyX(firstHouse), z: keyZ(firstHouse) } : { x: 0, z: 0 });
    homeTownsAt = [{ id: 'landing', x: anchor0.x, z: anchor0.z, flag: flagCells[0] ?? key(anchor0.x, 0, anchor0.z) }];
    for (const t of townList)
      if (townOf(t.id).joined && homeTownsAt.every((h) => (h.x - t.x) ** 2 + (h.z - t.z) ** 2 > FLAG_TOWN.apart ** 2))
        homeTownsAt.push({ id: `ally@${t.id}`, x: t.x, z: t.z, flag: key(t.x, 0, t.z) });
    for (const c of flagCells) {
      const x = keyX(c), z = keyZ(c);
      if (homeTownsAt.every((t) => (t.x - x) ** 2 + (t.z - z) ** 2 > FLAG_TOWN.apart ** 2)) homeTownsAt.push({ id: `flag@${c}`, x, z, flag: c });
    }
    const nearestTown = (x: number, z: number) => {
      let best = 0;
      let bd = Infinity;
      homeTownsAt.forEach((t, i) => {
        const d = (t.x - x) ** 2 + (t.z - z) ** 2;
        if (d < bd) {
          bd = d;
          best = i;
        }
      });
      return best;
    };
    houseTown = new Map(awakeHouses.map((h) => [h.id, nearestTown(keyX(h.cells[0]!), keyZ(h.cells[0]!))]));
    producerTown = new Map(found.map((p) => [p.key, nearestTown(keyX(p.anchor), keyZ(p.anchor))]));
    countsIn = homeTownsAt.length > 1 ? homeTownsAt.map((_, i) => ({ ...countWants(shape, mask, ruined, (x, z) => nearestTown(x, z) === i, own.owns), ruins: 0 })) : [];
    plazaSize = new Map();
    for (const st of shape.structures.values()) if (st.kind === 'plaza' && own.mine(st.cells)) plazaSize.set(st.id, st.cells.length);
    chapelAt = null;
    for (const [id, r] of shape.roles) {
      const st = shape.structures.get(id);
      if (r.role === 'chapel' && !ruined.has(id) && st && own.mine(st.cells)) chapelAt ??= st.cells[0] ?? null;
    }
    // Shipyards (the base game's, recognised as now) and their slips: the way itself (not the side decks).
    const slips = new Map<number, number>();
    for (const ft of shape.features) if (ft.type === 'slipway' && ft.variant === 'way') slips.set(ft.structure, (slips.get(ft.structure) ?? 0) + 1);
    yardList = [];
    for (const [id, r] of shape.roles) {
      if (r.role !== 'shipyard' || ruined.has(id)) continue;
      const st = shape.structures.get(id);
      if (!st || st.cells.length === 0 || !own.mine(st.cells)) continue;
      const anchor = Math.min(...st.cells);
      yardList.push({ key: `yard@${anchor}`, at: anchor, slip: slips.get(id) ?? 0 });
    }
    // Stage 5a: barracks (the Pieces owner's recognised building, role `barracks`) and the town each stands in.
    barracksList = [];
    for (const [id, r] of shape.roles) {
      if ((r.role as string) !== 'barracks' || ruined.has(id)) continue;
      const st = shape.structures.get(id);
      if (!st || !own.mine(st.cells)) continue;
      const anchor = Math.min(...st.cells);
      barracksList.push({ key: `barracks@${anchor}`, at: anchor, town: homeTownsAt[nearestTown(keyX(anchor), keyZ(anchor))]?.id ?? 'landing' });
    }
    // Bridges: the player's Path, Plaza or Arch over water; a span's squares past six cost gold, taken (or given
    // back) as they are seen.
    bridgeSquares = new Set();
    if (isWater) {
      const water = isWater;
      for (const [c, f] of w.floors) if ((f === 'path' || f === 'plaza') && water(keyX(c), keyZ(c)) && own.mine([c])) bridgeSquares.add(colOf(c));
      for (const [c, b] of w.blocks) if (b.kind === 'arch' && water(keyX(c), keyZ(c)) && b.seq >= (s.baseSeq ?? 0)) bridgeSquares.add(colOf(c));
    }
    if (bridgeSquares.size > 0) s.bridgeBuilt = true;
    const owed = bridgeGold(bridgeSquares);
    if (owed !== s.bridgeCharged) {
      s.gold = Math.max(0, s.gold - (owed - s.bridgeCharged));
      s.bridgeCharged = owed;
    }
    // Trees the woodcutter may fell: in the light, not part of a producer (an orchard's trees) and not a find's
    // good timber (that is salvage's).
    const working = new Set<CellKey>();
    for (const p of all) for (const c of p.cells) working.add(c);
    const timber = [...findsById.values()].filter((f) => f.kind === 'timber');
    trees = [];
    for (const [cell, b] of w.blocks) {
      if (b.kind !== 'tree' || b.ruin || working.has(cell) || (mask && !mask.clear(keyX(cell), keyZ(cell)))) continue;
      if (timber.some((f) => (keyX(cell) - f.x) ** 2 + (keyZ(cell) - f.z) ** 2 <= TIMBER_STAND ** 2)) continue;
      trees.push(cell);
    }
    walks = findWalks(found, homeList, dressing?.nav ?? null);
    lastMask = mask;
    flags = flagCells.filter((c) => own.clear(c)).length;
    halls = 0;
    warehouses = 0;
    for (const [id, r] of shape.roles) {
      if (ruined.has(id) || !own.mine(shape.structures.get(id)?.cells ?? [])) continue;
      if (r.role === 'town-hall') halls++;
      else if (r.role === 'warehouse') warehouses++;
    }
    seen = true;
    // Safety weighs the player's own ruins (a find's old ruin is not the town's); a raid's ruins all mended answer it.
    counts.ruins = now.ruins.size;
    firstHome = awakeHouses[0]?.cells[0] ?? null;
    if (s.raid.owed && now.ruins.size === 0) {
      s.raid.owed = false;
      s.raid.answered = true;
    }
    discover(shape, dressing, mask);
    // People leave only when their homes are gone; under mist they sleep and are not counted (`awake`).
    if (s.people > homesAll) s.people = homesAll;
    if (homes > 0 && s.houseAt === null) s.houseAt = s.played;
    restaff();
    checkChapter();
    emit('changed', null);
  }
  function discover(shape: ShapePlan, dressing: DressingPlan | null, mask: LightMask | null): void {
    const made = new Set(s.discovered);
    for (const entry of newlyMade(playerContents(shape, dressing, mask, s.baseSeq ?? 0, owner), made)) {
      // Priced from what the player's own building cost (a thing of free ground pays the least).
      let prize = prizeFor(madeCost(entry, shape, dressing, s.baseSeq ?? 0));
      let at = entryAt(entry, shape, dressing) ?? found[0]?.at ?? 0;
      // Built inside the town's pencil within its time: the prize is half as much again (Round A, proposal 8).
      const pen = pencilled;
      if (pen && pen.entry === entry.id) {
        const near = nearestHolding(entry.id, shape, pen.at) ?? at;
        const d = Math.hypot(keyX(near) - keyX(pen.at), keyZ(near) - keyZ(pen.at));
        if (s.played - pen.since <= PENCIL.within && d <= PENCIL.reach) {
          prize = { blocks: Math.ceil(prize.blocks * PENCIL.bonus), gold: Math.ceil(prize.gold * PENCIL.bonus) };
          at = near;
        }
        pencilled = null;
      }
      s.discovered.push(entry.id);
      s.blocksIn += prize.blocks;
      s.gold += prize.gold;
      emit('discovered', { entry: entry.id, at, gold: prize.gold, blocks: prize.blocks });
      emit('blocks', { at, n: prize.blocks, why: 'discovery' });
    }
  }
  /** The cell of the structure holding a role entry nearest `to` (null for an entry the dressing proves). */
  function nearestHolding(entry: string, shape: ShapePlan, to: CellKey): CellKey | null {
    const e = COLLECTION.find((x) => x.id === entry);
    if (!e || !('role' in e.proof)) return null;
    let best: CellKey | null = null;
    let bd = Infinity;
    for (const [id, r] of shape.roles) {
      if (r.role !== e.proof.role) continue;
      for (const c of shape.structures.get(id)?.cells ?? []) {
        const d = (keyX(c) - keyX(to)) ** 2 + (keyZ(c) - keyZ(to)) ** 2;
        if (d < bd) {
          bd = d;
          best = c;
        }
      }
    }
    return best;
  }
  function writeOff(c: Cost): void {
    s.lost.blocks += c.blocks;
    s.lost.squares += c.squares;
    if (c.special) s.lost.specials[c.special] = (s.lost.specials[c.special] ?? 0) + 1;
  }

  function tick(clock: number, play: number): void {
    const dt = lastPlay === null ? 0 : Math.max(0, Math.min(MAX_TICK, play - lastPlay));
    // Clock time the play did not cover is time away (a hidden tab); a blink of it is only a pause.
    if (lastNow !== null) {
      const gap = (clock - lastNow) / 1000 - dt;
      if (gap >= AWAY_MIN) awaySeconds += gap;
    }
    lastPlay = play;
    lastNow = clock;
    s.now = clock;
    if (awaySeconds >= AWAY_MIN && seen) payAway();
    if (seen && s.ships.length > 0 && shipTick()) emit('changed', null);
    if (dt <= 0) return;
    s.played += dt;
    let changed = false;
    for (const p of list) {
      if (!p.staffed || p.rate <= 0) continue;
      const m = (s.made[p.key] ?? 0) + p.rate * dt;
      const coin = coinOf(p.rate);
      if (m >= coin) {
        const n = Math.floor(m / coin);
        s.gold += n * coin;
        s.made[p.key] = m - n * coin;
        emit('earned', { at: p.at, gold: n * coin, why: 'rate' });
        changed = true;
      } else s.made[p.key] = m;
    }
    if (ripen(dt)) changed = true;
    if (woodcutter()) changed = true;
    if (bigTick()) changed = true;
    if (cutTick(dt)) changed = true;
    if (warTick()) changed = true;
    if (s.night.survivorOwed && awake() < homes) {
      s.night.survivorOwed = false;
      s.people++;
      restaff();
      emit('settlers', { n: 1 });
      changed = true;
    }
    // The bought blocks' price eases back a step each minute of play without buying (mend 5).
    while (s.bought.blocks > 0 && s.played - s.eased >= BLOCK_EASE) {
      s.bought.blocks--;
      s.eased += BLOCK_EASE;
      changed = true;
    }
    if (s.bought.blocks === 0 && s.played - s.eased > BLOCK_EASE) s.eased = s.played;
    // Stumps grow back.
    if (s.stumps.length > 0 && s.stumps.some((t) => t.back <= s.played)) {
      s.stumps = s.stumps.filter((t) => t.back > s.played);
      changed = true;
    }
    if (traderTick()) changed = true;
    if (raidTick()) changed = true;
    const due = boatDue();
    const room = () => Math.min(BOAT_MAX, homes - awake(), s.people < FIRST_SETTLERS && happiness < HAPPY_TO_ARRIVE ? FIRST_SETTLERS - s.people : Infinity);
    if (s.sail) {
      // A boat on her way lands when due; the count goes up as they step ashore (Round A, proposal 7a).
      if (s.played >= s.sail.landsAt) {
        const n = Math.max(0, Math.min(s.sail.n, homes - awake()));
        s.sail = null;
        s.lastBoat = s.played;
        if (n > 0) {
          s.people += n;
          restaff();
          emit('settlers', { n });
        }
        changed = true;
      }
    } else if (due === null) s.emptySince = null;
    else {
      if (s.emptySince === null) s.emptySince = s.played;
      // Her sail shows at the edge of the light BOAT_SIGHTED seconds before she lands.
      if (due <= BOAT_SIGHTED) {
        const n = room();
        if (n > 0) {
          s.sail = { n, landsAt: s.played + due };
          emit('boat', { n, landsIn: due });
          changed = true;
        }
      }
    }
    const before = s.chapter;
    checkChapter();
    if (s.chapter !== before) changed = true;
    if (changed) emit('changed', null);
  }

  /**
   * Seconds of play until the next boat lands, or null when none is coming: a boat comes FIRST_BOAT after
   * homes first stand empty, then one every BOAT_EVERY (faster as happiness multiplies the town's work,
   * design 7.4) while they stay empty; past the first twelve, only at HAPPY_TO_ARRIVE or more.
   */
  /**
   * Seconds between boats: BOAT_EVERY, faster as happiness multiplies the town's work, and slower as the town
   * grows past its first twelve (Stage 4: word of a big town travels slower than the first boats; chapter 5's
   * eighty take about half an hour of boats, not a quarter).
   */
  function boatEvery(): number {
    return (BOAT_EVERY * (1 + Math.max(0, s.people - FIRST_SETTLERS) / BOAT_GROWTH)) / happinessFactor(happiness);
  }
  function boatDue(): number | null {
    if (s.sail) return Math.max(0, s.sail.landsAt - s.played);
    if (awake() >= homes || (s.people >= FIRST_SETTLERS && happiness < HAPPY_TO_ARRIVE)) return null;
    const since = s.emptySince ?? s.played;
    const at = Math.max(since + FIRST_BOAT, s.lastBoat === null ? -Infinity : s.lastBoat + boatEvery());
    return Math.max(0, at - s.played);
  }

  function fireReach(): number {
    return s.fire.level > 0 ? FIRE_LEVELS[s.fire.level - 1]!.reach : FIRE_REACH;
  }
  /** The landing's fire as a great light, once it is known where it stands. */
  function fireLight(): Light | null {
    if (s.fire.x === null || s.fire.z === null) return null;
    return { id: 'fire', x: s.fire.x, z: s.fire.z, great: true, reach: fireReach() };
  }
  function beaconPrice(): number {
    return Math.round(BEACON.price * BEACON.growth ** s.relit.length);
  }
  function afterFind(): void {
    checkChapter();
    emit('changed', null);
  }

  // ── Stage 3: towns, the trader, raids ──
  function townOf(id: string) {
    let t = s.towns[id];
    if (!t) s.towns[id] = t = { met: false, standing: STANDING.start, giftDay: 0, given: 0 };
    return t;
  }
  function addStanding(id: string, n: number): void {
    const t = townOf(id);
    const was = stanceOf(t.standing);
    t.standing = Math.max(0, Math.min(100, t.standing + n));
    if (stanceOf(t.standing) === 'friendly') t.friendlySince ??= s.played;
    if (stanceOf(t.standing) !== was) restaff();
  }
  /** Where trade lands on the player's shore: a pier's head, else the first producer's spot, else the first home's. */
  function landingAt(): CellKey | null {
    const pier = found.find((p) => p.kind === 'pier');
    return pier?.at ?? found[0]?.at ?? firstHome;
  }
  function traderTick(): boolean {
    const t = townList[0];
    if (!t || s.chapter < 4) return false;
    const tr = s.trader;
    if (tr.here) {
      if (s.played < tr.here.leavesAt) return false;
      const town = tr.here.town;
      tr.here = null;
      tr.fish = null;
      emit('traderLeft', { town });
      return true;
    }
    if (tr.nextAt === null) tr.nextAt = s.played + TRADE.firstCall;
    if (s.played < tr.nextAt) return false;
    // Her blocks are priced off the first block's price, not the player's climb: always the cheapest blocks.
    const deals = drawDeals(t.seed, tr.calls, t.wants, list, (n) => BLOCK_PRICE.first * n);
    tr.calls++;
    tr.here = { town: t.id, deals, leavesAt: s.played + TRADE.waits };
    tr.nextAt = s.played + TRADE.every;
    emit('trader', { town: t.id, deals });
    return true;
  }
  function dealDone(town: string, index: number): void {
    addStanding(town, STANDING.deal);
    const first = !s.traded;
    s.traded = true;
    if (first && s.raid.nextAt === null && s.raid.count === 0) s.raid.nextAt = s.played + RAID.afterFirstDeal;
    emit('traded', { town, index, standing: townOf(town).standing });
    checkChapter();
    emit('changed', null);
  }
  /** Where the raiders come from: beyond the edge of the player's light, on a bearing from the seed. */
  function raidFrom(id: number): { x: number; z: number } {
    const m = lastMask;
    if (!m) return { x: 0, z: 0 };
    let sx = 0, sz = 0, n = 0;
    for (let z = 0; z < m.size; z++) for (let x = 0; x < m.size; x++) if (m.clear(x, z)) {
          sx += x;
          sz += z;
          n++;
        }
    if (n === 0) return { x: 0, z: 0 };
    const cx = sx / n, cz = sz / n;
    const reach = Math.sqrt(n / Math.PI) + 25;
    const a = rand(s.seed, 'raid-from', id) * Math.PI * 2;
    const clamp = (v: number) => Math.max(0, Math.min(m.size - 1, Math.round(v)));
    return { x: clamp(cx + Math.cos(a) * reach), z: clamp(cz + Math.sin(a) * reach) };
  }
  function raidTick(): boolean {
    const r = s.raid;
    if (r.under) {
      // Never reported (the page closed mid-raid and Defence did not take it up): closed, nothing lost.
      if (s.played - r.under.startedAt >= RAID.staleAfter) closeRaid({ repelled: true, burnt: 0, stolen: false });
      return false;
    }
    if (r.nextAt === null || s.played < r.nextAt) return false;
    // Only while playing: an idle game is never attacked (design 11.2; Review Focus 1).
    if (s.lastTouch === null || s.played - s.lastTouch > RAID.touchedWithin) return false;
    const first = r.count === 0;
    const id = r.nextId++;
    const size = raidSize(awake(), first);
    const warned = townList.some((t) => stanceOf(townOf(t.id).standing) === 'friendly');
    r.under = { id, startedAt: s.played, first };
    r.count++;
    r.nextAt = null;
    if (!s.raided) {
      s.raided = true;
      restaff();
    }
    emit('raid', { id, ...size, from: raidFrom(id), warned, landsIn: warned ? RAID.warnedLead : RAID.unwarnedLead });
    return true;
  }
  function closeRaid(rep: { repelled: boolean; burnt: number; stolen: boolean }) {
    const r = s.raid;
    const under = r.under!;
    const stolen = rep.stolen ? stolenFrom(s.gold, under.first) : 0;
    s.gold -= stolen;
    const burnt = Math.max(0, Math.floor(rep.burnt));
    const seenOff = burnt === 0;
    if (seenOff) r.answered = true;
    else r.owed = true;
    r.under = null;
    r.nextAt = s.played + RAID.every;
    emit('raidEnded', { id: under.id, repelled: rep.repelled, burnt, gold: stolen });
    checkChapter();
    emit('changed', null);
    return { stolen, burnt, seenOff };
  }
  function mendPrice(squares: number) {
    const blocks = Math.ceil(Math.max(0, squares) / MEND.squaresPerBlock);
    return { blocks, gold: Math.round(MEND.goldShare * blockPrice(blocks)) };
  }
  function powerPrice(p: Power): number {
    return Math.round(POWER[p] * POWER.growth ** (s.powersBought[p] ?? 0));
  }

  // ── Round A: hands that teach (filled in with item 9) ──
  /** Once a trade is taught, that job by hand pays double for its first five goes of a town day (hands add). */
  function handBonus(trade: Trade, goes: number): number {
    return s.taught[trade] && goes <= TAUGHT.doubleGoes ? 2 : 1;
  }
  /** A job done well by hand: the settler watching learns it after enough goes (proposal 11). */
  function learn(trade: Trade, at: CellKey): void {
    if (s.taught[trade]) return;
    s.hands[trade] = (s.hands[trade] ?? 0) + 1;
    if (s.hands[trade]! < TAUGHT.after[trade]) return;
    // The learner lives in the home nearest where the job was done (none yet: they learn at the next go).
    let home: CellKey | null = null;
    let bd = Infinity;
    for (const h of homeList) {
      const d = Math.abs(keyX(h.door) - keyX(at)) + Math.abs(keyZ(h.door) - keyZ(at));
      if (d < bd) {
        bd = d;
        home = h.door;
      }
    }
    if (home === null) return;
    s.taught[trade] = { home, next: s.played + TAUGHT.woodcutterEvery };
    emit('taught', { trade, home });
    restaff();
    emit('changed', null);
  }
  /** The woodcutter fells a tree in the light near home every two minutes: +1 block; the tree grows back. */
  function woodcutter(): boolean {
    const w = s.taught.woodcutter;
    if (!w || s.played < w.next) return false;
    w.next = s.played + TAUGHT.woodcutterEvery;
    const stumps = new Set(s.stumps.map((t) => t.at));
    let tree: CellKey | null = null;
    let bd = TAUGHT.reach * TAUGHT.reach + 1;
    for (const c of trees) {
      if (stumps.has(c)) continue;
      const d = (keyX(c) - keyX(w.home)) ** 2 + (keyZ(c) - keyZ(w.home)) ** 2;
      if (d < bd) {
        bd = d;
        tree = c;
      }
    }
    if (tree === null) return false;
    s.stumps.push({ at: tree, back: s.played + JOB.regrow });
    addBlocks(TAUGHT.woodcutterBlocks, tree, 'woodcutter');
    return true;
  }

  // ── Big days (Round A, proposal 4), on the play clock: each town day is one loop of the sky ──
  /** The market plaza (9 squares or more, two stalls or more), a chapel by a plaza, a bandstand or theatre, a wheat field. */
  function bigPlaces(): { market?: { plaza: number; at: CellKey }; chapel?: CellKey; show?: CellKey; field?: CellKey } {
    const out: { market?: { plaza: number; at: CellKey }; chapel?: CellKey; show?: CellKey; field?: CellKey } = {};
    for (const p of found) {
      if (p.kind === 'stall' && p.plaza !== undefined && (p.plazaStalls ?? 0) >= BIG.marketStalls && (plazaSize.get(p.plaza) ?? 0) >= BIG.marketPlaza) out.market ??= { plaza: p.plaza, at: p.at };
      if ((p.kind === 'bandstand' || p.kind === 'theatre') && byKey.get(p.key)?.staffed) out.show ??= p.at;
      if (p.kind === 'wheat-field') out.field ??= p.at;
    }
    if (chapelAt !== null && plazaSize.size > 0) out.chapel = chapelAt;
    return out;
  }
  function bigTick(): boolean {
    const day = Math.floor(s.played / TOWN_DAY);
    const off = s.played - day * TOWN_DAY;
    const places = bigPlaces();
    const now: typeof bigNow = [];
    const on = (kind: BigDayKind, at: CellKey | undefined, from: number, lasts: number, when: boolean) => {
      if (!when || at === undefined || off < from || off >= from + lasts) return;
      now.push({ kind, at, from, lasts });
    };
    on('market', places.market?.at, BIG.market.from, BIG.market.lasts, day % BIG.marketEvery === 0);
    on('show', places.show, BIG.show.from, BIG.show.lasts, true);
    on('wedding', places.chapel, BIG.wedding.from, BIG.wedding.lasts, true);
    on('supper', places.field, BIG.supper.from, BIG.supper.lasts, s.big.harvestDay !== null && s.big.harvestDay < day && s.big.supperDay !== day);
    let changed = false;
    for (const b of now) {
      const k = `${b.kind}@${day}`;
      if (s.big.begun.includes(k)) continue;
      s.big.begun = [...s.big.begun.filter((x) => Number(x.split('@')[1]) >= day - 1), k];
      emit('bigDay', { kind: b.kind, at: b.at, lasts: b.lasts });
      if (b.kind === 'show') s.big.showDay = day;
      if (b.kind === 'supper') {
        s.big.supperDay = day;
        s.big.supperFeeds = day + 1;
        s.big.harvestDay = null;
      }
      changed = true;
    }
    // A wedding's end: the couple fill an empty home at once; happiness is up until the next town day.
    for (const b of bigNow)
      if (b.kind === 'wedding' && !now.some((x) => x.kind === 'wedding')) {
        s.big.weddingDay = day;
        const n = Math.max(0, Math.min(BIG.weddingPeople, homes - awake()));
        if (n > 0) {
          s.people += n;
          emit('settlers', { n });
        }
        changed = true;
      }
    const market = now.some((b) => b.kind === 'market') ? places.market?.plaza : undefined;
    const was = bigOn.market;
    bigOn = market === undefined ? {} : { market };
    const moved = changed || was !== bigOn.market || now.length !== bigNow.length;
    bigNow = now;
    if (moved) restaff();
    return moved;
  }

  // ── Stage 5a: bridges, an ally, squads, the fleet, the nations ──
  const colOf = (c: CellKey) => keyX(c) | (keyZ(c) << 10);
  /** The gold a set of bridge squares owes: each 4-connected span's squares past the free six. */
  function bridgeGold(sq: ReadonlySet<number>): number {
    const seen = new Set<number>();
    let gold = 0;
    for (const start of sq) {
      if (seen.has(start)) continue;
      let size = 0;
      const stack = [start];
      seen.add(start);
      while (stack.length) {
        const c = stack.pop()!;
        size++;
        for (const d of [1, -1, 1 << 10, -(1 << 10)]) {
          const n = c + d;
          if (sq.has(n) && !seen.has(n)) {
            seen.add(n);
            stack.push(n);
          }
        }
      }
      gold += Math.max(0, size - BRIDGE.free) * BRIDGE.gold;
    }
    return gold;
  }
  /** What the bridge squares of these edits would add to what is owed. */
  function bridgeExtra(edits: readonly Edit[]): number {
    if (!isWater) return 0;
    const after = new Set(bridgeSquares);
    for (const e of edits) {
      const c = e.type === 'placeFloor' && (e.floor === 'path' || e.floor === 'plaza') ? e.cell : e.type === 'placeBlock' && e.kind === 'arch' ? e.cell : null;
      if (c !== null && isWater(keyX(c), keyZ(c))) after.add(colOf(c));
    }
    return bridgeGold(after) - bridgeGold(bridgeSquares);
  }
  /** A town may be asked to join: standing 80, friendly (its route running) for ten minutes of play. */
  function canJoin(id: string): boolean {
    const t = townOf(id);
    return !t.joined && t.standing >= JOIN.standing && t.friendlySince !== undefined && s.played - t.friendlySince >= JOIN.routeFor;
  }
  function fortLight(f: { id: NationId; x: number; z: number }): Light {
    return { id: `fort:${f.id}`, x: f.x, z: f.z, great: true, reach: FORT_REACH };
  }
  function nation(id: NationId) {
    let n = s.nations[id];
    if (!n) s.nations[id] = n = { noticed: false, nextAt: null, count: 0, under: null, weakUntil: 0, lost: 0, rebuiltAt: 0, beaten: false };
    return n;
  }
  function fortOf(id: NationId) {
    const n = nation(id);
    return fortNow(id, n.lost, n.weakUntil > s.played);
  }
  /** Squads trained on clock time; nations' assaults only while the game is played; their fleets rebuilt. */
  function warTick(): boolean {
    let changed = false;
    for (const q of s.squads)
      if (q.state === 'training' && s.now - q.startedAt >= SQUAD.minutes * 60_000) {
        q.state = 'ready';
        emit('trained', { squad: q.id, barracks: q.barracks });
        changed = true;
      }
    if (changed) checkChapter();
    for (const id of NATION_IDS) {
      const n = s.nations[id];
      if (!n || !n.noticed || n.beaten) continue;
      if (n.lost > 0 && s.played - n.rebuiltAt >= FORT_REBUILD) {
        n.lost--;
        n.rebuiltAt = s.played;
      }
      if (n.under) {
        if (s.played - n.under.startedAt >= ASSAULT.staleAfter) closeAssault(id, { repelled: true, burnt: 0, stolen: false });
        continue;
      }
      if (n.nextAt === null || s.played < n.nextAt) continue;
      // Only while playing: an idle game is never attacked (Review Focus 1).
      if (s.lastTouch === null || s.played - s.lastTouch > RAID.touchedWithin) continue;
      const cannons = world ? [...world.blocks.values()].filter((b) => b.kind === 'cannon' && !b.ruin && b.seq >= (s.baseSeq ?? 0)).length : 0;
      const home = s.squads.filter((q) => q.state === 'ready').length;
      const size = assaultSize(id, cannons, home);
      const aid = s.raid.nextId++;
      n.under = { id: aid, startedAt: s.played };
      n.count++;
      n.nextAt = null;
      if (!s.raided) {
        s.raided = true;
        restaff();
      }
      const fort = s.forts.find((f) => f.id === id);
      emit('assault', { id: aid, nation: id, ...size, from: fort ? { x: fort.x, z: fort.z } : raidFrom(aid), landsIn: ASSAULT.lead });
      changed = true;
    }
    return changed;
  }
  function closeAssault(id: NationId, rep: { repelled: boolean; burnt: number; stolen: boolean }) {
    const n = nation(id);
    const under = n.under!;
    const stolen = rep.stolen ? stolenFrom(s.gold, false) : 0;
    s.gold -= stolen;
    const burnt = Math.max(0, Math.floor(rep.burnt));
    if (burnt > 0) s.raid.owed = true;
    n.under = null;
    n.nextAt = s.played + ASSAULT.every;
    // A beaten assault weakens their fort for thirty minutes.
    if (rep.repelled) n.weakUntil = s.played + ASSAULT.weakenFor;
    emit('raidEnded', { id: under.id, repelled: rep.repelled, burnt, gold: stolen });
    emit('changed', null);
    return { stolen, burnt, seenOff: burnt === 0 };
  }
  /** The expedition comes home: its squads land again as ready, its ships back to idle. */
  function endExpedition(): void {
    const ex = s.expedition;
    if (!ex) return;
    for (const q of s.squads) if (ex.squads.includes(q.id) && q.state !== 'training') q.state = q.ship !== null ? 'aboard' : 'ready';
    s.expedition = null;
  }
  /** Ships and the squads aboard them are lost; nothing else (never stuck: gold, blocks and the town stand). */
  function loseShips(ids: readonly number[]): void {
    const lost = new Set(ids);
    s.ships = s.ships.filter((sh) => !lost.has(sh.id));
    s.squads = s.squads.filter((q) => !(q.ship !== null && lost.has(q.ship)));
    if (s.flagship !== null && lost.has(s.flagship)) s.flagship = null;
    if (s.expedition) {
      s.expedition.ships = s.expedition.ships.filter((x) => !lost.has(x));
      s.expedition.squads = s.expedition.squads.filter((x) => s.squads.some((q) => q.id === x));
    }
    restaff();
  }

  // ── Stage 4: ships, sawpits and quarries ──
  function shipProgress(sh: LightsState['ships'][number]): number {
    if (sh.state !== 'building') return 1;
    return Math.max(0, Math.min(1, (s.now - sh.startedAt) / (SHIPS[sh.kind].minutes * 60_000)));
  }
  /** Ships on the slip build on clock time, also while away: launched when done. */
  function shipTick(): boolean {
    let changed = false;
    for (const sh of s.ships) {
      if (sh.state !== 'building' || shipProgress(sh) < 1) continue;
      sh.state = 'idle';
      s.launchedEver = true;
      emit('launched', { ship: sh.id, kind: sh.kind, yard: sh.yard, at: yardList.find((y) => y.key === sh.yard)?.at ?? 0 });
      changed = true;
    }
    if (changed) checkChapter();
    return changed;
  }
  /** A staffed sawpit or quarry cuts a block every BLOCK_WORKS.every seconds of play. */
  function cutTick(dt: number): boolean {
    let changed = false;
    for (const p of list) {
      if ((p.kind !== 'sawpit' && p.kind !== 'quarry') || !p.staffed) continue;
      let t = (s.cut[p.key] ?? 0) + dt;
      while (t >= BLOCK_WORKS.every) {
        t -= BLOCK_WORKS.every;
        addBlocks(1, p.at, p.kind);
        changed = true;
      }
      s.cut[p.key] = t;
    }
    return changed;
  }

  function payAway(): void {
    const hours = awayHours(halls, warehouses);
    // Ripe bubbles go on swelling while away, up to the away limit.
    for (const k of s.ripe) {
      const w = (s.swell[k] ??= { play: 0, away: 0 });
      w.away = Math.min(hours * 3600, w.away + awaySeconds);
    }
    const a = awayEarnings(list, awaySeconds, hours);
    awaySeconds = 0;
    if (a.gold <= 0) return;
    s.gold += a.gold;
    emit('away', a);
    emit('changed', null);
  }

  function allows(edits: readonly Edit[]): { ok: true; edits: readonly Edit[] } | { ok: false; why: 'blocks' | 'special' | 'gold' } {
    let blocks = 0;
    let squares = 0;
    const specials: Partial<Record<SpecialPiece, number>> = {};
    const base = spent ? spent.squares + s.lost.squares : s.lost.squares;
    for (let i = 0; i < edits.length; i++) {
      const c = editCost(world, edits[i]!);
      if (c.special) {
        const n = (specials[c.special] ?? 0) + 1;
        if (n > held(c.special)) return i > 0 ? { ok: true, edits: edits.slice(0, i) } : { ok: false, why: 'special' };
        specials[c.special] = n;
      }
      const b = blocks + c.blocks;
      const q = squares + c.squares;
      const extra = b + squaresToBlocks(base + q) - squaresToBlocks(base);
      if ((c.blocks > 0 || c.squares > 0) && extra > blocksLeft()) return i > 0 ? { ok: true, edits: edits.slice(0, i) } : { ok: false, why: 'blocks' };
      blocks = b;
      squares = q;
    }
    // Bridges past six squares in a span cost gold (Stage 5a).
    if (bridgeExtra(edits) > s.gold) return { ok: false, why: 'gold' };
    return { ok: true, edits };
  }

  function addBlocks(n: number, at: CellKey | null, why: EmpireEvents['blocks']['why']): void {
    if (n <= 0) return;
    s.blocksIn += n;
    emit('blocks', { at, n, why });
    emit('changed', null);
  }

  const empire: Empire = {
    get gold() {
      return Math.floor(s.gold);
    },
    get rate() {
      return rate;
    },
    get blocks() {
      return blocksLeft();
    },
    get people() {
      return awake();
    },
    get homes() {
      return homes;
    },
    get happiness() {
      return happiness;
    },
    get wants() {
      return wants;
    },
    get lowestWant() {
      return lowestOf(wants);
    },
    get chapter() {
      return s.chapter;
    },
    get goal() {
      return goal();
    },
    get boatDue() {
      return boatDue();
    },
    get night() {
      return s.night.first === 'before' ? 0 : s.night.first === 'night' ? s.night.progress : 1;
    },
    sky,
    producers: () => list,
    links: () => links,
    ripe() {
      const out: Ripe[] = [];
      for (const k of s.ripe) {
        const p = byKey.get(k);
        if (p) out.push({ key: k, at: p.at, kind: p.kind, golden: golden(k), size: sizeOf(k) });
      }
      return out;
    },
    suggestions() {
      const ok = (p: SpecialPiece) => SPECIAL[p].chapter <= s.chapter || held(p) > 0;
      return suggest(new Set(s.discovered), blocksLeft(), ok).map((entry) => ({ entry }));
    },
    specials() {
      const out: { piece: SpecialPiece; price: number; held: number }[] = [];
      for (const p of SPECIAL_PIECES) {
        const h = held(p);
        if (SPECIAL[p].chapter <= s.chapter || h > 0) out.push({ piece: p, price: specialPrice(p), held: Math.max(0, h) });
      }
      return out;
    },
    blockPrice,
    on(e, fn) {
      let set = listeners.get(e);
      if (!set) listeners.set(e, (set = new Set()));
      set.add(fn as Listener);
      return () => void set.delete(fn as Listener);
    },
    allows,
    buyBlocks(n) {
      if (!(n >= 1)) return false;
      n = Math.floor(n);
      const price = blockPrice(n);
      if (price > s.gold) return false;
      s.gold -= price;
      s.bought.blocks += n;
      s.eased = s.played;
      addBlocks(n, null, 'bought');
      return true;
    },
    buySpecial(p) {
      if (SPECIAL[p].chapter > s.chapter) return false;
      const price = specialPrice(p);
      if (price > s.gold) return false;
      s.gold -= price;
      s.owned[p] = (s.owned[p] ?? 0) + 1;
      s.bought.specials[p] = (s.bought.specials[p] ?? 0) + 1;
      emit('changed', null);
      return true;
    },
    gather,
    carried,
    jobPaid(job, quality, at) {
      const q = Math.max(0, Math.min(1, Number.isFinite(quality) ? quality : 0));
      if (job !== 'fishing' && job !== 'felling') return { gold: 0, blocks: 0 };
      const day = Math.floor(s.played / TOWN_DAY);
      if (s.jobs.day !== day) s.jobs = { day, goes: {} };
      const goes = (s.jobs.goes[job] ?? 0) + 1;
      s.jobs.goes[job] = goes;
      const twice = handBonus(job === 'fishing' ? 'fisher' : 'woodcutter', goes);
      if (job === 'fishing') {
        let gold = Math.round(JOB.fishMin + (JOB.fishMax - JOB.fishMin) * q);
        if (goes === 1) gold = Math.max(gold, JOB.firstFish);
        gold *= twice;
        pay(gold, at, 'job');
        // A load of fish promised to the trader here goes aboard (her price, besides the catch's own).
        const owed = s.trader.fish;
        const h = s.trader.here;
        if (owed && h && h.town === owed.town) {
          const d = h.deals[owed.index];
          s.trader.fish = null;
          if (d && d.kind === 'buy-load' && !d.done) {
            d.done = true;
            pay(d.gold, at, 'deal');
            dealDone(owed.town, owed.index);
          }
        }
        learn('fisher', at);
        emit('changed', null);
        return { gold, blocks: 0 };
      }
      // A stump cannot be felled until it grows back.
      if (s.stumps.some((t) => t.at === at)) return { gold: 0, blocks: 0 };
      s.stumps.push({ at, back: s.played + JOB.regrow });
      const blocks = (q >= JOB.perfect ? JOB.fellPerfect : JOB.fellBlocks) * twice;
      addBlocks(blocks, at, 'felling');
      learn('woodcutter', at);
      return { gold: 0, blocks };
    },
    get boat() {
      return { repaired: s.boatRepaired, cost: BOAT_REPAIR };
    },
    get beaconPrice() {
      return beaconPrice();
    },
    lights() {
      const fire = s.fire.level > 0 ? fireLight() : null;
      return [
        ...(fire ? [fire] : []),
        ...s.relit.map((r) => beaconLight(r.id, r.x, r.z)),
        ...s.forts.filter((f) => s.nations[f.id]?.beaten).map(fortLight),
      ];
    },
    finds() {
      return { seen: s.seen, salvaged: s.salvaged, relit: s.relit.map((r) => r.id), mended: s.mended.map((r) => r.id) };
    },
    repairBoat() {
      if (s.boatRepaired || s.chapter < 3 || blocksLeft() < BOAT_REPAIR) return false;
      s.boatRepaired = true;
      s.lost.blocks += BOAT_REPAIR; // spent outside the world
      afterFind();
      return true;
    },
    setFinds(list) {
      findsById.clear();
      for (const f of list) findsById.set(f.id, f);
    },
    found(id) {
      const f = findsById.get(id);
      if (!f || s.seen.includes(id)) return false;
      s.seen.push(id);
      emit('found', { id, kind: f.kind, x: f.x, z: f.z });
      emit('changed', null);
      return true;
    },
    salvage(id) {
      const f = findsById.get(id);
      if (!f || !s.seen.includes(id) || s.salvaged.includes(id)) return null;
      const pay = SALVAGE[f.kind as keyof typeof SALVAGE];
      if (!pay) return null;
      s.salvaged.push(id);
      const at = key(f.x, 0, f.z);
      if (pay.gold > 0) payGold(pay.gold, at, 'salvage');
      if (pay.blocks > 0) addBlocks(pay.blocks, at, 'salvage');
      emit('changed', null);
      return { blocks: pay.blocks, gold: pay.gold };
    },
    relight(id) {
      const f = findsById.get(id);
      if (!f || f.kind !== 'beacon' || !s.boatRepaired || !s.seen.includes(id) || s.relit.some((r) => r.id === id)) return null;
      const price = beaconPrice();
      if (s.gold < price) return null;
      s.gold -= price;
      s.relit.push({ id, x: f.x, z: f.z });
      const light = beaconLight(id, f.x, f.z);
      emit('relit', { id, light });
      afterFind();
      return light;
    },
    mend(id) {
      const f = findsById.get(id);
      if (!f || f.kind !== 'ruin' || s.mended.some((r) => r.id === id)) return false;
      if (lastMask && !lastMask.clear(f.x, f.z)) return false;
      s.mended.push({ id, x: f.x, z: f.z });
      emit('changed', null);
      return true;
    },
    // ── Round A (stubs: the rules behind them follow) ──
    get fire() {
      const next = FIRE_LEVELS[s.fire.level];
      return { level: s.fire.level, reach: fireReach(), price: next ? next.price : null };
    },
    feedFire() {
      const next = FIRE_LEVELS[s.fire.level];
      if (!next || s.fire.x === null || s.fire.z === null || s.gold < next.price) return null;
      s.gold -= next.price;
      s.fire.level++;
      emit('changed', null);
      return fireLight()!;
    },
    pencil(p) {
      pencilled = p ? { entry: p.entry, at: p.at, since: s.played } : null;
    },
    setFire(x, z) {
      s.fire.x = x;
      s.fire.z = z;
    },
    get glow() {
      return glow();
    },
    get spars() {
      return s.night.first === 'done' ? 0 : s.night.spars;
    },
    feedSpar,
    feedBlock() {
      if (s.night.first !== 'night' || blocksLeft() < 1) return false;
      s.lost.blocks += 1; // burnt, outside the world
      s.night.allNight = true;
      emit('changed', null);
      return true;
    },
    apprentices() {
      return (['woodcutter', 'fisher', 'gatherer'] as const).map((trade) => ({
        trade,
        done: Math.min(TAUGHT.after[trade], s.hands[trade] ?? 0),
        of: TAUGHT.after[trade],
        taught: !!s.taught[trade],
        home: s.taught[trade]?.home ?? null,
      }));
    },
    bigDays() {
      const day = Math.floor(s.played / TOWN_DAY);
      const off = s.played - day * TOWN_DAY;
      return bigNow.map((b) => ({ kind: b.kind, at: b.at, left: Math.max(0, b.from + b.lasts - off) }));
    },
    stumps: () => s.stumps.map((t) => ({ at: t.at, back: Math.max(0, t.back - s.played) })),
    // ── Stage 5a ──
    setWater(fn) {
      isWater = fn;
    },
    bridgePrice: (edits) => bridgeExtra(edits),
    askToJoin(id) {
      const t = townList.find((x) => x.id === id);
      if (!t || !canJoin(id)) return false;
      townOf(id).joined = true;
      emit('joined', { town: id });
      owner = null; // its buildings are the player's at the next look
      emit('changed', null);
      return true;
    },
    barracks() {
      return barracksList.map((b) => {
        const on = s.squads.find((q) => q.barracks === b.key && q.state === 'training');
        const t = homeTownsAt.findIndex((h) => h.id === b.town);
        return {
          key: b.key,
          at: b.at,
          town: b.town,
          price: SQUAD.price,
          people: SQUAD.people,
          training: on ? { squad: on.id, progress: Math.min(1, (s.now - on.startedAt) / (SQUAD.minutes * 60_000)) } : null,
          can: !on && s.gold >= SQUAD.price && (townPeople[Math.max(0, t)] ?? 0) >= SQUAD.people,
        };
      });
    },
    train(key_) {
      const b = barracksList.find((x) => x.key === key_);
      if (!b || s.squads.some((q) => q.barracks === key_ && q.state === 'training') || s.gold < SQUAD.price) return false;
      const t = Math.max(0, homeTownsAt.findIndex((h) => h.id === b.town));
      if ((townPeople[t] ?? 0) < SQUAD.people || s.people < SQUAD.people) return false;
      s.gold -= SQUAD.price;
      s.people -= SQUAD.people; // they leave their homes for the barracks: the homes take settlers again
      s.squads.push({ id: s.nextSquad++, barracks: key_, town: b.town, state: 'training', ship: null, startedAt: s.now });
      restaff();
      emit('changed', null);
      return true;
    },
    squads() {
      return s.squads.map((q) => ({ id: q.id, barracks: q.barracks, town: q.town, state: q.state, ship: q.ship }));
    },
    fleet: () => s.ships.filter((sh) => sh.inFleet).map((sh) => sh.id),
    setFleet(ship, on) {
      const sh = s.ships.find((x) => x.id === ship);
      if (!sh || sh.state === 'building' || s.expedition) return false;
      if (on && sh.state === 'route') {
        sh.state = 'idle';
        sh.route = null;
        restaff();
      }
      sh.inFleet = on;
      emit('changed', null);
      return true;
    },
    get flagship() {
      return s.flagship;
    },
    setFlagship(ship) {
      if (s.expedition) return false;
      if (ship === null) s.flagship = null;
      else {
        const sh = s.ships.find((x) => x.id === ship);
        if (!sh || sh.state === 'building') return false;
        s.flagship = ship;
        sh.inFleet = true;
        if (sh.state === 'route') {
          sh.state = 'idle';
          sh.route = null;
          restaff();
        }
      }
      emit('changed', null);
      return true;
    },
    board(squad, ship) {
      const q = s.squads.find((x) => x.id === squad);
      if (!q || q.state === 'training' || q.state === 'ashore' || s.expedition) return false;
      if (ship === null) {
        q.ship = null;
        q.state = 'ready';
        return true;
      }
      const sh = s.ships.find((x) => x.id === ship);
      if (!sh || sh.state === 'building') return false;
      if (s.squads.filter((x) => x.ship === ship).length >= SHIP_WAR.carries[sh.kind]) return false;
      q.ship = ship;
      q.state = 'aboard';
      emit('changed', null);
      return true;
    },
    setNations(list) {
      s.forts = list.map((f) => ({ id: f.id, x: f.x, z: f.z }));
    },
    nations() {
      return NATION_IDS.filter((id) => s.nations[id] || s.forts.some((f) => f.id === id)).map((id) => {
        const n = nation(id);
        const f = fortOf(id);
        return { id, noticed: n.noticed, strength: n.beaten ? 0 : f.ships, garrison: n.beaten ? 0 : f.garrison, weakenedFor: Math.max(0, n.weakUntil - s.played), beaten: n.beaten };
      });
    },
    notice(id) {
      const n = nation(id);
      if (n.noticed || n.beaten) return false;
      n.noticed = true;
      n.nextAt = s.played + ASSAULT.first;
      emit('changed', null);
      return true;
    },
    get assaultDue() {
      let best: number | null = null;
      for (const id of NATION_IDS) {
        const n = s.nations[id];
        if (!n || !n.noticed || n.beaten || n.under || n.nextAt === null) continue;
        const d = Math.max(0, n.nextAt - s.played);
        if (best === null || d < best) best = d;
      }
      return best;
    },
    assaultOver(id, r) {
      for (const nid of NATION_IDS) if (s.nations[nid]?.under?.id === id) return closeAssault(nid, r);
      return null;
    },
    expedition() {
      const ex = s.expedition;
      return ex ? { nation: ex.nation, ships: [...ex.ships], squads: [...ex.squads], phase: ex.phase } : null;
    },
    sendFleet(id) {
      const n = nation(id);
      if (!n.noticed || n.beaten || s.expedition || s.flagship === null) return false;
      const ships = s.ships.filter((sh) => sh.inFleet && sh.state !== 'building').map((sh) => sh.id);
      if (!ships.includes(s.flagship)) ships.push(s.flagship);
      const flag = s.ships.find((sh) => sh.id === s.flagship);
      if (!flag || SHIP_WAR.guns[flag.kind] === 0) return false; // the flagship must be able to fight
      const squads = s.squads.filter((q) => q.ship !== null && ships.includes(q.ship) && q.state === 'aboard').map((q) => q.id);
      for (const sh of s.ships) if (ships.includes(sh.id) && sh.state === 'route') {
        sh.state = 'idle';
        sh.route = null;
      }
      s.expedition = { nation: id, ships, squads, phase: 'sailing' };
      restaff();
      emit('fleetSailed', { nation: id, ships, squads });
      emit('changed', null);
      return true;
    },
    battleBegun(id) {
      const ex = s.expedition;
      if (!ex || ex.nation !== id || ex.phase !== 'sailing') return 0;
      ex.phase = 'battle';
      const ships = fortOf(id).ships;
      emit('battle', { nation: id, ships });
      return ships;
    },
    battleOver(id, r) {
      const ex = s.expedition;
      if (!ex || ex.nation !== id || ex.phase !== 'battle') return false;
      const n = nation(id);
      n.lost = Math.min(FORTS[id].ships, n.lost + Math.max(0, r.theirsLost));
      n.rebuiltAt = s.played;
      loseShips(r.oursLost.filter((x) => ex.ships.includes(x)));
      if (!r.won || ex.squads.length === 0) endExpedition();
      else ex.phase = 'landing';
      emit('changed', null);
      return true;
    },
    landing(id) {
      const ex = s.expedition;
      if (!ex || ex.nation !== id || ex.phase !== 'landing') return false;
      for (const q of s.squads) if (ex.squads.includes(q.id)) q.state = 'ashore';
      emit('landed', { nation: id, squads: ex.squads, garrison: fortOf(id).garrison });
      return true;
    },
    fortTaken(id) {
      const ex = s.expedition;
      const fort = s.forts.find((f) => f.id === id);
      if (!ex || ex.nation !== id || ex.phase !== 'landing' || !fort) return null;
      const n = nation(id);
      n.beaten = true;
      n.under = null;
      n.nextAt = null;
      for (const q of s.squads) if (ex.squads.includes(q.id)) q.state = q.ship !== null ? 'aboard' : 'ready';
      s.expedition = null;
      const light = fortLight(fort);
      emit('beaten', { nation: id, light });
      owner = null;
      checkChapter();
      emit('changed', null);
      return light;
    },
    fortLost(id) {
      const ex = s.expedition;
      if (!ex || ex.nation !== id) return false;
      const ashore = s.squads.filter((q) => ex.squads.includes(q.id) && q.state === 'ashore').map((q) => q.id);
      s.squads = s.squads.filter((q) => !ashore.includes(q.id));
      emit('fortLost', { nation: id, squads: ashore });
      s.expedition = null;
      restaff();
      emit('changed', null);
      return true;
    },
    // ── Stage 4 ──
    ships() {
      return s.ships.map((sh) => ({
        id: sh.id,
        kind: sh.kind,
        state: sh.state,
        progress: shipProgress(sh),
        route: sh.route,
        yard: sh.yard,
        guns: SHIP_WAR.guns[sh.kind],
        carries: SHIP_WAR.carries[sh.kind],
        aboard: s.squads.filter((q) => q.ship === sh.id).map((q) => q.id),
        inFleet: !!sh.inFleet,
      }));
    },
    yards() {
      return yardList.map((y) => {
        const on = s.ships.find((sh) => sh.yard === y.key && sh.state === 'building');
        return {
          key: y.key,
          at: y.at,
          slip: y.slip,
          building: on ? on.id : null,
          offers: SHIP_KINDS.map((kind) => ({ kind, price: SHIPS[kind].price, minutes: SHIPS[kind].minutes, can: !on && y.slip >= SHIPS[kind].slip && s.gold >= SHIPS[kind].price })),
        };
      });
    },
    buildShip(yard, kind) {
      const y = yardList.find((x) => x.key === yard);
      const spec = SHIPS[kind];
      if (!y || !spec || y.slip < spec.slip || s.gold < spec.price || s.ships.some((sh) => sh.yard === yard && sh.state === 'building')) return false;
      s.gold -= spec.price;
      s.ships.push({ id: s.nextShip++, kind, state: 'building', startedAt: s.now, yard, route: null });
      emit('changed', null);
      return true;
    },
    sendTrader(ship, town) {
      const sh = s.ships.find((x) => x.id === ship);
      if (!sh || sh.state !== 'idle' || !SHIPS[sh.kind].trades) return false;
      if (!townList.some((t) => t.id === town) || stanceOf(townOf(town).standing) !== 'friendly') return false;
      if (s.ships.some((x) => x.route === town && x.state === 'route')) return false; // one route per town
      sh.state = 'route';
      sh.route = town;
      restaff();
      emit('changed', null);
      return true;
    },
    recall(ship) {
      const sh = s.ships.find((x) => x.id === ship);
      if (!sh || sh.state !== 'route') return false;
      sh.state = 'idle';
      sh.route = null;
      restaff();
      emit('changed', null);
      return true;
    },
    homeTowns() {
      return homeTownsAt.map((t, i) => ({
        id: t.id,
        flag: t.flag,
        people: townPeople[i] ?? 0,
        homes: homeList.filter((h) => (houseTown.get(h.id) ?? 0) === i).reduce((a, h) => a + h.cap, 0),
        happiness: townHappy[i] ?? START_HAPPINESS,
      }));
    },
    // ── Stage 3 ──
    setTowns(list_) {
      townList = [...list_];
      for (const t of townList) townOf(t.id);
      restaff();
    },
    towns(): TownState[] {
      return townList.map((t, i) => {
        const st = townOf(t.id);
        const extra = { canJoin: canJoin(t.id), joined: !!st.joined };
        const tr = s.trader;
        const due = i === 0 && s.chapter >= 4 && !tr.here ? Math.max(0, (tr.nextAt ?? s.played + TRADE.firstCall) - s.played) : null;
        return { id: t.id, met: st.met, standing: st.standing, stance: stanceOf(st.standing), route: stanceOf(st.standing) === 'friendly', visitDue: due, ...extra };
      });
    },
    meet(id) {
      if (!townList.some((t) => t.id === id)) return false;
      const t = townOf(id);
      if (t.met) return false;
      t.met = true;
      emit('met', { town: id });
      addStanding(id, STANDING.met);
      emit('changed', null);
      return true;
    },
    traderHere() {
      const h = s.trader.here;
      return h ? { town: h.town, deals: h.deals, leaves: Math.max(0, h.leavesAt - s.played) } : null;
    },
    deal(town, index) {
      const h = s.trader.here;
      if (!h || h.town !== town) return { ok: false, why: 'gone' };
      const d = h.deals[index];
      if (!d) return { ok: false, why: 'nothing' };
      if (d.done || (s.trader.fish && s.trader.fish.index === index)) return { ok: false, why: 'done' };
      if (d.kind === 'sell-blocks') {
        if (s.gold < d.price) return { ok: false, why: 'gold' };
        s.gold -= d.price;
        d.done = true;
        addBlocks(d.blocks, null, 'bought');
        dealDone(town, index);
        return { ok: true, gathering: null, fish: false };
      }
      if (d.producer === null) {
        s.trader.fish = { town, index };
        emit('changed', null);
        return { ok: true, gathering: null, fish: true };
      }
      const p = byKey.get(d.producer);
      if (!p || !p.staffed) return { ok: false, why: 'nothing' };
      d.done = true;
      const shore = landingAt() ?? p.at;
      const stops: CellKey[] = [p.at, shore];
      const id = s.nextGathering++;
      s.carrying.push({ id, gold: d.gold, at: shore, last: stops.length - 1, due: s.played + GATHER_TIMEOUT, deal: { town, index } });
      emit('changed', null);
      return { ok: true, gathering: { id, key: p.key, kind: p.kind, gold: d.gold, stops }, fish: false };
    },
    gift(id, gold) {
      if (!townList.some((t) => t.id === id) || !(gold > 0)) return 0;
      const t = townOf(id);
      const day = Math.floor(s.played / TOWN_DAY);
      if (t.giftDay !== day) {
        t.giftDay = day;
        t.given = 0;
      }
      const n = giftStanding(Math.min(gold, s.gold), t.given);
      if (n <= 0) return 0;
      s.gold -= n * STANDING.giftGold;
      t.given += n;
      addStanding(id, n);
      emit('changed', null);
      return n;
    },
    touched() {
      s.lastTouch = s.played;
    },
    get raidDue() {
      const r = s.raid;
      return r.under || r.nextAt === null ? null : Math.max(0, r.nextAt - s.played);
    },
    get raiding() {
      return s.raid.under?.id ?? null;
    },
    raidOver(id, rep) {
      if (!s.raid.under || s.raid.under.id !== id) return null;
      return closeRaid(rep);
    },
    mendPrice,
    payMend(squares, paidWith) {
      const pr = mendPrice(squares);
      if (paidWith === 'blocks') {
        if (blocksLeft() < pr.blocks) return false;
        s.lost.blocks += pr.blocks; // spent outside the world
      } else {
        if (s.gold < pr.gold) return false;
        s.gold -= pr.gold;
      }
      emit('changed', null);
      return true;
    },
    powers() {
      return (['lightning', 'bomb', 'big-one'] as const).map((power) => ({ power, price: powerPrice(power), held: s.powers[power] ?? 0 }));
    },
    buyPower(p) {
      const price = powerPrice(p);
      if (s.gold < price) return false;
      s.gold -= price;
      s.powers[p] = (s.powers[p] ?? 0) + 1;
      s.powersBought[p] = (s.powersBought[p] ?? 0) + 1;
      emit('changed', null);
      return true;
    },
    usePower(p) {
      if ((s.powers[p] ?? 0) <= 0) return false;
      s.powers[p]! -= 1;
      emit('changed', null);
      return true;
    },
    setRaided() {
      if (s.raided) return;
      s.raided = true;
      restaff();
      emit('changed', null);
    },
    see,
    tick,
    snapshot: () => structuredClone(s),
  };
  return empire;
}
