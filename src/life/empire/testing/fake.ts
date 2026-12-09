// A stand-in EmpireStage for the town's tests and pictures, until the session's skeleton lands (and
// after: tests keep it, so they never need the ledger). It keeps just enough books to be believed:
// purses that hold what they are given, a treasury, requests, a raid that takes and gives back, keels.
// Everything it was asked is written down in `calls`, so a test can read what the town did.
//
//   const e = fakeEmpire({ earners: [...], purses: { 'stall@1234': 30 } });
//   attachEmpire(stage, e);
//   e.emit('rank', 1);

import type { CellKey } from '@/core/grid';
import type {
  Chart,
  ChartRegion,
  Earner,
  EmpireEvents,
  EmpireGate,
  EmpireStage,
  EmpireState,
  JobId,
  KeelState,
  LumpReason,
  OpenRequest,
  Rank,
  RaidTerms,
  SeaPos,
  ShipState,
  StockId,
} from '@/empire/api';
import { HOME } from '@/empire/api';

export interface FakeOptions {
  earners?: Earner[];
  /** Coins in each purse by earner key (default: none). */
  purses?: Record<string, number>;
  /** Purses whose earner is gone, lying on the ground: key → [cell, coins]. */
  orphans?: Record<string, [CellKey, number]>;
  coins?: number;
  rank?: Rank;
  giftDue?: Rank | null;
  settled?: boolean;
  people?: number;
  requests?: OpenRequest[];
  /** A raid is due now. */
  raidDue?: boolean;
  terms?: Partial<RaidTerms>;
  keels?: Record<string, { kind: 'cog' | 'galleon'; progress: number }>;
  /** Full at this many coins (default 100). */
  cap?: number;
}

export interface FakeEmpire extends EmpireStage {
  /** What the town asked, in order: ['collect', keys], ['take', key, coins], ['giftLanded', rank]… */
  calls: unknown[][];
  /** Tell the town something happened. */
  emit<E extends keyof EmpireEvents>(event: E, payload: EmpireEvents[E]): void;
  /** Moves the clock on (ms and play seconds). */
  advance(seconds: number): void;
  /** Change what it says. */
  setEarners(list: Earner[]): void;
  setPurse(key: string, coins: number): void;
  setRaidDue(on: boolean): void;
  setRequests(list: OpenRequest[]): void;
  setKeel(yard: string, k: { kind: 'cog' | 'galleon'; progress: number } | null): void;
  setRank(rank: Rank, giftDue: Rank | null): void;
  setSettled(on: boolean): void;
  readonly coins: number;
  /** The raid's books: coins in sacks now (taken, not yet recovered or lost). */
  readonly held: number;
}

const STOCKS: StockId[] = ['blocks', 'stairs', 'windmill', 'marble', 'pillar', 'path', 'plaza', 'garden', 'field', 'fence', 'wall', 'stall', 'tree', 'fountain', 'cannon', 'flag'];

