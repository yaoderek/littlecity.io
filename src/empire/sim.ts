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

import { COLLECTION } from '@/guide/collection';
import { guideScenario } from '@/guide/entries';
import { buildScenario } from '@/scenario';
import type { EarnerKind, EmpireState, JobId, OpenRequest, PurseState, Rank, StockCount, StockId } from './api';
import { census } from './census';
import { newPurse, purseAmount, purseHours, setPurseRate, emptyPurse } from './purse';
import { landGift, rankMet, stockKnown, type RankFacts } from './rank';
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
  keel?: 'cog';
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
  { id: 'shipyard', cost: { blocks: 8 }, earner: 'shipyard', from: 3 },
  { id: 'cog', cost: {}, keel: 'cog', from: 3 },
  { id: 'cannons', cost: { cannon: 2 }, from: 3 },
  { id: 'keep', cost: { marble: 16 }, roles: ['keep'], from: 3 },
  { id: 'market-cross', cost: { marble: 2, stall: 2 }, props: ['D37.market-cross'], earner: 'stall', from: 3 },
  { id: 'bandstand', cost: { marble: 4, pillar: 4 }, earner: 'bandstand', from: 3 },
  { id: 'warehouse2', cost: { blocks: 12 }, people: 6, warehouse: true, from: 3 },
  // City
  { id: 'settle1', cost: { flag: 1 }, settle: true, from: 4 },
  { id: 'settle2', cost: { flag: 1 }, settle: true, from: 4 },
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

export interface SimResult {
  profile: string;
  /** Per rank reached: play seconds and clock days since the start. */
  ranks: { rank: Rank; play: number; days: number }[];
  /** Seconds of play the player had nothing to do: no stock to place, no coins to buy one, no purse filling, no job. */
  stuck: number;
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
  let raidCount = 0;
  const income: Record<string, number> = { purses: 0, fish: 0, requests: 0, prizes: 0, raids: 0, bought: 0 };
  const say = (m: string) => log.push(`${(play / 60).toFixed(1)}m d${((clock - START) / 86_400_000).toFixed(2)} ${m}`);

  // Founding: the Flag goes up at once and the Landing crates come ashore.
  s.founded = 0;
  s.owned.flag -= 1; // the settlers' Flag is planted (left = owned − used: we keep `owned` as "left" here)
  landGift(s, 0);
  // The natural pier of three docks is a fisher's pier from the start.
  built.push({ piece: { id: 'landing-pier', cost: {}, earner: 'pier', from: 0 }, key: 'pier@0', since: 0, island: 0 });

  const people = () => built.reduce((n, b) => n + (b.piece.people ?? 0), 0);
  const has = (id: string) => built.some((b) => b.piece.id === id);
  const roles = () => new Set(built.filter((b) => b.island === 0).flatMap((b) => b.piece.roles ?? []));
  const warehouses = () => built.filter((b) => b.piece.warehouse).length;

