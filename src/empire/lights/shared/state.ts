// The save's shape (version 1): what is saved, a new game's state, and a saved state read back. Owner: Platform.
// Plain data only (numbers, strings, arrays, records); readState never throws.

import type { CellKey, EdgeKey } from '@/core/grid';
import { SPECIAL_PIECES, type Deal, type NationId, type Power, type ShipKind, type SpecialPiece, type Trade } from '../../lights-api';
import { FIRE_LEVELS, FIRE_NIGHT, SHIP_KINDS, STANDING, WRECK_BLOCKS } from '../tuning';
import { newSea, readSea, type SeaState } from '../sea/state';
import { newChain, readChain, type ChainState } from '../lighthouses/state';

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
  /**
   * (World 06) Seq ranges [from, to) of the world's own pieces laid after `baseSeq`: the sea beyond the near sea laid
   * anew when an old save was moved onto the wide chart (src/world/big/save.ts `relayRecord`). Never hers
   * (./own.ts `isWorlds`).
   */
  laid: [number, number][];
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
  /** Stage 5a: the flagship; bridges' gold taken and whether one was ever built; the nations; the expedition under way; forts taken.
   * (An old save's `squads` and `nextSquad`, and an expedition's `squads` and `landing` phase, are read and dropped: Slice 03.) */
  flagship: number | null;
  bridgeCharged: number;
  bridgeBuilt: boolean;
  nations: Partial<Record<NationId, { noticed: boolean; nextAt: number | null; count: number; under: { id: number; startedAt: number } | null; weakUntil: number; lost: number; rebuiltAt: number; beaten: boolean }>>;
  expedition: { nation: NationId; ships: number[]; phase: 'sailing' | 'battle' } | null;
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
  /** Stage 3: each town's standing, met, joined. (The old gift's `giftDay` and `given`, in saves before Neighbours 02b, are dropped on load.) */
  towns: Record<string, { met: boolean; standing: number; joined?: boolean; friendlySince?: number }>;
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
  /** Each piece of content's own bag, by its name (shared/content.ts). A bag whose content is gone is kept untouched. */
  content: Record<string, unknown>;
  /** Sea's part (../sea/state.ts): the boat's kit, the sea lights, the sunk hulls. */
  sea: SeaState;
  /** Lighthouses' part (../lighthouses/state.ts): the lighthouses whose taking has begun. */
  chain: ChainState;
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
    laid: [],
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
    content: {},
    sea: newSea(),
    chain: newChain(),
  };
}

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const counts = (x: unknown): Partial<Record<SpecialPiece, number>> => {
  const out: Partial<Record<SpecialPiece, number>> = {};
  if (x && typeof x === 'object') for (const p of SPECIAL_PIECES) if (num((x as Record<string, unknown>)[p], 0) > 0) out[p] = num((x as Record<string, unknown>)[p], 0);
  return out;
};

/** (World 06) Saved `laid` ranges read back: whole numbers, from below to; anything else dropped. */
function readLaid(v: unknown): [number, number][] {
  if (!Array.isArray(v)) return [];
  const out: [number, number][] = [];
  for (const r of v) if (Array.isArray(r) && Number.isInteger(r[0]) && Number.isInteger(r[1]) && r[0] < r[1]) out.push([r[0], r[1]]);
  return out;
}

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
  s.laid = readLaid(o.laid);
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
    // (An old save's `landing` phase was after a won sea fight: it is a battle again, to be reported.)
    const phase = ex.phase === 'battle' || ex.phase === 'landing' ? 'battle' : 'sailing';
    s.expedition = { nation: ex.nation as NationId, ships: nums(ex.ships), phase };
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
  // Kept as saved: each content reads its own bag when installed, and a bag nobody reads stays as it was.
  s.content = { ...rec(o.content) };
  s.nextGathering = Math.max(1, num(o.nextGathering, 1), ...s.carrying.map((c) => c.id + 1));
  s.sea = readSea(o.sea, s.boatRepaired);
  s.chain = readChain(o.chain);
  return s;
}

/** The nations, in the order the player meets them. */
export const NATION_IDS: readonly NationId[] = ['red-sails', 'iron-fleet', 'grey-court'];
