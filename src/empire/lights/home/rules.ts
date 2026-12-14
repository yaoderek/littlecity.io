// Home's rules: landfall, settlers, jobs, work and its chains, happiness, days and nights. Owner: Home.
// installHome() puts the rules other areas call onto the context; homeApi() is Home's part of the Empire.

import { type CellKey, keyX, keyZ } from '@/core/grid';
import { COLLECTION } from '@/guide/collection';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import type { LightMask } from '../../light';
import { type BigDayKind, type Empire, type FlagOffer, type Gathering, type Good, type Idea, type Producer, type ProducerKind, type Ripe, type SparGrant, type SpecialPiece, type Trade, type Want, WANTS, type Wish } from '../../lights-api';
import type { Ctx } from '../shared/context';
import { stanceOf } from '../neighbours/towns';
import { BARN_REACH, BEFORE_GOLD, BIG, BLOCK_WORKS, BOAT_EVERY, BOAT_GROWTH, CARRY, CHAIN_UNIT, FIRE_LEVELS, FIRE_NIGHT, FIRST_BOAT, FIRST_SETTLERS, FOODS, GATHER_TIMEOUT, GOOD_VALUE, HAPPY_TO_ARRIVE, JOB, PENCIL, RATE, RIPE_BY_JOB, RIPE_GOLDEN, RIPE_MIN, RIPE_SECONDS, RIPEN, SHIP_ROUTE, SPECIAL, STANDING, START_HAPPINESS, SWELL, TAUGHT, TOWN_DAY, WORK_REACH } from '../tuning';
import { MADE_FROM } from './chains';
import { entryAt, heightBy, madeCost, newlyMade, playerContents, prizeNow, type PrizeTown, suggest } from './discover';
import type { Found } from './gold';
import { wantsOf } from './happiness';
import { col, eaten, type HomeGoods, INGREDIENTS, MAKER, WISH_GOODS, wishesOf } from './goods';
import { flagOffer, offered, type OfferFacts } from './offer';
import { answerTo, walkSteps, wouldAnswer } from './answer';
import { workDoors } from './staff';
import { HOME_BAG, ideasOf, type Ideas } from './ideas';
import { lendingOf, type Lending } from './lend';
import { type Reach, reachOf } from './reach';
import { EATEN, FIRST_DUSK, STOCK, WISHES } from './tuning';
import { ledgerApi } from '../shared/ledger';
import { heardSky } from './visits';
import { FIRST_DAWN, skyAt } from '../sky';

/** Home's rules the Empire's part reads beside the context's (kept here so the shared context need not grow). */
const homeOf = new WeakMap<Ctx, { ideas: Ideas; lending: Lending; firstStall(): boolean; goods: Home03; reach: Reach; prizeTown(): PrizeTown; shownRate(): number }>();

/** Home 03's session state: what reaches each home, the homes lived in, the wishes shown, loads a minute left unsold. */
interface Home03 {
  homes: HomeGoods[];
  lived: Set<number>;
  wishes: Wish[];
  excess: Map<string, Map<Good, number>>;
  offered(thing: string): boolean | undefined;
  /** (Home 06d) The Flag's offer and what is missing. */
  flagOffer(): FlagOffer;
}
function home03(): Home03 {
  return { homes: [], lived: new Set(), wishes: [], excess: new Map(), offered: () => undefined, flagOffer: () => flagOffer({ knows: () => false, people: 0, bestGoods: 0, built: new Set(), flags: 0 }, false) };
}

/** A seller's unsold loads by good, kept in Home's bag of the save (seller key → good → loads). */
type Stock = Record<string, Partial<Record<Good, number>>>;
function stockOf(ctx: Ctx): Stock {
  const b = (ctx.s.content[HOME_BAG] as { stock?: Stock } | undefined) ?? (ctx.s.content[HOME_BAG] = { once: [] } as { stock?: Stock });
  return (b.stock ??= {});
}

/** The sky of a game that opens at dawn (Home 02): its first dusk comes FIRST_DUSK seconds of play in. */
export function skyFromDawn(t: number): ReturnType<typeof skyAt> {
  return skyAt(t + FIRST_DAWN);
}

/** Happiness multiplies what the town makes: ×0.6 at 0, ×1 at 50, ×1.5 at 100 (design 7.4). */
export function happinessFactor(h: number): number {
  const c = Math.max(0, Math.min(100, h));
  return c <= 50 ? 0.6 + (0.4 * c) / 50 : 1 + (0.5 * (c - 50)) / 50;
}

/** The producers that sell what reaches them (a load every CARRY.sellEvery seconds). */
const SELLERS = new Set<ProducerKind>(['stall', 'shop', 'inn', 'bakery']);

/** The rock fisher's key among the producers. */
const FISHER_KEY = 'fisher@taught';

/** What each spar brings to the edge of the light, in order (Round A, proposal 5). */
const SPAR_GRANTS: readonly SparGrant[] = ['barrel', 'survivor', 'chest', 'far-light', 'cat'];

/** Growers ripen bonuses (design 7.2). */
const GROWERS = new Set<ProducerKind>(['wheat-field', 'orchard', 'paddock', 'herb-garden', 'hives']);

/** A height lies by her town (the Lookout cottage is offered only then): read from the town last seen. */
const heightOf = new WeakMap<Ctx, boolean>();