  /** The chains' bonuses: a model of what each earner's partners give it. */
  function rateOf(b: Built): number {
    const k = b.piece.earner!;
    let r = RATE[k];
    const stalls = built.filter((x) => x.piece.earner === 'stall').length;
    const quay = has('quay');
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
        if (has('shop') || has('inn')) r = BONUS.quayWithShop;
        break;
    }
    return r;
  }

  /** Purses: rates and caps as staffing and the chains have them now (banked first). */
  function restaff(): void {
    const hours = purseHours(warehouses());
    const earners = built.filter((b) => b.piece.earner && b.piece.earner !== 'shipyard').sort((a, b) => a.since - b.since || (a.key < b.key ? -1 : 1));
    let workers = Math.floor(people() / PEOPLE_PER_WORKER);
    for (const b of earners) {
      const full = rateOf(b);
      let p = purses.get(b.key);
      if (!p) purses.set(b.key, (p = newPurse(b.key, full, 0, hours, clock, b.since)));
      const working = workers > 0;
      if (working) workers--;
      setPurseRate(p, working ? full : 0, full * hours, clock);
    }
  }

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
    const staffed = new Set<EarnerKind>();
    const kinds = new Set<EarnerKind>();
    for (const b of built) {
      if (!b.piece.earner) continue;
      kinds.add(b.piece.earner);
      if ((purses.get(b.key)?.rate ?? 0) > 0) staffed.add(b.piece.earner);
    }
    const props = new Set(built.flatMap((b) => b.piece.props ?? []));
    return { people: homePeople(), peopleAll: people(), staffed, earners: kinds, roles: roles(), props, settled: islands, launchedShip: shipLaunched, port: has('port') };
  }
  const homePeople = () => built.filter((b) => b.island === 0).reduce((n, b) => n + (b.piece.people ?? 0), 0);
  function checkRank(): void {
    if (s.rank >= 5) return;
    const next = (s.rank + 1) as Rank;
    if (!rankMet(next, rankFacts())) return;
    s.rank = next;
    landGift(s, next); // the gift ship lands while the festival plays
    ranks.push({ rank: next, play, days: (clock - START) / 86_400_000 });
    say(`rank ${next}: ${people()} people, ${s.coins} coins; so far ${JSON.stringify(income)}; requests ${s.requests.made}, open ${JSON.stringify(s.requests.open.map((r) => r.want))}`);
    if (next >= RAID.fromRank && s.raids.nextAt === Infinity) s.raids.nextAt = firstRaidAt(play);
  }

  // ── raids: the player repels two in three (cannons, the hand, the town's people); from the others half the sacks are tapped back ──
  function raid(): void {
    if (s.rank < RAID.fromRank || play < s.raids.nextAt) return;
    let limit = raidLimit(s.coins);
    let taken = 0;
    const repel = raidCount % 3 !== 2;
    for (let i = 0; i < 4; i++) {
      const sack = sackFromTreasury(s.coins - taken, limit);
      limit -= sack;
      taken += sack;
    }
    const delta = repel ? repelledPrize(seed, raidCount, s.rank, []).coins : -Math.round(taken / 2);
    s.coins += delta;
    income.raids! += delta;
    raidCount++;
    s.raids.nextAt = nextRaidAt(seed, raidCount, play);
    busy += 90;
  }

  // ── the player's turn ──
  function nextPiece(): Piece | null {
    const order = BUILD_ORDER.filter((p) => p.from <= s.rank && !has(p.id));
    const want = s.rank < 5 ? RANKS[s.rank + 1]!.people : 0;
    const earners = built.filter((b) => b.piece.earner && b.piece.earner !== 'shipyard').length;
    // Hands for the earners first (an unstaffed earner earns nothing), then the build order, then homes for the next rank.
    if (Math.floor(people() / PEOPLE_PER_WORKER) < earners + 1 && people() < want + 12) return HOME_PIECE(built.length);
    if (order[0]) return order[0];
    if (people() < want) return HOME_PIECE(built.length);
    return null;
  }

  function turn(): void {
    if (busy > 0) return;
    // Purses: tap when there is a handful.
    let waiting = 0;
    for (const p of purses.values()) waiting += purseAmount(p, clock);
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
    // What the requests ask, then what the build order wants: build what can be paid for, else lend a
    // hand where a request asks, else save (for the keel) or fish while it pays well.
    const works = requestWorks();
    const build = works.find((w): w is Piece => typeof w === 'object' && afford(w.cost).ok);
    const next = nextPiece();
    const piece = build ?? (next && !next.keel && afford(next.cost).ok ? next : null);
    if (piece) {
      if (piece.settle) {
        islands++;
        busy += 10 * 60; // the voyage there and back
        spendFor(piece.cost);
        built.push({ piece, key: piece.id, since: play, island: islands - 1 });
        say(`settled island ${islands}`);
        return;
      }
      place(piece);
      return;
    }
    if (works.includes('fish')) return fish();
    if (works.includes('mow')) return mow();
    if (next?.keel && s.coins >= SHIPS.cog.keel) {
      // The keel is laid when the coins are there, and builds over clock time.
      s.coins -= SHIPS.cog.keel;
      keelLaid = clock;
      built.push({ piece: next, key: 'cog@keel', since: play, island: 0 });
      say('keel laid');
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
  say(`end: ${people()} people, ${s.coins} coins, rank ${s.rank}, ${JSON.stringify(income)}; next ${nextPiece()?.id ?? '-'}, earning ${earningRate()}/h`);
  return { profile: profile.name, ranks, stuck, coins: s.coins, people: people(), log };
}
