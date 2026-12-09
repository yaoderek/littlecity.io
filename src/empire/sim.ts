// The pacing simulator (design 12): a model player with a fixed build order plays the empire's rules
// without a browser, and says when each rank was reached. Owner: Ledger. Pure: time is simulated.
//
// What is real and what is modelled:
//  - REAL: every number of tuning.ts; the purses (purse.ts: rates, caps, filling with clock time, the
//    quarter-full start); staffing (one worker per three people, oldest first); the rank needs and
//    gifts (rank.ts); the request deck, its lessons and rewards (requests.ts), with each build
//    request's cost read from the almanac's own recipe for it; prices; the fishing taper and harvest
//    pay; first-built prizes; raids' sums (raids.ts) with the player repelling half of them; keels.
//  - MODELLED: the town. Instead of resolving plans, each thing the player builds is a line of the
//    catalogue below: what it costs in stock, the people it houses, the earner it makes and the
//    bonuses the chains would give it once its partners stand (a stall sells bread once there is a
//    bakery, a pier earns 25 once there is a fish stall…). Sizes are a careful player's: homes two by
//    two and two storeys (8 blocks, 4 people), a chapel of a house two long and a tower three tall.
//  - The player: taps every purse when there is something worth tapping, takes every reward at once,
//    lends a hand (fishing) when a request asks or when it is short of coins, buys what the next thing
//    in the build order needs, and builds at a few seconds a piece.
//  - Colonies: with the Town's Flag it settles an island of home waters (the chart's real ones), gives
//    it a quay, a stall, homes and what its bounty doubles, and taps its purses on each visit (a glide
//    there and back). With City's Flag and a bought one it settles two more.
//  - Traders: after the flagship, a second cog sails between home and the first colony; its pay is
//    ships.ts's own rule (callPay, cycleSeconds), filling the two harbour chests to CHEST_HOURS of it.
//  - Three players (design 6.4): three sittings a day, one 30-minute sitting a day, one never away.

import { COLLECTION } from '@/guide/collection';
import { guideScenario } from '@/guide/entries';
import { buildScenario } from '@/scenario';
import { HOME, type Bounty, type EarnerKind, type EmpireState, type JobId, type OpenRequest, type PurseState, type Rank, type RegionId, type StockCount, type StockId } from './api';
import { bountyFactor } from './appraise';
import { census } from './census';
import { makeChart, neighbours } from './chart';
import { callPay, CHEST_HOURS, cycleSeconds } from './ships';
import { newPurse, purseAmount, purseHours, setPurseRate, emptyPurse } from './purse';
import { landGift, rankMet, stockKnown, villageOf, type RankFacts } from './rank';
import { nextRaidAt, firstRaidAt, raidLimit, sackFromTreasury, repelledPrize } from './raids';
import { buildableEntries, makeRequest, type DeckContext } from './requests';
import { addStock, newEmpireState, STOCKS } from './state';
import { harvestSeason, PURSE, RANKS, BONUS, CALENDAR_DAY, CALENDAR_YEAR, HARVEST, FIRST_BUILT_PRIZE, FISHING, LESSONS, PEOPLE_PER_WORKER, PRICE, RAID, RATE, REQUESTS, SHIPS } from './tuning';

// ───────────────────────────────────────────────────────────── the model town ──

/** One thing the model player builds. */
interface Piece {
  id: string;
  cost: StockCount;
  /** Seconds of play to place it. */
  seconds?: number;
  people?: number;
  earner?: EarnerKind;
  /** Roles it gives the island (rank needs: chapel, town hall, keep…). */
  roles?: readonly string[];
  /** Props it gives (the market cross). */
  props?: readonly string[];
  warehouse?: boolean;
  /** Settles another island. */
  settle?: boolean;
  /** Lays a keel (coins), and the launch follows when it is built. */
  keel?: 'cog' | 'galleon';
  /** Rank from which the player builds it. */
  from: Rank;
}

const HOME_PIECE = (n: number): Piece => ({ id: `home${n}`, cost: { blocks: 8 }, people: 4, from: 0 });
/** The first lesson's homes: a new player's cottages, two long and one storey. */
const COTTAGE = (n: number): Piece => ({ id: `home${n}`, cost: { blocks: 2 }, people: 1, from: 0 });

/**
 * The build order: the model player builds the first of these it has not built whose rank has come,
 * then homes whenever the next rank wants people. Every rank's needs are in it.
 */
