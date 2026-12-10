// The empire's rules (design 7): createEmpire() returns the `Empire` of src/empire/lights-api.ts that the
// town, the interface and the shell use. Owner: Rules.
//
// Pure: it never reads the clock, the DOM or storage. Time comes in through tick(now, play), the town
// through see(); what it holds is plain data, given out by snapshot() and taken back by createEmpire().

import { key, keyX, keyZ, type CellKey, type EdgeKey } from '@/core/grid';
import type { Edit, World } from '@/core/world';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { ruinedStructures } from '@/resolve/ruins';
import { BEACON_REACH, type Light, type LightMask } from '../light';
import { SPECIAL_PIECES, type ChainLink, type Empire, type EmpireEvents, type Find, type Gathering, type Goal, type Producer, type ProducerKind, type Ripe, type SpecialPiece, type Want } from '../lights-api';
import { findLinks, MADE_FROM, type Link } from './chains';
import { editCost, edgesOf, spentIn, squaresToBlocks, type Cost, type Spent } from './blocks';
import { awayEarnings, awayHours } from './away';
import { GIFTS, goalOf, LAST_RULED } from './chapters';
import { entryAt, newlyMade, playerContents, prizeOf, suggest } from './discover';
import { findProducers, homesOf, type Found } from './gold';
import { countWants, happinessOf, lowestOf, wantsOf, type WantCounts } from './happiness';
import {
  AWAY_MIN,
  BARN_REACH,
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
  COIN_SECONDS,
  COIN_SUMS,
  FIRST_NIGHT,
  FIRST_SETTLERS,
  FOODS,
  HAPPY_TO_ARRIVE,
  JOB,
  MAX_TICK,
  PEOPLE_PER_WORKER,
  SPECIAL,
  START_HAPPINESS,
  TOWN_DAY,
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
  carrying: { id: number; gold: number; at: CellKey; last: number; due: number }[];
  nextGathering: number;
  /** Chapter 3: the boat repaired; finds seen, salvaged, relit (with their column, for their light), mended. */
  boatRepaired: boolean;
  seen: string[];
  salvaged: string[];
  relit: { id: string; x: number; z: number }[];
  mended: { id: string; x: number; z: number }[];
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
    for (const c of o.carrying as Record<string, unknown>[]) if (c && num(c.gold, -1) >= 0) s.carrying.push({ id: num(c.id, 0), gold: num(c.gold, 0), at: num(c.at, 0), last: num(c.last, 0), due: num(c.due, 0) });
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
  let lastMask: LightMask | null = null;
  const findsById = new Map<string, Find>();
  let flags = 0;
  let natural = new Set<EdgeKey>(s.naturalEdges);
  // Staffing and rates, worked out again whenever people, producers or happiness change.
  let list: Producer[] = [];
  let byKey = new Map<string, Producer>();
  let allLinks: Link[] = [];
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
    const workers = Math.ceil(awake() / PEOPLE_PER_WORKER);
    const staffed = new Set<string>();
    for (let i = 0; i < found.length && i < workers; i++) staffed.add(found[i]!.key);
    const at = new Map<string, CellKey>(found.map((p) => [p.key, p.at]));
    // What arrives where: a made good (loaves) is worth only as much as its own input (flour) reaches its maker.
    const input = new Map<string, number>();
    for (const l of allLinks) if (staffed.has(l.from) && staffed.has(l.to)) input.set(`${l.to}|${l.good}`, Math.max(input.get(`${l.to}|${l.good}`) ?? 0, l.share));
    const bonus = new Map<string, number>();
    links = [];
    for (const l of allLinks) {
      if (!staffed.has(l.from) || !staffed.has(l.to)) continue;
      const from = MADE_FROM[l.good];
      const fed = from ? (input.get(`${l.from}|${from}`) ?? 0) : 1;
      const worth = CHAIN_UNIT * GOOD_VALUE[l.good] * l.share * fed;
      if (worth <= 0) continue;
      bonus.set(l.to, (bonus.get(l.to) ?? 0) + worth);
      links.push({ from: l.from, to: l.to, fromAt: at.get(l.from)!, toAt: at.get(l.to)!, good: l.good, steps: l.steps, share: l.share, rate: worth });
    }
    // The wants, now that what reaches where is known; then happiness multiplies every producer.
    const foods = new Set<string>();
    for (const l of links) if ((FOODS as readonly string[]).includes(l.good)) foods.add(l.good);
    const market = found.some((p) => staffed.has(p.key) && (p.kind === 'stall' || p.kind === 'inn'));
    wants = wantsOf(counts, awake(), foods.size + (market ? 1 : 0), s.raided);
    happiness = happinessOf(wants, START_HAPPINESS);
    const f = happinessFactor(happiness);
    for (const l of links) l.rate *= f;
    rate = 0;
    list = found.map((p) => {
      const on = staffed.has(p.key);
      const r = on ? (p.base + (bonus.get(p.key) ?? 0)) * f : 0;
      rate += r;
      return { key: p.key, kind: p.kind, at: p.at, rate: r, staffed: on };
    });
    byKey = new Map(list.map((p) => [p.key, p]));
  }

  // ── ripe bonuses ──
  function golden(key: string): boolean {
    return links.some((l) => l.from === key && l.share >= 1);
  }
  function ripeGold(p: Producer): number {
    return Math.round(Math.max(RIPE_MIN, RIPE_SECONDS * p.rate) * (golden(p.key) ? RIPE_GOLDEN : 1));
  }
  function barnFor(p: Producer): Producer | null {
    const x = keyX(p.at), z = keyZ(p.at);
    for (const b of list) if (b.kind === 'barn' && b.staffed && (keyX(b.at) - x) ** 2 + (keyZ(b.at) - z) ** 2 <= BARN_REACH * BARN_REACH) return b;
    return null;
  }
  function payGold(gold: number, at: CellKey): void {
    pay(gold, at);
  }
  function pay(gold: number, at: CellKey): void {
    if (gold <= 0) return;
    s.gold += gold;
    emit('earned', { at, gold });
  }
  function gather(key: string, by: 'tap' | 'job' | 'auto'): Gathering | null {
    const i = s.ripe.indexOf(key);
    const p = byKey.get(key);
    if (i < 0 || !p) return null;
    s.ripe.splice(i, 1);
    const gold = Math.round(ripeGold(p) * (by === 'job' ? RIPE_BY_JOB : 1));
    const to = links.find((l) => l.from === key);
    const stops: CellKey[] = to ? [p.at, to.toAt] : [p.at];
    const id = s.nextGathering++;
    if (by === 'auto') {
      const barn = barnFor(p);
      pay(gold, barn ? barn.at : p.at);
    } else s.carrying.push({ id, gold, at: stops[stops.length - 1]!, last: stops.length - 1, due: s.played + GATHER_TIMEOUT });
    emit('changed', null);
    return { id, key, kind: p.kind, gold, stops };
  }
  function carried(id: number, stop: number): void {
    const i = s.carrying.findIndex((c) => c.id === id);
    if (i < 0) return;
    const c = s.carrying[i]!;
    if (stop < c.last) return;
    s.carrying.splice(i, 1);
    pay(c.gold, c.at);
    emit('changed', null);
  }
  function ripen(dt: number): boolean {
    let changed = false;
    for (const p of list) {
      if (!p.staffed || !GROWERS.has(p.kind)) continue;
      if (s.ripe.includes(p.key)) continue;
      const g = (s.grow[p.key] ?? 0) + dt;
      if (g < RIPEN) {
        s.grow[p.key] = g;
        continue;
      }
      s.grow[p.key] = 0;
      s.ripe.push(p.key);
      changed = true;
      if (barnFor(p)) gather(p.key, 'auto');
      else emit('ripe', { key: p.key });
    }
    for (let i = s.carrying.length - 1; i >= 0; i--) {
      const c = s.carrying[i]!;
      if (c.due > s.played) continue;
      s.carrying.splice(i, 1);
      pay(c.gold, c.at);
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
      beaconsRelit: s.relit.length,
    });
  }
  function nightPassed(): boolean {
    return s.houseAt !== null && s.played - s.houseAt >= FIRST_NIGHT;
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
    counts = countWants(shape, mask, ruined);
    // Every producer, and those on clear land: one under mist (a lost light) sleeps, keeping what it had made.
    const all = findProducers(shape, dressing, null, ruined);
    found = mask ? all.filter((p) => mask.clear(keyX(p.anchor), keyZ(p.anchor))) : all;
    allLinks = findLinks(found, dressing?.nav ?? null);
    if (dressing) {
      // What belonged to buildings no longer there is let go (not while the dressing is pending: hives and quays need it).
      const keys = new Set(all.map((p) => p.key));
      for (const k of Object.keys(s.made)) if (!keys.has(k)) delete s.made[k];
      for (const k of Object.keys(s.grow)) if (!keys.has(k)) delete s.grow[k];
      s.ripe = s.ripe.filter((k) => keys.has(k));
    }
    homes = homesOf(shape, mask, ruined);
    homesAll = homesOf(shape, null, ruined);
    lastMask = mask;
    flags = 0;
    for (const b of w.blocks.values()) if (b.kind === 'flag' && !b.ruin) flags++;
    halls = 0;
    warehouses = 0;
    for (const [id, r] of shape.roles) {
      if (ruined.has(id)) continue;
      if (r.role === 'town-hall') halls++;
      else if (r.role === 'warehouse') warehouses++;
    }
    seen = true;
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
    for (const entry of newlyMade(playerContents(shape, dressing, mask, s.baseSeq ?? 0, s.mended), made)) {
      const prize = prizeOf(entry);
      s.discovered.push(entry.id);
      s.blocksIn += prize.blocks;
      s.gold += prize.gold;
      const at = entryAt(entry, shape, dressing) ?? found[0]?.at ?? 0;
      emit('discovered', { entry: entry.id, at, gold: prize.gold, blocks: prize.blocks });
      emit('blocks', { at, n: prize.blocks, why: 'discovery' });
    }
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
        emit('earned', { at: p.at, gold: n * coin });
        changed = true;
      } else s.made[p.key] = m;
    }
    if (ripen(dt)) changed = true;
    const due = boatDue();
    if (due === null) s.emptySince = null;
    else {
      if (s.emptySince === null) s.emptySince = s.played;
      if (due <= 0) {
        const room = s.people < FIRST_SETTLERS && happiness < HAPPY_TO_ARRIVE ? FIRST_SETTLERS - s.people : Infinity;
        const n = Math.min(BOAT_MAX, homes - awake(), room);
        s.people += n;
        s.lastBoat = s.played;
        restaff();
        emit('settlers', { n });
        changed = true;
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
  function boatDue(): number | null {
    if (awake() >= homes || (s.people >= FIRST_SETTLERS && happiness < HAPPY_TO_ARRIVE)) return null;
    const since = s.emptySince ?? s.played;
    const at = Math.max(since + FIRST_BOAT, s.lastBoat === null ? -Infinity : s.lastBoat + BOAT_EVERY / happinessFactor(happiness));
    return Math.max(0, at - s.played);
  }

  function beaconPrice(): number {
    return Math.round(BEACON.price * BEACON.growth ** s.relit.length);
  }
  function afterFind(): void {
    checkChapter();
    emit('changed', null);
  }

  function payAway(): void {
    const a = awayEarnings(list, awaySeconds, awayHours(halls, warehouses));
    awaySeconds = 0;
    if (a.gold <= 0) return;
    s.gold += a.gold;
    emit('away', a);
    emit('changed', null);
  }

  function allows(edits: readonly Edit[]): { ok: true; edits: readonly Edit[] } | { ok: false; why: 'blocks' | 'special' } {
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
      if (s.chapter > 1) return 1;
      if (s.houseAt === null) return 0;
      return Math.min(1, (s.played - s.houseAt) / FIRST_NIGHT);
    },
    producers: () => list,
    links: () => links,
    ripe() {
      const out: Ripe[] = [];
      for (const k of s.ripe) {
        const p = byKey.get(k);
        if (p) out.push({ key: k, at: p.at, kind: p.kind, golden: golden(k) });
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
      const taper = goes <= JOB.fullGoes ? 1 : JOB.taper ** (goes - JOB.fullGoes);
      if (job === 'fishing') {
        const gold = Math.max(1, Math.round(JOB.fishGold * (0.5 + q) * taper));
        pay(gold, at);
        emit('changed', null);
        return { gold, blocks: 0 };
      }
      const blocks = Math.max(1, Math.round(JOB.fellBlocks * (0.5 + q) * taper));
      addBlocks(blocks, at, 'felling');
      return { gold: 0, blocks };
    },
    get boat() {
      return { repaired: s.boatRepaired, cost: BOAT_REPAIR };
    },
    get beaconPrice() {
      return beaconPrice();
    },
    lights() {
      return s.relit.map((r) => beaconLight(r.id, r.x, r.z));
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
      if (pay.gold > 0) payGold(pay.gold, at);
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
    // Stage 3 (stubs: the rules behind them follow).
    setTowns: () => undefined,
    towns: () => [],
    meet: () => false,
    traderHere: () => null,
    deal: () => ({ ok: false, why: 'gone' }),
    gift: () => 0,
    touched: () => undefined,
    get raidDue() {
      return null;
    },
    get raiding() {
      return null;
    },
    raidOver: () => null,
    mendPrice: (squares) => ({ blocks: Math.ceil(squares / 3), gold: 0 }),
    payMend: () => false,
    powers: () => [],
    buyPower: () => false,
    usePower: () => false,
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
