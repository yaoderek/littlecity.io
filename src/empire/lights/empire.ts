// The empire's rules (design 7): createEmpire() returns the `Empire` of src/empire/lights-api.ts that the
// town, the interface and the shell use. Owner: Rules.
//
// Pure: it never reads the clock, the DOM or storage. Time comes in through tick(now, play), the town
// through see(); what it holds is plain data, given out by snapshot() and taken back by createEmpire().

import { key, keyX, keyZ, type CellKey, type EdgeKey } from '@/core/grid';
import { rand } from '@/core/rand';
import { COLLECTION } from '@/guide/collection';
import type { Edit } from '@/core/world';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { type LightMask } from '../light';
import { WANTS, type Empire, type EmpireEvents, type Find, type Gathering, type BigDayKind, type NationId, type Power, type SparGrant, type Trade, type TownState, type Producer, type ProducerKind, type Ripe, type SpecialPiece, type Want } from '../lights-api';
import { MADE_FROM } from './chains';
import { entryAt, madeCost, newlyMade, playerContents, prizeFor, suggest } from './discover';
import { type Found } from './gold';
import { raidSize, stolenFrom } from './raids';
import { assaultSize, fortNow } from './war';
import { staff } from './staff';
import type { Ctx } from './shared/context';
import { NATION_IDS, readState, type LightsState } from './shared/state';

export { newState, readState, type LightsState } from './shared/state';
export { coinOf } from './shared/ledger';
import { clockApi, installClock } from './shared/clock';
import { installLedger, ledgerApi } from './shared/ledger';
import { beaconLight, installLight, lightApi } from './shared/light';
import { installLook } from './shared/look';
import { installProgress, progressApi } from './shared/progress';
import { drawDeals, giftStanding, stanceOf } from './towns';
import { happinessOf, lowestOf, wantsOf } from './happiness';
import { BARN_REACH, ASSAULT, BRIDGE, FORT_REBUILD, FORTS, JOIN, SHIP_WAR, SQUAD, BLOCK_WORKS, SHIP_KINDS, SHIP_ROUTE, SHIPS, CARRY, PENCIL, BIG, TAUGHT, WORK_REACH, FIRE_LEVELS, SWELL, MEND, POWER, RAID, RATE, STANDING, TRADE, BEACON, BOAT_REPAIR, SALVAGE, BLOCK_PRICE, BOAT_EVERY, CHAIN_UNIT, GATHER_TIMEOUT, GOOD_VALUE, RIPE_BY_JOB, RIPE_GOLDEN, RIPE_MIN, RIPE_SECONDS, RIPEN, FIRST_BOAT, BOAT_GROWTH, FIRE_NIGHT, FIRST_SETTLERS, FOODS, HAPPY_TO_ARRIVE, JOB, SPECIAL, START_HAPPINESS, TOWN_DAY } from './tuning';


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

type Listener = (p: unknown) => void;