export function fakeEmpire(opts: FakeOptions = {}): FakeEmpire {
  const calls: unknown[][] = [];
  const listeners = new Map<string, ((p: unknown) => void)[]>();
  let earners = [...(opts.earners ?? [])];
  const purses = new Map<string, number>(Object.entries(opts.purses ?? {}));
  const orphans = new Map<string, [CellKey, number]>(Object.entries(opts.orphans ?? {}));
  let coins = opts.coins ?? 0;
  let now = 1_800_000_000_000;
  let play = 0;
  let raidDue = opts.raidDue ?? false;
  let raidOn = false;
  let held = 0;
  let requests = [...(opts.requests ?? [])];
  const keels = new Map(Object.entries(opts.keels ?? {}));
  const cap = opts.cap ?? 100;
  let settled = opts.settled ?? true;
  const region: ChartRegion = { id: HOME, bounty: 'island', seed: 1, waters: 'home', ring: 0, name: 'Home' };
  const chart: Chart = { seed: 1, gen: 1, regions: [] };
  const state: EmpireState = {
    v: 1,
    id: 'fake',
    name: 'Fake',
    seed: 1,
    chartGen: 1,
    created: now,
    updated: now,
    play: 0,
    calendar: 0,
    coins,
    owned: Object.fromEntries(STOCKS.map((s) => [s, 0])) as Record<StockId, number>,
    rank: opts.rank ?? 2,
    giftDue: opts.giftDue ?? null,
    at: HOME,
    regions: {},
    ships: [],
    keels: [],
    inked: [HOME],
    requests: { open: requests, made: requests.length, nextAt: 0 },
    raids: { nextAt: 0, count: 0, held: 0 },
    built: [],
    fish: {},
    lightning: { charges: 3, nextAt: 0 },
    colour: 0,
    ...(settled ? { founded: 0 } : {}),
  };
  const emit = <E extends keyof EmpireEvents>(event: E, payload: EmpireEvents[E]): void => {
    for (const fn of listeners.get(event) ?? []) fn(payload);
  };
  const sync = (): void => {
    state.coins = coins;
    state.raids.held = held;
    state.requests.open = requests;
  };
  const gate: EmpireGate = {
    allows: (edits) => ({ ok: true, edits }),
    left: () => 99,
    known: () => true,
    price: () => 1,
    buy: () => true,
    power: () => ({ known: true, cost: 0 }),
    spend: () => true,
  };
  const keyAt = (key: string): CellKey | null => earners.find((e) => e.key === key)?.at ?? orphans.get(key)?.[0] ?? null;
  const fake: FakeEmpire = {
    calls,
    state,
    chart,
    gate,
    region,
    get settled() {
      return settled;
    },
    get now() {
      return now;
    },
    get play() {
      return play;
    },
    get people() {
      return opts.people ?? 30;
    },
    get coins() {
      return coins;
    },
    get held() {
      return held;
    },
    on(event, fn) {
      const list = listeners.get(event) ?? [];
      list.push(fn as (p: unknown) => void);
      listeners.set(event, list);
      return () => {
        const l = listeners.get(event) ?? [];
        listeners.set(event, l.filter((f) => f !== fn));
      };
    },
    emit,
    advance(seconds) {
      now += seconds * 1000;
      play += seconds;
      state.play = play;
    },
    earners: () => earners,
    purse: (key) => purses.get(key) ?? orphans.get(key)?.[1] ?? 0,
    purses() {
      const out: { key: string; at: CellKey; amount: number; full: boolean }[] = [];
      for (const e of earners) {
        const amount = purses.get(e.key) ?? 0;
        if (amount > 0) out.push({ key: e.key, at: e.at, amount, full: amount >= cap });
      }
      for (const [key, [at, amount]] of orphans) if (amount > 0) out.push({ key, at, amount, full: amount >= cap });
      return out;
    },
    collect(keys) {
      let sum = 0;
      for (const k of keys) {
        sum += purses.get(k) ?? orphans.get(k)?.[1] ?? 0;
        purses.delete(k);
        orphans.delete(k);
      }
      calls.push(['collect', [...keys], sum]);
      coins += sum;
      sync();
      if (sum > 0) emit('coins', { delta: sum, total: coins, at: keys.length ? keyAt(keys[0]!) : null, why: 'purse' });
      emit('earners', null);
      return sum;
    },
    pay(n: number, why: LumpReason, at?: CellKey | null) {
      calls.push(['pay', n, why]);
      coins += n;
      sync();
      emit('coins', { delta: n, total: coins, at: at ?? null, why });
    },
    sale(key) {
      calls.push(['sale', key]);
      emit('sale', key);
    },
    requests: () => requests,
    jobDone(job: JobId, count: number) {
      calls.push(['jobDone', job, count]);
    },
    requestSeen(n) {
      calls.push(['requestSeen', n]);
      requests = requests.filter((r) => r.n !== n);
      sync();
      emit('requests', null);
    },
    giftCrate(rank, stock) {
      calls.push(['giftCrate', rank, stock, play]);
    },
    giftLanded(rank) {
      calls.push(['giftLanded', rank]);
      if (state.giftDue === rank) state.giftDue = null;
      emit('stock', null);
    },
    raid: {
      due: () => raidDue && !raidOn,
      begun() {
        calls.push(['begun']);
        raidOn = true;
        raidDue = false;
        emit('history', null);
        return { hull: opts.terms?.hull ?? 4, warning: opts.terms?.warning ?? 15, limit: opts.terms?.limit ?? Math.round(coins * 0.3) };
      },
      take(key) {
        let n: number;
        if (key) {
          n = Math.min(40, purses.get(key) ?? orphans.get(key)?.[1] ?? 0);
          if (purses.has(key)) purses.set(key, (purses.get(key) ?? 0) - n);
          else if (orphans.has(key)) orphans.get(key)![1] -= n;
        } else {
          n = Math.min(coins, Math.max(10, Math.min(200, Math.round(coins * 0.05))));
          coins -= n;
        }
        held += n;
        calls.push(['take', key, n]);
        sync();
        if (n > 0) emit(key ? 'earners' : 'coins', (key ? null : { delta: -n, total: coins, at: null, why: 'raid' }) as never);
        return n;
      },
      recovered(n, at) {
        calls.push(['recovered', n]);
        held = Math.max(0, held - n);
        coins += n;
        sync();
        emit('coins', { delta: n, total: coins, at, why: 'sack' });
      },
      lost(n) {
        calls.push(['lost', n]);
        held = Math.max(0, held - n);
        sync();
      },
      ended(how) {
        calls.push(['ended', how]);
        if (how === 'cut') coins += held;
        held = 0;
        raidOn = false;
        sync();
      },
      get on() {
        return raidOn;
      },
    },
    keel: (yard) => keels.get(yard) ?? null,
    layKeel(yard, kind) {
      calls.push(['layKeel', yard, kind]);
      keels.set(yard, { kind, progress: 0 });
      return true;
    },
    launched(yard: string, at: SeaPos, heading: number): ShipState {
      calls.push(['launched', yard, at, heading]);
      const k = keels.get(yard);
      keels.delete(yard);
      const ship: ShipState = { id: state.ships.length + 1, kind: k?.kind ?? 'cog', role: 'flagship', from: HOME, at, heading };
      state.ships.push(ship);
      const keel: KeelState = { yard, region: HOME, kind: k?.kind ?? 'cog', laid: now };
      emit('keel', keel);
      return ship;
    },
    mayLeave: () => !raidOn,
    setEarners(list) {
      earners = [...list];
      emit('earners', null);
    },
    setPurse(key, n) {
      purses.set(key, n);
      emit('earners', null);
    },
    setRaidDue(on) {
      raidDue = on;
    },
    setRequests(list) {
      requests = [...list];
      sync();
      emit('requests', null);
    },
    setKeel(yard, k) {
      if (k) keels.set(yard, k);
      else keels.delete(yard);
      emit('keel', { yard, region: HOME, kind: k?.kind ?? 'cog', laid: now });
    },
    setRank(rank, giftDue) {
      state.rank = rank;
      state.giftDue = giftDue;
      if (giftDue !== null) emit('rank', rank);
    },
    setSettled(on) {
      settled = on;
      if (on) state.founded ??= play;
    },
  };
  return fake;
}