export function installHome(ctx: Ctx): void {
  const s = ctx.s;
  const emit = ctx.emit;
  const ideas = ideasOf(ctx);
  /** Blocks before gold (Home 02): until the town knows gold, nothing pays gold. */
  const goldKnown = () => ideas.knows('gold');
  const payAll = ctx.pay;
  ctx.pay = (gold, at, why) => {
    if (goldKnown()) payAll(gold, at, why);
  };
  /** People counted: those whose homes stand on clear land (a lost light's people sleep with its land). */
  function awake(): number {
    return Math.min(s.people, ctx.homes);
  }
  /** Home 03: what reaches each home, the homes lived in, the wishes shown, the loads waiting unsold at each seller. */
  const goods = home03();
  /** Home 03b, 12c: every home is lived in the moment it stands; the homes fill in the order built. */
  const reach = reachOf(ctx);
  /** The columns of trees, fountains, gardens and plazas: read once a look. */
  const greenOf = new WeakMap<object, Set<string>>();
  function greenCols(): Set<string> {
    let g = greenOf.get(ctx.walks);
    if (g) return g;
    g = new Set();
    const w = ctx.world;
    if (w) {
      for (const [c, b] of w.blocks) if ((b.kind === 'tree' || b.kind === 'fountain') && !b.ruin) g.add(col(keyX(c), keyZ(c)));
      for (const [c, f] of w.floors) if (f === 'garden' || f === 'plaza') g.add(col(keyX(c), keyZ(c)));
    }
    greenOf.set(ctx.walks, g);
    return g;
  }
  /** The homes a town's happiness is the mean of: those lived in (all of them while none is). */
  function counted(): HomeGoods[] {
    const lived = goods.homes.filter((h) => goods.lived.has(h.id));
    return lived.length > 0 ? lived : goods.homes;
  }
  function townHappiness(homes: readonly HomeGoods[], t: number): number {
    const inTown = homes.filter((h) => (ctx.houseTown.get(h.id) ?? 0) === t);
    const lived = inTown.filter((h) => goods.lived.has(h.id));
    const use = lived.length > 0 ? lived : inTown;
    return use.length === 0 ? START_HAPPINESS : Math.round(use.reduce((a, h) => a + h.happy, 0) / use.length);
  }
  function eatenNow(staffed: ReadonlySet<string>, kindOf: ReadonlyMap<string, ProducerKind>): HomeGoods[] {
    // A seller holds what a load of reaches it (a bakery's flour is loaves); the excess waits unsold (kept for traders).
    const stocked = new Map<string, Set<Good>>();
    const held = new Set<string>();
    for (const l of ctx.links) {
      const k = kindOf.get(l.to);
      if (!k || !SELLERS.has(k) || l.share <= 0 || l.good === 'ship') continue;
      let set = stocked.get(l.to);
      if (!set) stocked.set(l.to, (set = new Set()));
      set.add(k === 'bakery' && l.good === 'flour' ? 'loaves' : l.good);
      held.add(`${l.from}|${l.to}|${l.good}`);
    }
    // What arrives beyond a load every CARRY.sellEvery waits unsold, by good (loads a minute).
    goods.excess = new Map();
    const sells = 60 / CARRY.sellEvery;
    const work = ctx.allLinks.filter((l) => held.has(`${l.from}|${l.to}|${l.good}`));
    const arriving = new Map<string, number>();
    for (const l of work) arriving.set(l.to, (arriving.get(l.to) ?? 0) + l.carried);
    for (const l of work) {
      const a = arriving.get(l.to)!;
      if (a <= sells) continue;
      const g: Good = kindOf.get(l.to) === 'bakery' && l.good === 'flour' ? 'loaves' : (l.good as Good);
      let m = goods.excess.get(l.to);
      if (!m) goods.excess.set(l.to, (m = new Map()));
      m.set(g, (m.get(g) ?? 0) + l.carried * (1 - sells / a));
    }
    goods.homes = eaten({ homes: ctx.homeList, found: ctx.found, staffed, stocked, walks: ctx.walks, green: greenCols() });
    // Every home is lived in, filled in the order built (Home 12c).
    goods.lived = new Set(reach.filled().keys());
    // Apples eaten at home teach the orchard; a wish whose good now reaches its home is answered (once).
    if (goods.homes.some((h) => h.goods.has('apples'))) ideas.mark('orchard');
    const byId = new Map(goods.homes.map((h) => [h.id, h]));
    for (const w of goods.wishes)
      if (byId.get(w.home)?.goods.has(w.good)) {
        ideas.mark('wish');
        emit('wishAnswered', { home: w.home, at: w.at, good: w.good });
      }
    goods.wishes = wishesOf(counted(), ctx.found, (k) => offeredNow(k) !== false, WISHES);
    return goods.homes;
  }
  /** What offering in turn reads of the town now. */
  function offerFacts(): OfferFacts {
    const built = new Set<string>([...ctx.found.map((p) => p.kind), ...s.discovered]);
    for (const [p, n] of Object.entries(s.bought.specials)) if ((n ?? 0) > 0) built.add(p);
    if (ctx.flags > 0) built.add('flag');
    let best: HomeGoods | null = null;
    for (const h of goods.homes) if (!best || h.goods.size > best.goods.size) best = h;
    const top = best;
    const bestHas = top ? WISH_GOODS.filter((g) => top.goods.has(g)) : [];
    return { knows: (i) => ideas.knows(i), people: awake(), bestGoods: best?.goods.size ?? 0, bestHas, built, flags: ctx.flags };
  }
  /** (Home 06d) Once the Flag is offered it stays offered: marked `flagOffered` in Home's bag (missing in older saves: their numbers say it). */
  function flagLatched(): boolean {
    const b = s.content[HOME_BAG] as { flagOffered?: unknown } | undefined;
    return !!b && typeof b === 'object' && b.flagOffered === true;
  }
  function flagNow(): FlagOffer {
    const o = flagOffer(offerFacts(), flagLatched());
    if (o.offered && !flagLatched()) {
      const b = s.content[HOME_BAG] as object | undefined;
      s.content[HOME_BAG] = Object.assign(b && typeof b === 'object' ? b : { once: [] }, { flagOffered: true });
    }
    return o;
  }
  function offeredNow(thing: string): boolean | undefined {
    if (thing === 'flag') return flagNow().offered;
    return offered(thing, offerFacts());
  }
  goods.offered = offeredNow;
  goods.flagOffer = flagNow;
  function restaff(): void {
    // Every place works (Home 12; was Hands wanted): every producer of each of her towns is worked from the
    // moment it stands, whatever the people. Its drawn worker comes from the nearest lived-in home of its own town
    // (./staff.ts `workDoors`). The taught trades (woodcutter, fisher, gatherer) are hands added, as before.
    const n = Math.max(1, ctx.homeTownsAt.length);
    const peopleIn = new Array<number>(n).fill(0);
    // The homes fill in the order they were built, every one of them (Home 12c).
    const filled = reach.filled();
    const lived = new Set<number>();
    for (const [id, k] of filled) {
      peopleIn[ctx.houseTown.get(id) ?? 0]! += k;
      if (k > 0) lived.add(id);
    }
    const doorOf = new Map<string, CellKey>();
    for (let t = 0; t < n; t++) {
      const fs = ctx.found.filter((p) => (ctx.producerTown.get(p.key) ?? 0) === t);
      const hs = ctx.homeList.filter((h) => (ctx.houseTown.get(h.id) ?? 0) === t);
      for (const [k, d] of workDoors(fs, hs, ctx.walks, lived)) doorOf.set(k, d);
    }
    const staffed = new Set<string>(doorOf.keys());
    const at = new Map<string, CellKey>(ctx.found.map((p) => [p.key, p.at]));
    const kindOf = new Map<string, ProducerKind>(ctx.found.map((p) => [p.key, p.kind]));
    // What arrives where: a made good (loaves) is worth only as much as its own input (flour) reaches its maker.
    const input = new Map<string, number>();
    for (const l of ctx.allLinks) if (staffed.has(l.from) && staffed.has(l.to)) input.set(`${l.to}|${l.good}`, Math.max(input.get(`${l.to}|${l.good}`) ?? 0, l.share));
    const bonus = new Map<string, number>();
    ctx.links = [];
    // A seller sells a load every CARRY.sellEvery seconds: what else arrives waits at its counter (Stage 4).
    const working = ctx.allLinks.filter((l) => staffed.has(l.from) && staffed.has(l.to));
    const arriving = new Map<string, number>();
    for (const l of working) if (SELLERS.has(kindOf.get(l.to)!)) arriving.set(l.to, (arriving.get(l.to) ?? 0) + l.carried);
    const sells = 60 / CARRY.sellEvery;
    ctx.waiting = new Map();
    for (const [k, a] of arriving) if (a > sells) ctx.waiting.set(k, Math.min(CARRY.stack, Math.round((CARRY.stack * (a - sells)) / a)));
    for (const l of working) {
      const sold = SELLERS.has(kindOf.get(l.to)!) ? Math.min(1, sells / Math.max(sells, arriving.get(l.to) ?? 0)) : 1;
      const share = l.share * sold;
      // Loads made and not carried stack at the source's door.
      if (l.share < 1) ctx.waiting.set(l.from, Math.max(ctx.waiting.get(l.from) ?? 0, Math.min(CARRY.stack, Math.round(CARRY.stack * (1 - l.share)))));
      const from = MADE_FROM[l.good];
      const fed = from ? (input.get(`${l.from}|${from}`) ?? 0) : 1;
      const worth = CHAIN_UNIT * GOOD_VALUE[l.good] * share * fed;
      if (worth <= 0) continue;
      bonus.set(l.to, (bonus.get(l.to) ?? 0) + worth);
      ctx.links.push({ from: l.from, to: l.to, fromAt: at.get(l.from)!, toAt: at.get(l.to)!, good: l.good, steps: l.steps, share, rate: worth, cart: l.cart, made: l.made, carried: l.carried * sold });
    }
    // A taught rock fisher carries the catch to the nearest staffed stall within WORK_REACH steps (proposal 11).
    const fisher = s.taught.fisher;
    if (fisher) {
      let best: Found | null = null;
      let bd = WORK_REACH + 1;
      for (const p of ctx.found) {
        if (p.kind !== 'stall' || !staffed.has(p.key)) continue;
        const d = Math.abs(keyX(p.at) - keyX(fisher.home)) + Math.abs(keyZ(p.at) - keyZ(fisher.home));
        if (d < bd) {
          bd = d;
          best = p;
        }
      }
      if (best) {
        bonus.set(best.key, (bonus.get(best.key) ?? 0) + TAUGHT.fisherRate);
        ctx.links.push({ from: FISHER_KEY, to: best.key, fromAt: fisher.home, toAt: best.at, good: 'fish', steps: bd, share: 1, rate: TAUGHT.fisherRate });
      }
    }
    // Goods eaten (Home 03): what reaches each home's door, by walk, and so each home's happiness.
    const homesNow = eatenNow(staffed, kindOf);
    const today = Math.floor(s.played / TOWN_DAY);
    const happyIn = new Array<number>(n).fill(START_HAPPINESS);
    const wantsIn: Record<Want, number | null>[] = [];
    for (let t = 0; t < n; t++) {
      const foods = new Set<string>();
      for (const l of ctx.links) if ((FOODS as readonly string[]).includes(l.good) && (ctx.producerTown.get(l.to) ?? 0) === t) foods.add(l.good);
      const market = ctx.found.some((p) => staffed.has(p.key) && (ctx.producerTown.get(p.key) ?? 0) === t && (p.kind === 'stall' || p.kind === 'inn'));
      // Big days: a harvest supper doubles the food the next town day; a show meets fun for the rest of its day;
      // a wedding lifts happiness until the next town day (Round A, proposal 4).
      const kinds = foods.size + (market ? 1 : 0);
      const w = wantsOf(ctx.countsIn[t] ?? ctx.counts, peopleIn[t]!, s.big.supperFeeds === today ? kinds * 2 : kinds, s.raided);
      if (s.big.showDay === today && w.fun !== null) w.fun = 1;
      wantsIn.push(w);
      happyIn[t] = Math.min(100, townHappiness(homesNow, t) + (s.big.weddingDay === today ? BIG.weddingHappiness : 0));
    }
    const all = peopleIn.reduce((a, b) => a + b, 0);
    ctx.happiness = all > 0 ? Math.round(peopleIn.reduce((a, p, t) => a + p * happyIn[t]!, 0) / all) : happyIn[0]!;
    ctx.wants = { food: null, green: null, fun: null, pride: null, safety: null };
    for (const want of WANTS) {
      let sum = 0;
      let weight = 0;
      wantsIn.forEach((w, t) => {
        if (w[want] === null) return;
        sum += w[want]! * Math.max(1, peopleIn[t]!);
        weight += Math.max(1, peopleIn[t]!);
      });
      ctx.wants[want] = weight > 0 ? sum / weight : null;
    }
    ctx.townHappy = happyIn;
    ctx.townPeople = peopleIn;
    const factorOf = (key: string) => happinessFactor(happyIn[ctx.producerTown.get(key) ?? 0]!);
    const f = happinessFactor(ctx.happiness);
    for (const l of ctx.links) l.rate *= factorOf(l.to);
    ctx.rate = 0;
    ctx.list = ctx.found.map((p) => {
      const on = staffed.has(p.key);
      const marketDay = ctx.bigOn.market !== undefined && p.plaza === ctx.bigOn.market && (p.kind === 'stall' || p.kind === 'shop' || p.kind === 'inn' || p.kind === 'bakery');
      const r = on ? (p.base + (bonus.get(p.key) ?? 0)) * factorOf(p.key) * (marketDay ? BIG.marketMultiplier : 1) : 0;
      ctx.rate += r;
      return { key: p.key, kind: p.kind, at: p.at, rate: r, staffed: on, worker: doorOf.get(p.key) ?? null, waiting: on ? (ctx.waiting.get(p.key) ?? 0) : 0 };
    });
    // A friendly town's route pays a steady rate (no workers of the player's: her crew sails it).
    const shore = ctx.landingAt();
    for (const t of ctx.townList) {
      if (stanceOf(ctx.townOf(t.id).standing) !== 'friendly' || shore === null) continue;
      const r = RATE.route * f;
      ctx.rate += r;
      ctx.list.push({ key: `route@${t.id}`, kind: 'route', at: shore, rate: r, staffed: true, worker: null });
    }
    // A ship of the player's on a route to a friendly town (Stage 4): nearly three good stalls, growing with standing.
    for (const sh of s.ships) {
      if (sh.state !== 'route' || sh.route === null || shore === null) continue;
      const r = SHIP_ROUTE.rate * (ctx.townOf(sh.route).standing / STANDING.friendly) * f;
      ctx.rate += r;
      ctx.list.push({ key: `ship@${sh.id}`, kind: 'route', at: shore, rate: r, staffed: true, worker: null });
    }
    // The rock fisher is a worker of the town, earning through the stall she feeds.
    if (s.taught.fisher) ctx.list.push({ key: FISHER_KEY, kind: 'fisher', at: s.taught.fisher.home, rate: 0, staffed: true, worker: s.taught.fisher.home });
    // Blocks before gold (Home 02): the town earns nothing until it knows gold (a seller stands, gold is held).
    ideas.notice();
    if (!goldKnown()) {
      ctx.rate = 0;
      for (const p of ctx.list) p.rate = 0;
      for (const l of ctx.links) l.rate = 0;
    }
    ctx.byKey = new Map(ctx.list.map((p) => [p.key, p]));
  }
  function golden(key: string): boolean {
    return ctx.links.some((l) => l.from === key && l.share >= 1);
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
    if (!goldKnown()) return 0;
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
    for (const b of ctx.list) if (b.kind === 'barn' && b.staffed && (keyX(b.at) - x) ** 2 + (keyZ(b.at) - z) ** 2 <= BARN_REACH * BARN_REACH) return b;
    return null;
  }
  // (Home 10c) The shown rate: the steady rate and what the town gathered by itself ('auto') in the last
  // SHOWN.window seconds of play, over that window (over the play since the load while there has been less,
  // but never over less than SHOWN.least, so one early pay does not read as a fortune). Not saved: after a
  // load it starts from the steady rate and fills in. Only the count reads it; everything else keeps `rate`.
  const SHOWN = { window: 120, least: 30 } as const;
  const autoPaid: { at: number; gold: number }[] = [];
  const loadedAt = s.played;
  function shownRate(): number {
    const from = s.played - SHOWN.window;
    while (autoPaid.length > 0 && autoPaid[0]!.at <= from) autoPaid.shift();
    if (autoPaid.length === 0) return ctx.rate;
    let sum = 0;
    for (const a of autoPaid) sum += a.gold;
    return ctx.rate + sum / Math.min(SHOWN.window, Math.max(SHOWN.least, s.played - loadedAt));
  }
  function gather(key: string, by: 'tap' | 'job' | 'auto'): Gathering | null {
    const i = s.ripe.indexOf(key);
    const p = ctx.byKey.get(key);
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
    const to = ctx.links.find((l) => l.from === key);
    const stops: CellKey[] = to ? [p.at, to.toAt] : [p.at];
    const id = s.nextGathering++;
    // (Home 10b) A tap pays at the tap, at the crop: its coin rises there and the count moves with it; the
    // load carried in afterwards pays nothing more (it is not in `carrying`; `carried` finds nothing to pay).
    // What the town gathers by itself (a barn, the taught gatherer) is paid now too, quietly: why 'auto',
    // no coin. A job's gathering is paid when its load is carried in, as before. (A save from before 10b
    // holds tapped loads in `carrying` with their gold: they are paid once, on arrival or time-out.)
    if (by === 'auto') {
      const barn = barnFor(p);
      ctx.pay(gold, barn ? barn.at : p.at, 'auto');
      if (gold > 0) autoPaid.push({ at: s.played, gold });
    } else if (by === 'tap') ctx.pay(gold, p.at, 'gather');
    else s.carrying.push({ id, gold, at: stops[stops.length - 1]!, last: stops.length - 1, due: s.played + GATHER_TIMEOUT });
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
    ctx.pay(c.gold, c.at, c.deal ? 'deal' : 'gather');
    if (c.deal) ctx.dealDone(c.deal.town, c.deal.index);
    emit('changed', null);
  }
  function ripen(dt: number): boolean {
    let changed = false;
    // Kept for traders (Home 03): what waits unsold at a seller piles up, to STOCK.max loads of each good.
    if (goods.excess.size > 0) {
      const st = stockOf(ctx);
      for (const [k, m] of goods.excess)
        for (const [g, v] of m) {
          const r = (st[k] ??= {});
          r[g] = Math.min(STOCK.max, (r[g] ?? 0) + (v * dt) / 60);
        }
    }
    for (const p of ctx.list) {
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
      ctx.pay(c.gold, c.at, c.deal ? 'deal' : 'gather');
      if (c.deal) ctx.dealDone(c.deal.town, c.deal.index);
      changed = true;
    }
    return changed;
  }
  /** The first night's fire: bright, low, embers by thirds of the night since it was last made bright. */
  function glow(): number {
    const n = s.night;
    if (n.first !== 'night' || n.allNight) return 1;
    const step = Math.min(2, Math.floor(Math.max(0, n.progress - n.brightAt) * 3));
    return FIRE_NIGHT.glow[step]!;
  }
  function sky(part: 'day' | 'dusk' | 'night' | 'dawn', progress: number): void {
    // (Home 08) The part noted for the visitors' and moments' slots (./visits.ts).
    heardSky(ctx, part);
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
      emit('blocks', { at: ctx.firstHome, n: FIRE_NIGHT.heldBlocks, why: 'fire' });
    }
    ctx.checkChapter();
    emit('changed', null);
  }
  /** Spars fed this session, by their place (sparsAt): a reload lays the ones left again. */
  const sparTaken = new Set<number>();
  function nextGrant(): SparGrant {
    return SPAR_GRANTS[Math.min(s.night.grants, SPAR_GRANTS.length - 1)]!;
  }
  function sparPays(): { gold: number; blocks: number } {
    const g = nextGrant();
    if (g === 'barrel') return goldKnown() && ideas.sold() ? { gold: FIRE_NIGHT.barrelGold, blocks: 0 } : { gold: 0, blocks: BEFORE_GOLD.barrelBlocks };
    return g === 'chest' ? { gold: 0, blocks: FIRE_NIGHT.chestBlocks } : { gold: 0, blocks: 0 };
  }
  /** A spar thrown on the fire: the one at place `i`, or (by the old call) the first still lying. */
  function feedSpar(i?: number): SparGrant | null {
    const n = s.night;
    if (n.first !== 'night' || n.spars <= 0) return null;
    if (i === undefined) {
      const first = lending.sparsAt()[0];
      if (first) sparTaken.add(Number(first.key.slice(5)));
    } else {
      if (sparTaken.has(i)) return null;
      sparTaken.add(i);
    }
    n.spars--;
    n.brightAt = n.progress;
    const grant = nextGrant();
    n.grants++;
    const at = ctx.firstHome ?? ctx.found[0]?.at ?? 0;
    // The barrel: gold once the town knows it and has sold (Home 06a5), a Block before (Home 02).
    if (grant === 'barrel') {
      if (goldKnown() && ideas.sold()) ctx.pay(FIRE_NIGHT.barrelGold, at, 'spar');
      else ctx.addBlocks(BEFORE_GOLD.barrelBlocks, at, 'fire');
    }
    else if (grant === 'chest') ctx.addBlocks(FIRE_NIGHT.chestBlocks, at, 'fire');
    else if (grant === 'survivor') {
      if (awake() < ctx.homes) {
        s.people++;
        restaff();
        emit('settlers', { n: 1 });
      } else n.survivorOwed = true; // she waits by the fire for a bed
    }
    emit('changed', null);
    return grant;
  }
  /** What the town is now, for what a Discovery pays (prizeNow). */
  function prizeTown(): PrizeTown {
    return { knowsGold: goldKnown(), sold: ideas.sold(), made: s.discovered.length };
  }
  function discover(shape: ShapePlan, dressing: DressingPlan | null, mask: LightMask | null): void {
    heightOf.set(ctx, heightBy(shape));
    const made = new Set(s.discovered);
    for (const entry of newlyMade(playerContents(shape, dressing, mask, s.baseSeq ?? 0, ctx.owner), made)) {
      // Priced from what the player's own building cost (a thing of free ground pays the least), as the town is now.
      const cost = madeCost(entry, shape, dressing, s.baseSeq ?? 0);
      let plot = false;
      let at = entryAt(entry, shape, dressing) ?? ctx.found[0]?.at ?? 0;
      // Built inside the town's pencil within its time: the prize is half as much again (Round A, proposal 8).
      const pen = ctx.pencilled;
      if (pen && pen.entry === entry.id) {
        const near = nearestHolding(entry.id, shape, pen.at) ?? at;
        const d = Math.hypot(keyX(near) - keyX(pen.at), keyZ(near) - keyZ(pen.at));
        if (s.played - pen.since <= PENCIL.within && d <= PENCIL.reach) {
          plot = true;
          at = near;
        }
        ctx.pencilled = null;
      }
      // Blocks before gold (Home 02), and Blocks only until the first sale (Home 06a5).
      const prize = prizeNow(cost, prizeTown(), plot);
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
    return (BOAT_EVERY * (1 + Math.max(0, s.people - FIRST_SETTLERS) / BOAT_GROWTH)) / happinessFactor(ctx.happiness);
  }
  function boatDue(): number | null {
    if (s.sail) return Math.max(0, s.sail.landsAt - s.played);
    if (awake() >= ctx.homes || (s.people >= FIRST_SETTLERS && ctx.happiness < HAPPY_TO_ARRIVE)) return null;
    const since = s.emptySince ?? s.played;
    const at = Math.max(since + FIRST_BOAT, s.lastBoat === null ? -Infinity : s.lastBoat + boatEvery());
    return Math.max(0, at - s.played);
  }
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
    for (const h of ctx.homeList) {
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
    for (const c of ctx.trees) {
      if (stumps.has(c)) continue;
      const d = (keyX(c) - keyX(w.home)) ** 2 + (keyZ(c) - keyZ(w.home)) ** 2;
      if (d < bd) {
        bd = d;
        tree = c;
      }
    }
    if (tree === null) return false;
    s.stumps.push({ at: tree, back: s.played + JOB.regrow });
    ctx.addBlocks(TAUGHT.woodcutterBlocks, tree, 'woodcutter');
    return true;
  }
  /** The market plaza (9 squares or more, two stalls or more), a chapel by a plaza, a bandstand or theatre, a wheat field. */
  function bigPlaces(): { market?: { plaza: number; at: CellKey }; chapel?: CellKey; show?: CellKey; field?: CellKey } {
    const out: { market?: { plaza: number; at: CellKey }; chapel?: CellKey; show?: CellKey; field?: CellKey } = {};
    for (const p of ctx.found) {
      if (p.kind === 'stall' && p.plaza !== undefined && (p.plazaStalls ?? 0) >= BIG.marketStalls && (ctx.plazaSize.get(p.plaza) ?? 0) >= BIG.marketPlaza) out.market ??= { plaza: p.plaza, at: p.at };
      if ((p.kind === 'bandstand' || p.kind === 'theatre') && ctx.byKey.get(p.key)?.staffed) out.show ??= p.at;
      if (p.kind === 'wheat-field') out.field ??= p.at;
    }
    if (ctx.chapelAt !== null && ctx.plazaSize.size > 0) out.chapel = ctx.chapelAt;
    return out;
  }
  function bigTick(): boolean {
    const day = Math.floor(s.played / TOWN_DAY);
    const off = s.played - day * TOWN_DAY;
    const places = bigPlaces();
    const now: typeof ctx.bigNow = [];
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
    for (const b of ctx.bigNow)
      if (b.kind === 'wedding' && !now.some((x) => x.kind === 'wedding')) {
        s.big.weddingDay = day;
        const n = Math.max(0, Math.min(BIG.weddingPeople, ctx.homes - awake()));
        if (n > 0) {
          s.people += n;
          emit('settlers', { n });
        }
        changed = true;
      }
    const market = now.some((b) => b.kind === 'market') ? places.market?.plaza : undefined;
    const was = ctx.bigOn.market;
    ctx.bigOn = market === undefined ? {} : { market };
    const moved = changed || was !== ctx.bigOn.market || now.length !== ctx.bigNow.length;
    ctx.bigNow = now;
    if (moved) restaff();
    return moved;
  }
  /** A staffed sawpit or quarry cuts a block every BLOCK_WORKS.every seconds of play. */
  function cutTick(dt: number): boolean {
    let changed = false;
    for (const p of ctx.list) {
      if ((p.kind !== 'sawpit' && p.kind !== 'quarry') || !p.staffed) continue;
      let t = (s.cut[p.key] ?? 0) + dt;
      while (t >= BLOCK_WORKS.every) {
        t -= BLOCK_WORKS.every;
        ctx.addBlocks(1, p.at, p.kind);
        changed = true;
      }
      s.cut[p.key] = t;
    }
    return changed;
  }
  /** The first Stall, while the town knows no gold, is bought with Blocks (Home 02). */
  function firstStall(): boolean {
    return !goldKnown() && (s.owned.stall ?? 0) === 0 && (s.bought.specials.stall ?? 0) === 0;
  }
  const lending = lendingOf(ctx, {
    goldKnown,
    filled: () => reach.filled(),
    sparPays,
    feedSparAt: (i) => feedSpar(i),
    sparTaken,
    ripePays: (k) => {
      const p = ctx.byKey.get(k);
      return p ? ripeGold(p) : 0;
    },
    ate: (kind) => {
      if (kind === 'orchard') ideas.mark('orchard');
    },
  });
  homeOf.set(ctx, { ideas, lending, firstStall, goods, reach, prizeTown, shownRate });
  Object.assign(ctx, { awake, restaff, golden, waited, sizeOf, ripeGold, gathererFor, barnFor, gather, carried, ripen, glow, sky, feedSpar: () => feedSpar(), discover, nearestHolding, boatEvery, boatDue, handBonus, learn, woodcutter, bigPlaces, bigTick, cutTick });
}