export const BUILD_ORDER: readonly Piece[] = [
  { id: 'stall', cost: { stall: 1, path: 4 }, earner: 'stall', from: 0 },
  { id: 'pier', cost: { blocks: 1 }, from: 0 },
  // Hamlet
  { id: 'garden', cost: { garden: 6, tree: 4 }, from: 1 },
  { id: 'mill', cost: { windmill: 1, garden: 8 }, earner: 'windmill', from: 1 },
  { id: 'field', cost: {}, earner: 'wheat-field', from: 1 },
  { id: 'shop', cost: { blocks: 8, path: 6 }, people: 4, earner: 'shop', roles: ['shop'], from: 1 },
  { id: 'chapel', cost: { blocks: 6 }, people: 1, roles: ['chapel'], from: 1 },
  { id: 'square', cost: { plaza: 9 }, from: 1 },
  { id: 'fountain', cost: { fountain: 1 }, from: 1 },
  { id: 'fish-stall', cost: { stall: 1 }, earner: 'stall', from: 1 },
  // Village
  { id: 'inn', cost: { blocks: 12 }, people: 6, earner: 'inn', roles: ['inn'], from: 2 },
  { id: 'quay', cost: { blocks: 8 }, earner: 'quay', from: 2 },
  { id: 'town-hall', cost: { blocks: 18 }, people: 9, roles: ['town-hall'], from: 2 },
  { id: 'smithy', cost: { blocks: 6 }, people: 2, earner: 'smithy', roles: ['smithy'], from: 2 },
  { id: 'warehouse', cost: { blocks: 12 }, people: 6, warehouse: true, roles: ['warehouse'], from: 2 },
  { id: 'walls', cost: { wall: 12 }, from: 2 },
  // Town
  { id: 'keep', cost: { marble: 12 }, roles: ['keep'], from: 3 },
  { id: 'cannons', cost: { cannon: 2 }, from: 3 },
  { id: 'shipyard', cost: { blocks: 8 }, earner: 'shipyard', from: 3 },
  { id: 'cog', cost: {}, keel: 'cog', from: 3 },
  { id: 'market-cross', cost: { marble: 2, stall: 2 }, props: ['D37.market-cross'], earner: 'stall', from: 3 },
  { id: 'bandstand', cost: { marble: 4, pillar: 4 }, earner: 'bandstand', from: 3 },
  { id: 'warehouse2', cost: { blocks: 12 }, people: 6, warehouse: true, from: 3 },
  // City
  { id: 'port', cost: { blocks: 18 }, earner: 'port', from: 4 },
  { id: 'theatre', cost: { marble: 12 }, earner: 'theatre', from: 4 },
];

// ─────────────────────────────────────────────────────────────── profiles ──

/** When the player plays: sessions of [start hour of the day, minutes], every day the same. Null: never stops. */
export interface Profile {
  name: string;
  sessions: readonly (readonly [number, number])[] | null;
}
export const STEADY: Profile = { name: 'steady', sessions: null };
/** A player who comes back three times a day: a coffee, lunch, the evening. */
export const DAILY: Profile = {
  name: 'daily',
  sessions: [
    [8, 20],
    [13, 25],
    [20, 45],
  ],
};

/** A player who comes back once a day for half an hour, in the evening. */
export const ONCE: Profile = { name: 'once', sessions: [[19, 30]] };

export interface SimResult {
  profile: string;
  /** Per rank reached: play seconds and clock days since the start. */
  ranks: { rank: Rank; play: number; days: number }[];
  /** Seconds of play the player had nothing to do: no stock to place, no coins to buy one, no purse filling, no job. */
  stuck: number;
  /** Days of clock time the trader took to bring in its keel's price, if one sailed. */
  traderPayback: number | null;
  /** Coins a day from reaching City to the end (Capital): "a day of a City's income". */
  cityPerDay: number | null;
  /** Shares of the coins earned after Town: purses (and chests) against active play (requests, jobs, prizes). */
  afterTown: { purses: number; active: number };
  coins: number;
  people: number;
  log: string[];
}

interface Built {
  piece: Piece;
  key: string;
  since: number;
  island: number;
}

const START = Date.UTC(2026, 11, 1, 7, 0, 0);
const STEP = 5; // seconds of play per step
const PER_PIECE = 4; // seconds of play to place one piece (a click, a drag of a run is a little faster, a choice slower)
const PER_THING = 15; // seconds to choose where a building goes and look at it
const FISH_EVERY = 45; // seconds of play per fish landed (cast, wait 3–14 s, reel)
const FISH_WORTH = 8; // a fish's average worth (3–40, most of them small)
const MOW_EVERY = 4; // seconds of play per square mown
const GLIDE = 20; // seconds of play to glide to a colony, tap its purses and come back