export function createEmpire(seed: number, saved: unknown | null, now: number): Empire {
  const s = readState(saved, seed, now);
  const listeners = new Map<keyof EmpireEvents, Set<Listener>>();
  const emit = <E extends keyof EmpireEvents>(e: E, p: EmpireEvents[E]): void => {
    const set = listeners.get(e);
    if (set) for (const fn of [...set]) fn(p);
  };

  // What the last see() found, and the rules every area installs (shared/context.ts).
  const ctx = {
    s,
    emit,
    world: null,
    spent: null,
    found: [],
    homes: 0,
    homesAll: 0,
    homeList: [],
    isWater: null,
    bridgeSquares: new Set<number>(),
    barracksList: [],
    owner: null,
    ownerWorld: null,
    ownerMask: null,
    ownerKey: '',
    yardList: [],
    homeTownsAt: [],
    houseTown: new Map<number, number>(),
    producerTown: new Map<string, number>(),
    countsIn: [],
    townHappy: [],
    townPeople: [],
    waiting: new Map<string, number>(),
    bigNow: [],
    bigOn: {},
    plazaSize: new Map<number, number>(),
    chapelAt: null,
    trees: [],
    walks: { nav: null, at: new Map(), door: new Map() },
    lastMask: null,
    findsById: new Map<string, Find>(),
    townList: [],
    pencilled: null,
    firstHome: null,
    flags: 0,
    natural: new Set<EdgeKey>(s.naturalEdges),
    list: [],
    byKey: new Map<string, Producer>(),
    allLinks: [],
    linksOf: null,
    links: [],
    rate: 0,
    happiness: START_HAPPINESS,
    wants: { food: null, green: null, fun: null, pride: null, safety: null },
    counts: { green: 0, fun: 0, pride: 0, guards: 0, ruins: 0 },
    lastPlay: null,
    lastNow: null,
    awaySeconds: saved && s.now < now ? (now - s.now) / 1000 : 0,
    halls: 0,
    warehouses: 0,
    seen: false,
  } as unknown as Ctx;
  installLedger(ctx);
  installProgress(ctx);
  installLight(ctx);
  installLook(ctx);
  installClock(ctx);

  /** People counted: those whose homes stand on clear land (a lost light's people sleep with its land). */
  function awake(): number {
    return Math.min(s.people, ctx.homes);
  }
  function restaff(): void {
    // Hands wanted: each worker takes the shut producer nearest their door by walk (Round A, proposal 3).
    // The taught trades (woodcutter, fisher, gatherer) are hands added: they never take a worker from a building.
    // Stage 4: each of the player's own towns staffs only its own producers, with its own people (homes fill in
    // the order they were built, so the boats land at the town with empty homes).
    const n = Math.max(1, ctx.homeTownsAt.length);
    const peopleIn = new Array<number>(n).fill(0);
    let left = awake();
    for (const h of ctx.homeList) {
      const k = Math.min(left, h.cap);
      peopleIn[ctx.houseTown.get(h.id) ?? 0]! += k;
      left -= k;
    }
    const doorOf = new Map<string, CellKey>();
    for (let t = 0; t < n; t++) {
      const fs = ctx.found.filter((p) => (ctx.producerTown.get(p.key) ?? 0) === t);
      const hs = ctx.homeList.filter((h) => (ctx.houseTown.get(h.id) ?? 0) === t);
      for (const [k, d] of staff(fs, hs, ctx.walks, peopleIn[t]!)) doorOf.set(k, d);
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
    // The wants of each town, now that what reaches where is known; then each town's happiness multiplies its
    // producers. The empire's happiness is the average over its people (design 7.3).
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
      happyIn[t] = Math.min(100, happinessOf(w, START_HAPPINESS) + (s.big.weddingDay === today ? BIG.weddingHappiness : 0));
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
    const shore = landingAt();
    for (const t of ctx.townList) {
      if (stanceOf(townOf(t.id).standing) !== 'friendly' || shore === null) continue;
      const r = RATE.route * f;
      ctx.rate += r;
      ctx.list.push({ key: `route@${t.id}`, kind: 'route', at: shore, rate: r, staffed: true, worker: null });
    }
    // A ship of the player's on a route to a friendly town (Stage 4): about two good stalls, growing with standing.
    for (const sh of s.ships) {
      if (sh.state !== 'route' || sh.route === null || shore === null) continue;
      const r = SHIP_ROUTE.rate * (townOf(sh.route).standing / STANDING.friendly) * f;
      ctx.rate += r;
      ctx.list.push({ key: `ship@${sh.id}`, kind: 'route', at: shore, rate: r, staffed: true, worker: null });
    }
    // The rock fisher is a worker of the town, earning through the stall she feeds.
    if (s.taught.fisher) ctx.list.push({ key: FISHER_KEY, kind: 'fisher', at: s.taught.fisher.home, rate: 0, staffed: true, worker: s.taught.fisher.home });
    ctx.byKey = new Map(ctx.list.map((p) => [p.key, p]));
  }

  // ── ripe bonuses ──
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
    if (by === 'auto') {
      const barn = barnFor(p);
      ctx.pay(gold, barn ? barn.at : p.at, 'gather');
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
    ctx.pay(c.gold, c.at, c.deal ? 'deal' : 'gather');
    if (c.deal) dealDone(c.deal.town, c.deal.index);
    emit('changed', null);
  }
  function ripen(dt: number): boolean {
    let changed = false;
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
      if (c.deal) dealDone(c.deal.town, c.deal.index);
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
  function feedSpar(): SparGrant | null {
    const n = s.night;
    if (n.first !== 'night' || n.spars <= 0) return null;
    n.spars--;
    n.brightAt = n.progress;
    const grant = SPAR_GRANTS[Math.min(n.grants, SPAR_GRANTS.length - 1)]!;
    n.grants++;
    const at = ctx.firstHome ?? ctx.found[0]?.at ?? 0;
    if (grant === 'barrel') ctx.pay(FIRE_NIGHT.barrelGold, at, 'spar');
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


  function discover(shape: ShapePlan, dressing: DressingPlan | null, mask: LightMask | null): void {
    const made = new Set(s.discovered);
    for (const entry of newlyMade(playerContents(shape, dressing, mask, s.baseSeq ?? 0, ctx.owner), made)) {
      // Priced from what the player's own building cost (a thing of free ground pays the least).
      let prize = prizeFor(madeCost(entry, shape, dressing, s.baseSeq ?? 0));
      let at = entryAt(entry, shape, dressing) ?? ctx.found[0]?.at ?? 0;
      // Built inside the town's pencil within its time: the prize is half as much again (Round A, proposal 8).
      const pen = ctx.pencilled;
      if (pen && pen.entry === entry.id) {
        const near = nearestHolding(entry.id, shape, pen.at) ?? at;
        const d = Math.hypot(keyX(near) - keyX(pen.at), keyZ(near) - keyZ(pen.at));
        if (s.played - pen.since <= PENCIL.within && d <= PENCIL.reach) {
          prize = { blocks: Math.ceil(prize.blocks * PENCIL.bonus), gold: Math.ceil(prize.gold * PENCIL.bonus) };
          at = near;
        }
        ctx.pencilled = null;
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

  function beaconPrice(): number {
    return Math.round(BEACON.price * BEACON.growth ** s.relit.length);
  }
  function afterFind(): void {
    ctx.checkChapter();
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
    const pier = ctx.found.find((p) => p.kind === 'pier');
    return pier?.at ?? ctx.found[0]?.at ?? ctx.firstHome;
  }
  function traderTick(): boolean {
    const t = ctx.townList[0];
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
    const deals = drawDeals(t.seed, tr.calls, t.wants, ctx.list, (n) => BLOCK_PRICE.first * n);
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
    ctx.checkChapter();
    emit('changed', null);
  }
  /** Where the raiders come from: beyond the edge of the player's light, on a bearing from the seed. */
  function raidFrom(id: number): { x: number; z: number } {
    const m = ctx.lastMask;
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
    const warned = ctx.townList.some((t) => stanceOf(townOf(t.id).standing) === 'friendly');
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
    ctx.checkChapter();
    emit('changed', null);
    return { stolen, burnt, seenOff };
  }
  function mendPrice(squares: number) {
    const blocks = Math.ceil(Math.max(0, squares) / MEND.squaresPerBlock);
    return { blocks, gold: Math.round(MEND.goldShare * ctx.blockPrice(blocks)) };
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

  // ── Big days (Round A, proposal 4), on the play clock: each town day is one loop of the sky ──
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
    if (!ctx.isWater) return 0;
    const after = new Set(ctx.bridgeSquares);
    for (const e of edits) {
      const c = e.type === 'placeFloor' && (e.floor === 'path' || e.floor === 'plaza') ? e.cell : e.type === 'placeBlock' && e.kind === 'arch' ? e.cell : null;
      if (c !== null && ctx.isWater(keyX(c), keyZ(c))) after.add(colOf(c));
    }
    return bridgeGold(after) - bridgeGold(ctx.bridgeSquares);
  }
  /** A town may be asked to join: standing 80, friendly (its route running) for ten minutes of play. */
  function canJoin(id: string): boolean {
    const t = townOf(id);
    return !t.joined && t.standing >= JOIN.standing && t.friendlySince !== undefined && s.played - t.friendlySince >= JOIN.routeFor;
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
    if (changed) ctx.checkChapter();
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
      const cannons = ctx.world ? [...ctx.world.blocks.values()].filter((b) => b.kind === 'cannon' && !b.ruin && b.seq >= (s.baseSeq ?? 0)).length : 0;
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
      emit('launched', { ship: sh.id, kind: sh.kind, yard: sh.yard, at: ctx.yardList.find((y) => y.key === sh.yard)?.at ?? 0 });
      changed = true;
    }
    if (changed) ctx.checkChapter();
    return changed;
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




  Object.assign(ctx, { awake, restaff, golden, waited, sizeOf, ripeGold, gathererFor, barnFor, gather, carried, ripen, glow, sky, feedSpar, discover, nearestHolding, boatEvery, boatDue, beaconPrice, afterFind, townOf, addStanding, landingAt, traderTick, dealDone, raidFrom, raidTick, closeRaid, mendPrice, powerPrice, handBonus, learn, woodcutter, bigPlaces, bigTick, colOf, bridgeGold, bridgeExtra, canJoin, nation, fortOf, warTick, closeAssault, endExpedition, loseShips, shipProgress, shipTick, cutTick });

  const own: Partial<Empire> = {
    get rate() {
      return ctx.rate;
    },
    get people() {
      return awake();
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
    get lowestWant() {
      return lowestOf(ctx.wants);
    },
    get boatDue() {
      return boatDue();
    },
    get night() {
      return s.night.first === 'before' ? 0 : s.night.first === 'night' ? s.night.progress : 1;
    },
    sky,
    producers: () => ctx.list,
    links: () => ctx.links,
    ripe() {
      const out: Ripe[] = [];
      for (const k of s.ripe) {
        const p = ctx.byKey.get(k);
        if (p) out.push({ key: k, at: p.at, kind: p.kind, golden: golden(k), size: sizeOf(k) });
      }
      return out;
    },
    suggestions() {
      const ok = (p: SpecialPiece) => SPECIAL[p].chapter <= s.chapter || ctx.held(p) > 0;
      return suggest(new Set(s.discovered), ctx.blocksLeft(), ok).map((entry) => ({ entry }));
    },
    on(e, fn) {
      let set = listeners.get(e);
      if (!set) listeners.set(e, (set = new Set()));
      set.add(fn as Listener);
      return () => void set.delete(fn as Listener);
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
      ctx.addBlocks(blocks, at, 'felling');
      learn('woodcutter', at);
      return { gold: 0, blocks };
    },
    get boat() {
      return { repaired: s.boatRepaired, cost: BOAT_REPAIR };
    },
    get beaconPrice() {
      return beaconPrice();
    },
    finds() {
      return { seen: s.seen, salvaged: s.salvaged, relit: s.relit.map((r) => r.id), mended: s.mended.map((r) => r.id) };
    },
    repairBoat() {
      if (s.boatRepaired || s.chapter < 3 || ctx.blocksLeft() < BOAT_REPAIR) return false;
      s.boatRepaired = true;
      s.lost.blocks += BOAT_REPAIR; // spent outside the world
      afterFind();
      return true;
    },
    setFinds(list) {
      ctx.findsById.clear();
      for (const f of list) ctx.findsById.set(f.id, f);
    },
    found(id) {
      const f = ctx.findsById.get(id);
      if (!f || s.seen.includes(id)) return false;
      s.seen.push(id);
      emit('found', { id, kind: f.kind, x: f.x, z: f.z });
      emit('changed', null);
      return true;
    },
    salvage(id) {
      const f = ctx.findsById.get(id);
      if (!f || !s.seen.includes(id) || s.salvaged.includes(id)) return null;
      const pay = SALVAGE[f.kind as keyof typeof SALVAGE];
      if (!pay) return null;
      s.salvaged.push(id);
      const at = key(f.x, 0, f.z);
      if (pay.gold > 0) ctx.payGold(pay.gold, at, 'salvage');
      if (pay.blocks > 0) ctx.addBlocks(pay.blocks, at, 'salvage');
      emit('changed', null);
      return { blocks: pay.blocks, gold: pay.gold };
    },
    relight(id) {
      const f = ctx.findsById.get(id);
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
      const f = ctx.findsById.get(id);
      if (!f || f.kind !== 'ruin' || s.mended.some((r) => r.id === id)) return false;
      if (ctx.lastMask && !ctx.lastMask.clear(f.x, f.z)) return false;
      s.mended.push({ id, x: f.x, z: f.z });
      emit('changed', null);
      return true;
    },
    // ── Round A (stubs: the rules behind them follow) ──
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
      return glow();
    },
    get spars() {
      return s.night.first === 'done' ? 0 : s.night.spars;
    },
    feedSpar,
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
    // ── Stage 5a ──
    setWater(fn) {
      ctx.isWater = fn;
    },
    bridgePrice: (edits) => bridgeExtra(edits),
    askToJoin(id) {
      const t = ctx.townList.find((x) => x.id === id);
      if (!t || !canJoin(id)) return false;
      townOf(id).joined = true;
      emit('joined', { town: id });
      ctx.owner = null; // its buildings are the player's at the next look
      emit('changed', null);
      return true;
    },
    barracks() {
      return ctx.barracksList.map((b) => {
        const on = s.squads.find((q) => q.barracks === b.key && q.state === 'training');
        const t = ctx.homeTownsAt.findIndex((h) => h.id === b.town);
        return {
          key: b.key,
          at: b.at,
          town: b.town,
          price: SQUAD.price,
          people: SQUAD.people,
          training: on ? { squad: on.id, progress: Math.min(1, (s.now - on.startedAt) / (SQUAD.minutes * 60_000)) } : null,
          can: !on && s.gold >= SQUAD.price && (ctx.townPeople[Math.max(0, t)] ?? 0) >= SQUAD.people,
        };
      });
    },
    train(key_) {
      const b = ctx.barracksList.find((x) => x.key === key_);
      if (!b || s.squads.some((q) => q.barracks === key_ && q.state === 'training') || s.gold < SQUAD.price) return false;
      const t = Math.max(0, ctx.homeTownsAt.findIndex((h) => h.id === b.town));
      if ((ctx.townPeople[t] ?? 0) < SQUAD.people || s.people < SQUAD.people) return false;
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
      const light = ctx.fortLight(fort);
      emit('beaten', { nation: id, light });
      ctx.owner = null;
      ctx.checkChapter();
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
      return ctx.yardList.map((y) => {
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
      const y = ctx.yardList.find((x) => x.key === yard);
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
      if (!ctx.townList.some((t) => t.id === town) || stanceOf(townOf(town).standing) !== 'friendly') return false;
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
      return ctx.homeTownsAt.map((t, i) => ({
        id: t.id,
        flag: t.flag,
        people: ctx.townPeople[i] ?? 0,
        homes: ctx.homeList.filter((h) => (ctx.houseTown.get(h.id) ?? 0) === i).reduce((a, h) => a + h.cap, 0),
        happiness: ctx.townHappy[i] ?? START_HAPPINESS,
      }));
    },
    // ── Stage 3 ──
    setTowns(list_) {
      ctx.townList = [...list_];
      for (const t of ctx.townList) townOf(t.id);
      restaff();
    },
    towns(): TownState[] {
      return ctx.townList.map((t, i) => {
        const st = townOf(t.id);
        const extra = { canJoin: canJoin(t.id), joined: !!st.joined };
        const tr = s.trader;
        const due = i === 0 && s.chapter >= 4 && !tr.here ? Math.max(0, (tr.nextAt ?? s.played + TRADE.firstCall) - s.played) : null;
        return { id: t.id, met: st.met, standing: st.standing, stance: stanceOf(st.standing), route: stanceOf(st.standing) === 'friendly', visitDue: due, ...extra };
      });
    },
    meet(id) {
      if (!ctx.townList.some((t) => t.id === id)) return false;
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
        ctx.addBlocks(d.blocks, null, 'bought');
        dealDone(town, index);
        return { ok: true, gathering: null, fish: false };
      }
      if (d.producer === null) {
        s.trader.fish = { town, index };
        emit('changed', null);
        return { ok: true, gathering: null, fish: true };
      }
      const p = ctx.byKey.get(d.producer);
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
      if (!ctx.townList.some((t) => t.id === id) || !(gold > 0)) return 0;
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
        if (ctx.blocksLeft() < pr.blocks) return false;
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
    see: ctx.see,
    snapshot: () => structuredClone(s),
  };
  return assemble([ledgerApi(ctx), progressApi(ctx), lightApi(ctx), clockApi(ctx), own]);
}

/** The empire: every area's part, getters kept as getters (never read while assembling). */
function assemble(parts: Partial<Empire>[]): Empire {
  const empire = {} as Empire;
  for (const part of parts) Object.defineProperties(empire, Object.getOwnPropertyDescriptors(part));
  return empire;
}