/** The Empire's own `knows`, to the town's facts for what a Discovery pays (discoveryPays). */
const prizeTownOf = new WeakMap<object, () => PrizeTown>();

/**
 * (Home 06a5) What a Discovery of a building that cost `cost` blocks would pay now, as the rules will pay it
 * (`plot`: made inside its pencilled plot in time): the card's and the almanac's one question. Null for an
 * Empire these rules did not make.
 */
export function discoveryPays(e: Pick<Empire, 'knows'>, cost: number, plot = false): { blocks: number; gold: number } | null {
  const town = prizeTownOf.get(e.knows);
  return town ? prizeNow(cost, town(), plot) : null;
}

export function homeApi(ctx: Ctx): Partial<Empire> {
  const s = ctx.s;
  const emit = ctx.emit;
  const home = homeOf.get(ctx)!;
  const ledger = ledgerApi(ctx);
  const knows = (idea: Idea): boolean => home.ideas.knows(idea);
  prizeTownOf.set(knows, home.prizeTown);
  return {
    // Lend a hand (Home 02).
    hands: () => home.lending.hands(),
    lend: (k) => home.lending.lend(k),
    lent: (k) => home.lending.lent(k),
    unlend: (k) => home.lending.unlend(k),
    sparsAt: () => home.lending.sparsAt(),
    saplings: () => s.stumps.map((t) => ({ at: t.at, back: Math.max(0, t.back - s.played) })),
    // Ideas (Home 02).
    knows,
    teach: (idea: Idea) => home.ideas.teach(idea),
    // Blocks before gold (Home 02).
    get firstDusk() {
      return FIRST_DUSK;
    },
    priceInBlocks: (p) => (p === 'stall' && home.firstStall() ? BEFORE_GOLD.stallBlocks : null),
    buyBlocks(n) {
      if (!home.ideas.knows('gold')) return false;
      return ledger.buyBlocks!(n);
    },
    buySpecial(p) {
      if (p !== 'stall' || !home.firstStall()) return ledger.buySpecial!(p);
      if (SPECIAL[p].chapter > s.chapter || ctx.blocksLeft() < BEFORE_GOLD.stallBlocks) return false;
      s.lost.blocks += BEFORE_GOLD.stallBlocks; // spent, outside the world
      s.owned[p] = (s.owned[p] ?? 0) + 1;
      s.bought.specials[p] = (s.bought.specials[p] ?? 0) + 1;
      emit('changed', null);
      return true;
    },
    get rate() {
      return ctx.rate;
    },
    get shownRate() {
      return home.shownRate();
    },
    get people() {
      return ctx.awake();
    },
    get homes() {
      return ctx.homes;
    },
    get happiness() {
      return ctx.happiness;
    },
    get wants() {
      return ctx.wants;
    },
    // Home 03: the old callers' want, read from the same source as the wishes (a good lacking, else the green).
    get lowestWant(): Want | null {
      if (home.goods.wishes.length > 0) return 'food';
      return home.goods.homes.some((h) => !h.green) ? 'green' : null;
    },
    wishes: () => home.goods.wishes,
    // The rules' own answers the interface has guessed at (Home 06d).
    flagOffer: () => home.goods.flagOffer(),
    wishAnswer(q) {
      // (Home 06e) No home wishes for an ingredient (grain, flour).
      if (INGREDIENTS.has(q.good)) return null;
      let w: Pick<Wish, 'at' | 'good' | 'why' | 'build' | 'entry'> | undefined = home.goods.wishes.find((x) => x.home === q.home && x.good === q.good);
      if (!w) {
        // A wish not among the three shown: the home must still lack the good.
        const h = home.goods.homes.find((x) => x.id === q.home);
        if (!h || h.goods.has(q.good) || h.goods.size >= EATEN.goods) return null;
        const made = ctx.found.some((p) => p.kind === MAKER[q.good]);
        w = { at: h.door, good: q.good, why: made ? 'far' : 'unmade', build: made ? null : MAKER[q.good], entry: null };
      }
      const staffed = new Set(ctx.list.filter((p) => p.staffed).map((p) => p.key));
      return answerTo({ wish: w, found: ctx.found, staffed, offered: (k) => home.goods.offered(k) !== false, walked: walkSteps(ctx.walks, q.home) });
    },
    wouldAnswer(q, piece, at) {
      if (INGREDIENTS.has(q.good)) return null;
      const h = home.goods.homes.find((x) => x.id === q.home);
      if (!h) return null;
      const staffed = new Set(ctx.list.filter((p) => p.staffed).map((p) => p.key));
      return wouldAnswer({ home: q.home, door: h.door, good: q.good, piece, at, walks: ctx.walks, found: ctx.found, staffed });
    },
    // Home 03b's boat, kept on the API: nobody is carried and no home is unreached (Home 12c).
    embark: (n) => home.reach.embark(n),
    land: (n, at) => home.reach.land(n, at),
    carrying: () => home.reach.carrying(),
    unreached: () => home.reach.unreached(),
    stock(good) {
      let n = 0;
      for (const [k, r] of Object.entries(stockOf(ctx))) if (ctx.byKey.has(k)) n += Math.max(0, Math.floor(r[good] ?? 0) - STOCK.keep);
      return n;
    },
    // Offered in turn (Home 03): a special piece is on the tray once offered (or held); buying is as before.
    specials: () => ledger.specials!().filter((x) => x.held > 0 || home.goods.offered(x.piece) !== false),
    get boatDue() {
      return ctx.boatDue();
    },
    get night() {
      return s.night.first === 'before' ? 0 : s.night.first === 'night' ? s.night.progress : 1;
    },
    sky: ctx.sky,
    producers: () => ctx.list,
    links: () => ctx.links,
    ripe() {
      const out: Ripe[] = [];
      for (const k of s.ripe) {
        const p = ctx.byKey.get(k);
        if (p) out.push({ key: k, at: p.at, kind: p.kind, golden: ctx.golden(k), size: ctx.sizeOf(k) });
      }
      return out;
    },
    suggestions() {
      const ok = (p: SpecialPiece) => SPECIAL[p].chapter <= s.chapter || ctx.held(p) > 0;
      return suggest(new Set(s.discovered), ctx.blocksLeft(), ok, 3, (id) => home.goods.offered(id), heightOf.get(ctx) ?? false).map((entry) => ({ entry }));
    },
    gather: ctx.gather,
    carried: ctx.carried,
    jobPaid(job, quality, at) {
      const q = Math.max(0, Math.min(1, Number.isFinite(quality) ? quality : 0));
      if (job !== 'fishing' && job !== 'felling') return { gold: 0, blocks: 0 };
      const day = Math.floor(s.played / TOWN_DAY);
      if (s.jobs.day !== day) s.jobs = { day, goes: {} };
      const goes = (s.jobs.goes[job] ?? 0) + 1;
      s.jobs.goes[job] = goes;
      const twice = ctx.handBonus(job === 'fishing' ? 'fisher' : 'woodcutter', goes);
      if (job === 'fishing') {
        let gold = Math.round(JOB.fishMin + (JOB.fishMax - JOB.fishMin) * q);
        if (goes === 1) gold = Math.max(gold, JOB.firstFish);
        gold *= twice;
        ctx.pay(gold, at, 'job');
        // A load of fish promised to the trader here goes aboard (her price, besides the catch's own).
        const owed = s.trader.fish;
        const h = s.trader.here;
        if (owed && h && h.town === owed.town) {
          const d = h.deals[owed.index];
          s.trader.fish = null;
          if (d && d.kind === 'buy-load' && !d.done) {
            d.done = true;
            ctx.pay(d.gold, at, 'deal');
            ctx.dealDone(owed.town, owed.index);
          }
        }
        ctx.learn('fisher', at);
        emit('changed', null);
        return { gold, blocks: 0 };
      }
      // A stump cannot be felled until it grows back.
      if (s.stumps.some((t) => t.at === at)) return { gold: 0, blocks: 0 };
      s.stumps.push({ at, back: s.played + JOB.regrow });
      const blocks = (q >= JOB.perfect ? JOB.fellPerfect : JOB.fellBlocks) * twice;
      ctx.addBlocks(blocks, at, 'felling');
      ctx.learn('woodcutter', at);
      return { gold: 0, blocks };
    },
    get fire() {
      const next = FIRE_LEVELS[s.fire.level];
      return { level: s.fire.level, reach: ctx.fireReach(), price: next ? next.price : null };
    },
    feedFire() {
      const next = FIRE_LEVELS[s.fire.level];
      if (!next || s.fire.x === null || s.fire.z === null || s.gold < next.price) return null;
      s.gold -= next.price;
      s.fire.level++;
      emit('changed', null);
      return ctx.fireLight()!;
    },
    pencil(p) {
      ctx.pencilled = p ? { entry: p.entry, at: p.at, since: s.played } : null;
    },
    setFire(x, z) {
      s.fire.x = x;
      s.fire.z = z;
    },
    get glow() {
      return ctx.glow();
    },
    get spars() {
      return s.night.first === 'done' ? 0 : s.night.spars;
    },
    feedSpar: ctx.feedSpar,
    feedBlock() {
      if (s.night.first !== 'night' || ctx.blocksLeft() < 1) return false;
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
      return ctx.bigNow.map((b) => ({ kind: b.kind, at: b.at, left: Math.max(0, b.from + b.lasts - off) }));
    },
    stumps: () => s.stumps.map((t) => ({ at: t.at, back: Math.max(0, t.back - s.played) })),
    homeTowns() {
      return ctx.homeTownsAt.map((t, i) => ({
        id: t.id,
        flag: t.flag,
        people: ctx.townPeople[i] ?? 0,
        homes: ctx.homeList.filter((h) => (ctx.houseTown.get(h.id) ?? 0) === i).reduce((a, h) => a + h.cap, 0),
        happiness: ctx.townHappy[i] ?? START_HAPPINESS,
      }));
    },
  };
}