/** What a colony is given, after its quay and stall, by its bounty (what the bounty doubles). */
function colonyPieces(n: number, bounty: Bounty): Piece[] {
  const c = (id: string, rest: Omit<Piece, 'id' | 'from'>): Piece => ({ id: `c${n}-${id}`, from: 0, ...rest });
  const out: Piece[] = [c('quay', { cost: { blocks: 8 }, earner: 'quay' }), c('stall', { cost: { stall: 1, path: 4 }, earner: 'stall' })];
  if (bounty === 'plain') out.push(c('mill', { cost: { windmill: 1, garden: 8 }, earner: 'windmill' }), c('field', { cost: {}, earner: 'wheat-field' }));
  else if (bounty === 'forest') out.push(c('orchard', { cost: { tree: 8 }, earner: 'orchard' }), c('barn', { cost: { blocks: 8 }, people: 4, earner: 'barn' }));
  else if (bounty === 'shoals') out.push(c('pier', { cost: { blocks: 3 }, earner: 'pier' }), c('fish-stall', { cost: { stall: 1 }, earner: 'stall' }));
  else out.push(c('shop', { cost: { blocks: 8, path: 4 }, people: 4, earner: 'shop', roles: ['shop'] }));
  out.push(c('inn', { cost: { blocks: 12 }, people: 6, earner: 'inn' }));
  // A village in its own right (Capital, design 6.4): a shop, a chapel and a wheat field on the island.
  if (bounty !== 'island') out.push(c('shop', { cost: { blocks: 8, path: 4 }, people: 4, earner: 'shop', roles: ['shop'] }));
  out.push(c('chapel', { cost: { blocks: 6 }, people: 1, roles: ['chapel'] }));
  if (bounty !== 'plain') out.push(c('mill', { cost: { windmill: 1, garden: 8 }, earner: 'windmill' }), c('field', { cost: {}, earner: 'wheat-field' }));
  return out;
}

/** Blocks and other stock an almanac build request needs: the census of the almanac's own recipe. */
const recipeCost = new Map<string, StockCount>();
function costOf(entry: string): StockCount {
  let c = recipeCost.get(entry);
  if (!c) {
    const e = COLLECTION.find((x) => x.id === entry);
    c = e ? census(buildScenario(guideScenario(e)).world) : { blocks: 8 };
    recipeCost.set(entry, c);
  }
  return c;
}

/** Plays the empire for at most `days` days of clock time. */
export function simulate(profile: Profile, opts: { seed?: number; days?: number; maxPlayHours?: number } = {}): SimResult {
  const seed = opts.seed ?? 7;
  const s: EmpireState = newEmpireState(seed, START, 'sim');
  const log: string[] = [];
  const built: Built[] = [];
  const purses = new Map<string, PurseState>();
  const ranks: SimResult['ranks'] = [{ rank: 0, play: 0, days: 0 }];
  let clock = START;
  let play = 0;
  let stuck = 0;
  let busy = 0; // seconds of play the player is still busy placing
  let fishToday = 0;
  let fishDay = -1;
  let islands = 1;
  let keelLaid = -1;
  let shipLaunched = false;
  // Colonies: the chart's islands of home waters, those the bounty helps first.
  const chart = makeChart(seed);
  const regionOf: RegionId[] = [HOME];
  const bountyOf: Bounty[] = ['island'];
  const choices = [...neighbours(HOME, 2)]
    .filter((id) => chart.regions[id]!.bounty !== 'skerry' && chart.regions[id]!.bounty !== 'port' && chart.regions[id]!.bounty !== 'nest')
    .sort((a, b) => chart.regions[a]!.ring - chart.regions[b]!.ring || a - b);
  // Trading ships after the flagship: chests at both ends, as purses with the route's pay an hour.
  let traders = 0;
  let traderKeel = -1;
  let traderAt = -1;
  let galleonKeel = -1;
  let galleonLaunched = false;
  let paybackAtGalleon: number | null = null;
  /** Days of clock time the first trader takes to bring in its keel's price, as it has gone so far. */
  const tradePayback = (): number | null => (traders > 0 && (income.trade ?? 0) > 0 ? SHIPS.cog.keel / ((income.trade ?? 0) / ((clock - traderAt) / 86_400_000)) : null);
  let raidCount = 0;
  const income: Record<string, number> = { purses: 0, fish: 0, requests: 0, prizes: 0, raids: 0, bought: 0 };
  let townIncome: Record<string, number> | null = null;
  /** Coins earned so far, all sources (for a City's income a day). */
  const totalIn = () => (income.purses ?? 0) + (income.fish ?? 0) + (income.requests ?? 0) + (income.prizes ?? 0) + (income.harvest ?? 0);
  let cityAt: { clock: number; coins: number } | null = null;
  const say = (m: string) => log.push(`${(play / 60).toFixed(1)}m d${((clock - START) / 86_400_000).toFixed(2)} ${m}`);

  // Founding: the Flag goes up at once and the Landing crates come ashore.
  s.founded = 0;
  s.owned.flag -= 1; // the settlers' Flag is planted (left = owned − used: we keep `owned` as "left" here)
  landGift(s, 0);
  // The natural pier of three docks is a fisher's pier from the start.
  built.push({ piece: { id: 'landing-pier', cost: {}, earner: 'pier', from: 0 }, key: 'pier@0', since: 0, island: 0 });

  const people = () => built.reduce((n, b) => n + (b.piece.people ?? 0), 0);
  const peopleOn = (i: number) => built.reduce((n, b) => n + (b.island === i ? (b.piece.people ?? 0) : 0), 0);
  const has = (id: string) => built.some((b) => b.piece.id === id);
  const hasOn = (id: string, i: number) => built.some((b) => b.island === i && (b.piece.id === id || b.piece.id === `c${i}-${id}`));
  const roles = () => new Set(built.filter((b) => b.island === 0).flatMap((b) => b.piece.roles ?? []));
  const warehouses = (i: number) => built.filter((b) => b.piece.warehouse && b.island === i).length;

  /** The chains' bonuses: a model of what each earner's partners give it, on its own island. */
  function rateOf(b: Built): number {
    const k = b.piece.earner!;
    const i = b.island;
    let r = RATE[k];
    const stalls = built.filter((x) => x.island === i && x.piece.earner === 'stall').length;
    const quay = hasOn('quay', i);
    const has = (id: string) => hasOn(id, i);
    switch (k) {
      case 'stall': {
        const goods = (has('shop') ? 1 : 0) + (stalls >= 2 ? 1 : 0) + (quay ? 1 : 0) + (has('orchard') ? 1 : 0);
        r += Math.min(BONUS.stallGoodsMax, BONUS.stallPerGood * goods);
        break;
      }
      case 'windmill':
        if (has('field') && has('shop')) r += BONUS.windmillChain;
        break;
      case 'wheat-field':
        r = Math.min(BONUS.fieldMax, r + BONUS.fieldPerSquare * (8 - BONUS.fieldFree));
        break;
      case 'pier':
        if (has('fish-stall')) r = BONUS.pierWithFish;
        break;
      case 'shop':
        if (quay) r += BONUS.shopGoods;
        break;
      case 'inn':
        if (quay) r += BONUS.innGoods;
        break;
      case 'quay':
        if (has('shop') || has('inn') || has('stall')) r = BONUS.quayWithShop;
        break;
    }
    return r * bountyFactor(k, bountyOf[i]!);
  }

  /** Purses: rates and caps as staffing and the chains have them now (banked first). */
  function restaff(): void {
    for (let i = 0; i < islands; i++) {
      const hours = purseHours(warehouses(i));
      const earners = built.filter((b) => b.island === i && b.piece.earner && b.piece.earner !== 'shipyard').sort((a, b) => a.since - b.since || (a.key < b.key ? -1 : 1));
      let workers = Math.floor(peopleOn(i) / PEOPLE_PER_WORKER);
      for (const b of earners) {
        const full = rateOf(b);
        let p = purses.get(b.key);
        if (!p) purses.set(b.key, (p = newPurse(b.key, full, 0, hours, clock, b.since)));
        const working = workers > 0;
        if (working) workers--;
        setPurseRate(p, working ? full : 0, full * hours, clock);
      }
    }
    // Harbour chests: each end of a trader's route holds CHEST_HOURS of its share of the pay.
    if (traders > 0 && islands > 1) {
      const hourly = (traders * callPay(chart, 'cog', HOME, regionOf[1]!) * 2 * 3600) / cycleSeconds('cog', HOME, regionOf[1]!) / 2;
      for (const key of ['chest@home', 'chest@colony']) {
        let p = purses.get(key);
        if (!p) {
          purses.set(key, (p = newPurse(key, hourly, 0, CHEST_HOURS, clock, play)));
          p.amount = 0; // a chest starts empty
        }
        setPurseRate(p, hourly, hourly * CHEST_HOURS, clock);
      }
    }
  }
  /** Coins an hour one trader brings home and colony together (ships.ts's rule). */
  const traderHourly = () => (islands > 1 ? (callPay(chart, 'cog', HOME, regionOf[1]!) * 2 * 3600) / cycleSeconds('cog', HOME, regionOf[1]!) : 0);

  function earningRate(): number {
    let r = 0;
    for (const p of purses.values()) r += p.rate;
    return r;
  }

  function collectAll(): number {
    let got = 0;
    for (const p of purses.values()) {
      const a = Math.floor(purseAmount(p, clock));
      if (a <= 0) continue;
      emptyPurse(p, clock);
      p.amount = 0;
      got += a;
      if (p.key.startsWith('chest@')) income.trade = (income.trade ?? 0) + a;
      for (const r of s.requests.open) if (!r.done && r.want.type === 'collect' && r.want.from === kindOf(p.key)) r.want.done += a;
      for (const r of s.requests.open) if (!r.done && r.want.type === 'lesson' && r.want.id === 'purse' && kindOf(p.key) === 'stall') r.done = true;
    }
    s.coins += got;
    income.purses! += got;
    return got;
  }
  const kindOf = (key: string) => key.slice(0, key.indexOf('@'));

  function afford(cost: StockCount): { ok: boolean; coins: number } {
    let coins = 0;
    for (const st of STOCKS) {
      const need = (cost[st] ?? 0) - s.owned[st];
      if (need <= 0) continue;
      if (!stockKnown(s.rank, st)) return { ok: false, coins: Infinity };
      coins += need * PRICE[st];
    }
    return { ok: coins <= s.coins, coins };
  }
  function spendFor(cost: StockCount): void {
    for (const st of STOCKS) {
      const need = (cost[st] ?? 0) - s.owned[st];
      if (need > 0) {
        s.coins -= need * PRICE[st];
        income.bought! += need * PRICE[st];
        s.owned[st] += need;
        if (st === 'blocks') for (const r of s.requests.open) if (!r.done && r.want.type === 'lesson' && r.want.id === 'buy') s.lessons!.bought += need;
      }
      s.owned[st] -= cost[st] ?? 0;
    }
  }
  function place(piece: Piece, island = 0): void {
    spendFor(piece.cost);
    let n = 0;
    for (const st of STOCKS) n += piece.cost[st] ?? 0;
    busy += piece.seconds ?? PER_THING + n * PER_PIECE;
    built.push({ piece, key: `${piece.earner ?? piece.id}@${built.length}`, since: play, island });
    if (!piece.id.startsWith('home')) say(`built ${piece.id}`);
    for (const r of piece.roles ?? []) firstBuilt(r);
    restaff();
  }
  const firsts = new Set<string>();
  function firstBuilt(role: string): void {
    if (firsts.has(role) || !COLLECTION.some((e) => 'role' in e.proof && e.proof.role === role)) return;
    firsts.add(role);
    s.coins += FIRST_BUILT_PRIZE;
    income.prizes! += FIRST_BUILT_PRIZE;
  }

  // ── requests ──
  function deck(): DeckContext {
    const kinds = new Set<EarnerKind>();
    const rates: Partial<Record<EarnerKind, number>> = {};
    for (const b of built) {
      const p = purses.get(b.key);
      if (!b.piece.earner || !p || p.rate <= 0) continue;
      kinds.add(b.piece.earner);
      rates[b.piece.earner] = (rates[b.piece.earner] ?? 0) + p.rate;
    }
    const jobs: JobId[] = ['fishing'];
    if (has('field') && harvestSeason(s.calendar)) jobs.push('harvest');
    const have = roles();
    const buildable = buildableEntries(s.rank, { roles: have, autoKinds: new Set(), props: null }).filter((id) => Object.keys(costOf(id)).every((st) => stockKnown(s.rank, st as StockId)));
    return { rank: s.rank, region: 0, buildable, jobs, earners: [...kinds], rates };
  }
  function openRequests(): void {
    while (s.requests.open.length < REQUESTS.open && play >= s.requests.nextAt) {
      const r = makeRequest(seed, s.requests.made, deck());
      if (!r) break;
      s.requests.made++;
      if (r.want.type === 'lesson') s.lessons = { bought: 0, fish: 0, docks: 0 };
      s.requests.open.push(r);
    }
  }
  function lessonDone(r: OpenRequest): boolean {
    if (r.want.type !== 'lesson') return false;
    switch (r.want.id) {
      case 'homes':
        return built.filter((b) => b.piece.id.startsWith('home')).length >= LESSONS.homes.houses;
      case 'stall':
        return has('stall');
      case 'purse':
        return r.done;
      case 'buy':
        return (s.lessons?.bought ?? 0) >= LESSONS.buy.blocks;
      case 'pier':
        return has('pier') && (s.lessons?.fish ?? 0) >= LESSONS.pier.fish;
    }
  }
  function settleRequests(): void {
    for (const r of s.requests.open) {
      const w = r.want;
      if (w.type === 'lesson') r.done ||= lessonDone(r);
      else if (w.type === 'collect') r.done = w.done >= w.coins;
      else if (w.type === 'job') r.done = w.done >= w.count;
      else if (w.type === 'build') r.done = roles().has(roleOf(w.entry));
    }
    // Paid as soon as seen.
    for (const r of [...s.requests.open]) {
      if (!r.done) continue;
      s.requests.open.splice(s.requests.open.indexOf(r), 1);
      s.coins += r.reward.coins ?? 0;
      income.requests! += r.reward.coins ?? 0;
      if (r.reward.stock) addStock(s.owned, r.reward.stock);
      s.requests.nextAt = r.n < 5 ? play : play + REQUESTS.replaceAfter;
      busy += 5;
    }
  }
  const roleOf = (entry: string): string => {
    const e = COLLECTION.find((x) => x.id === entry);
    return e && 'role' in e.proof ? e.proof.role : entry;
  };

  /** What the open requests ask the player to do: builds to place, a job to do (waiting on purses asks nothing). */
  function requestWorks(): (Piece | 'fish' | 'mow')[] {
    const out: (Piece | 'fish' | 'mow')[] = [];
    for (const r of s.requests.open) {
      if (r.done) continue;
      const w = r.want;
      if (w.type === 'build') {
        const role = roleOf(w.entry);
        const ours = BUILD_ORDER.find((p) => p.roles?.includes(role) && p.from <= s.rank && !has(p.id));
        if (ours) {
          out.push(ours);
          continue;
        }
        // A request that would cost far more than it pays is left for later.
        const piece: Piece = { id: `req-${w.entry}`, cost: costOf(w.entry), roles: [role], people: Math.floor((costOf(w.entry).blocks ?? 0) / 4), from: 0 };
        const worth = (r.reward.coins ?? 0) + (r.reward.stock?.blocks ?? 0) * PRICE.blocks;
        if (afford(piece.cost).coins <= 2 * worth) out.push(piece);
      } else if (w.type === 'job' && w.job === 'fishing') out.push('fish');
      else if (w.type === 'job' && w.job === 'harvest' && mowable()) out.push('mow');
      else if (w.type === 'lesson' && w.id === 'homes') out.push(COTTAGE(built.length));
      else if (w.type === 'lesson' && w.id === 'pier' && has('pier')) out.push('fish');
    }
    return out;
  }

  // ── jobs ──
  function fish(): void {
    const day = Math.floor(s.calendar / CALENDAR_DAY);
    if (day !== fishDay) {
      fishDay = day;
      fishToday = 0;
    }
    fishToday++;
    const worth = Math.round(fishToday > FISHING.perDay ? FISH_WORTH * FISHING.thinned : FISH_WORTH);
    s.coins += worth;
    income.fish! += worth;
    if (s.lessons) s.lessons.fish++;
    for (const r of s.requests.open) if (!r.done && r.want.type === 'job' && r.want.job === 'fishing') r.want.done++;
    busy += FISH_EVERY;
  }
  /** The wheat field pays for each of its eight squares once a year, in late summer and autumn. */
  let mownYear = -1;
  let mown = 0;
  function mowable(): boolean {
    const year = Math.floor(s.calendar / CALENDAR_YEAR);
    return has('field') && harvestSeason(s.calendar) && (year !== mownYear || mown < 8);
  }
  function mow(): void {
    const year = Math.floor(s.calendar / CALENDAR_YEAR);
    if (year !== mownYear) {
      mownYear = year;
      mown = 0;
    }
    mown++;
    s.coins += HARVEST.square;
    income.harvest = (income.harvest ?? 0) + HARVEST.square;
    for (const r of s.requests.open) if (!r.done && r.want.type === 'job' && r.want.job === 'harvest') r.want.done++;
    busy += MOW_EVERY;
  }
  /** Fishing still pays well today (before the shoal thins). */
  const fishWorthIt = () => fishToday < FISHING.perDay || Math.floor(s.calendar / CALENDAR_DAY) !== fishDay;

  // ── ranks ──
  function rankFacts(): RankFacts {
    // Earners of the home island: the ranks are its standing.
    const staffed = new Set<EarnerKind>();
    const kinds = new Set<EarnerKind>();
    const props = new Set(built.flatMap((b) => b.piece.props ?? []));
    for (const b of built) {
      if (b.island !== 0 || !b.piece.earner) continue;
      kinds.add(b.piece.earner);
      if ((purses.get(b.key)?.rate ?? 0) > 0) staffed.add(b.piece.earner);
    }
    let villages = 0;
    for (let i = 1; i < islands; i++) if (villageOf(peopleOn(i), { chapel: hasOn('chapel', i), shop: hasOn('shop', i), wheat: hasOn('field', i) })) villages++;
    return { people: homePeople(), peopleAll: people(), staffed, earners: kinds, roles: roles(), props, settled: islands, launchedShip: shipLaunched, port: has('port'), villages, galleon: galleonLaunched };
  }
  const homePeople = () => built.filter((b) => b.island === 0).reduce((n, b) => n + (b.piece.people ?? 0), 0);
  function checkRank(): void {
    if (s.rank >= 5) return;
    const next = (s.rank + 1) as Rank;
    if (!rankMet(next, rankFacts())) return;
    s.rank = next;
    landGift(s, next); // the gift ship lands while the festival plays
    ranks.push({ rank: next, play, days: (clock - START) / 86_400_000 });
    if (next === 3) townIncome = { ...income };
    if (next === 4) cityAt = { clock, coins: totalIn() };
    say(`rank ${next}: ${people()} people, ${s.coins} coins; so far ${JSON.stringify(income)}; requests ${s.requests.made}, open ${JSON.stringify(s.requests.open.map((r) => r.want))}`);
    if (next >= RAID.fromRank && s.raids.nextAt === Infinity) s.raids.nextAt = firstRaidAt(play);
  }

  // ── raids: the player repels one in two, three in four once a keep and the Town's cannons stand
  // (nothing lost, a prize); from the others six looters' sacks of the treasury (raids.ts's sums, 10% at
  // most with the keep) get away. Purses are left out: the model taps them often. ──
  function raid(): void {
    if (s.rank < RAID.fromRank || play < s.raids.nextAt) return;
    const sighted = s.coins;
    const defended = has('keep') && has('cannons');
    let limit = raidLimit(sighted, has('keep'));
    let taken = 0;
    const repel = defended ? raidCount % 4 !== 3 : raidCount % 2 === 0;
    for (let i = 0; i < 6; i++) {
      const sack = sackFromTreasury(sighted, s.coins - taken, limit);
      limit -= sack;
      taken += sack;
    }
    const delta = repel ? repelledPrize(seed, raidCount, s.rank, []).coins : -taken;
    s.coins += delta;
    income.raids! += delta;
    raidCount++;
    s.raids.nextAt = nextRaidAt(seed, raidCount, play);
    busy += 90;
  }

  // ── the player's turn ──
  /** Where the next thing goes: the island it is for. */
  let target = 0;
  function nextPiece(): Piece | null {
    target = 0;
    // A Flag in hand: settle the next island of home waters.
    if (s.owned.flag > 0 && islands < 1 + choices.length) return { id: `settle${islands}`, cost: { flag: 1 }, settle: true, from: 3 };
    const want = s.rank < 5 ? RANKS[s.rank + 1]!.people : 0;
    const homeEarners = built.filter((b) => b.island === 0 && b.piece.earner && b.piece.earner !== 'shipyard').length;
    // Hands for the earners first (an unstaffed earner earns nothing), on each island.
    if (Math.floor(peopleOn(0) / PEOPLE_PER_WORKER) < homeEarners + 1 && peopleOn(0) < want + 12) return HOME_PIECE(built.length);
    for (let i = 1; i < islands; i++) {
      const e = built.filter((b) => b.island === i && b.piece.earner).length;
      if (e > 0 && Math.floor(peopleOn(i) / PEOPLE_PER_WORKER) < e) {
        target = i;
        return HOME_PIECE(built.length);
      }
    }
    const order = BUILD_ORDER.filter((p) => p.from <= s.rank && !has(p.id));
    if (order[0]) return order[0];
    for (let i = 1; i < islands; i++) {
      const next = colonyPieces(i, bountyOf[i]!).find((p) => !has(p.id));
      if (next) {
        target = i;
        return next;
      }
    }
    // A trader after the flagship (from City).
    if (s.rank >= 4 && shipLaunched && traders === 0 && islands > 1 && traderKeel < 0) return { id: 'trader', cost: {}, keel: 'cog', from: 4 };
    // Capital: a Flag to buy, once the gifts' are planted.
    if (s.rank >= 4 && islands < 4) return { id: `settle${islands}`, cost: { flag: 1 }, settle: true, from: 4 };
    // Each colony a village: Village's people on it.
    if (s.rank >= 4) {
      for (let i = 1; i < islands; i++) {
        if (peopleOn(i) < RANKS[2]!.people) {
          target = i;
          return HOME_PIECE(built.length);
        }
      }
    }
    // The galleon (a yard with a slip of eight): its keel, then the launch.
    if (s.rank >= 4 && traders > 0 && galleonKeel < 0) return { id: 'galleon', cost: {}, keel: 'galleon', from: 4 };
    if (s.rank === 4 && homePeople() >= RANKS[4]!.people && people() < want) {
      // Capital's people: on the colonies, home is full.
      target = 1 + (built.length % (islands - 1));
      return HOME_PIECE(built.length);
    }
    if (peopleOn(0) < (s.rank < 4 ? want : 0)) return HOME_PIECE(built.length);
    return null;
  }

  function turn(): void {
    if (busy > 0) return;
    // Purses: tap when there is a handful.
    let waiting = 0;
    for (const b of built) if (b.island === 0 && purses.get(b.key)) waiting += purseAmount(purses.get(b.key)!, clock);
    for (const k of ['chest@home', 'chest@colony']) if (purses.get(k)) waiting += purseAmount(purses.get(k)!, clock);
    const wanted = s.requests.open.some((r) => !r.done && (r.want.type === 'collect' || (r.want.type === 'lesson' && r.want.id === 'purse')));
    if (waiting >= 15 || (wanted && waiting >= PURSE.shown)) collectAll();
    settleRequests();
    openRequests();
    settleRequests();
    checkRank();
    if (keelLaid >= 0 && !shipLaunched && clock - keelLaid >= SHIPS.cog.buildMs) {
      shipLaunched = true;
      say('cog launched');
      checkRank();
    }
    if (galleonKeel >= 0 && !galleonLaunched && clock - galleonKeel >= SHIPS.galleon.buildMs) {
      // The galleon is the flagship now; the old cog turns trader on the same route.
      galleonLaunched = true;
      paybackAtGalleon = tradePayback();
      traders++;
      say('galleon launched');
      restaff();
      checkRank();
    }
    if (traderKeel >= 0 && traders === 0 && clock - traderKeel >= SHIPS.cog.buildMs) {
      traders = 1;
      traderAt = clock;
      say(`trader launched: ${traderHourly().toFixed(0)} coins an hour home and colony`);
      restaff();
    }
    // Colonies' purses: glide there and tap them when they hold a handful.
    if (islands > 1) {
      let far = 0;
      for (const b of built) if (b.island > 0) far += purses.get(b.key) ? purseAmount(purses.get(b.key)!, clock) : 0;
      if (far >= 30) {
        busy += GLIDE;
        collectAll();
      }
    }
    // What the requests ask, then what the build order wants: build what can be paid for, else lend a
    // hand where a request asks, else save (for the keel) or fish while it pays well.
    const works = requestWorks();
    const build = works.find((w): w is Piece => typeof w === 'object' && afford(w.cost).ok);
    const next = nextPiece();
    const piece = build ?? (next && !next.keel && afford(next.cost).ok ? next : null);
    if (piece) {
      if (piece.settle) {
        spendFor(piece.cost);
        const id = choices[islands - 1]!;
        regionOf.push(id);
        bountyOf.push(chart.regions[id]!.bounty);
        islands++;
        busy += 5 * 60; // sailing there with the flagship or the skiff, and planting the Flag
        say(`settled island ${islands} (${chart.regions[id]!.bounty}, ring ${chart.regions[id]!.ring})`);
        restaff();
        return;
      }
      place(piece, build ? 0 : target);
      return;
    }
    if (works.includes('fish')) return fish();
    if (works.includes('mow')) return mow();
    if (next?.keel && s.coins >= SHIPS[next.keel].keel) {
      // The keel is laid when the coins are there, and builds over clock time.
      s.coins -= SHIPS[next.keel].keel;
      income.keels = (income.keels ?? 0) + SHIPS[next.keel].keel;
      if (next.id === 'galleon') {
        galleonKeel = clock;
        say('galleon keel laid');
      } else if (next.id === 'trader') {
        traderKeel = clock;
        say('trader keel laid');
      } else {
        keelLaid = clock;
        built.push({ piece: next, key: 'cog@keel', since: play, island: 0 });
        say('keel laid');
      }
      return;
    }
    // Short of coins: fish while it pays well, else wait for the purses.
    if (fishWorthIt()) return fish();
    if (earningRate() <= 0 && totalStock() === 0) stuck += STEP;
  }
  const totalStock = () => STOCKS.reduce((n, st) => n + s.owned[st], 0);

  // ── the clock ──
  const days = opts.days ?? 21;
  const maxPlay = (opts.maxPlayHours ?? 1000) * 3600;
  const inSession = (t: number): boolean => {
    if (!profile.sessions) return true;
    const d = new Date(t);
    const minute = d.getUTCHours() * 60 + d.getUTCMinutes();
    return profile.sessions.some(([h, m]) => minute >= h * 60 && minute < h * 60 + m);
  };
  restaff();
  while (clock - START < days * 86_400_000 && play < maxPlay && s.rank < 5) {
    if (inSession(clock)) {
      play += STEP;
      s.play = play;
      s.calendar += STEP;
      clock += STEP * 1000;
      busy = Math.max(0, busy - STEP);
      raid();
      turn();
    } else {
      // Away: purses fill (they read the clock); a keel keeps being built. Jump a minute at a time.
      clock += 60_000;
    }
  }
  // Trader payback: from its launch, the chest coins it brought, per clock day.
  const payback = paybackAtGalleon ?? tradePayback();
  say(`end: ${people()} people, ${s.coins} coins, rank ${s.rank}, ${JSON.stringify(income)}; next ${nextPiece()?.id ?? '-'}, earning ${earningRate()}/h`);
  const city = cityAt as { clock: number; coins: number } | null;
  const cityPerDay = city && clock > city.clock ? (totalIn() - city.coins) / ((clock - city.clock) / 86_400_000) : null;
  const t = townIncome ?? { ...income };
  const purseShare = (income.purses ?? 0) - (t.purses ?? 0);
  const active = (income.fish ?? 0) + (income.requests ?? 0) + (income.prizes ?? 0) + (income.harvest ?? 0) - ((t.fish ?? 0) + (t.requests ?? 0) + (t.prizes ?? 0) + (t.harvest ?? 0));
  return { profile: profile.name, ranks, stuck, traderPayback: payback, cityPerDay, afterTown: { purses: purseShare, active }, coins: s.coins, people: people(), log };
}
