// A small in-memory EmpireStage for the interface's own tests and for `?empire-ui=fake` (to see the
// interface in a browser before the session and the ledger land). Owner: Interface.
//
// It keeps the design's rules where the interface can see them (stock derived from a census of the town,
// prices, ranks bringing buttons, powers' costs, purses at stalls, three open requests) and nothing else:
// no raids, no ships, no regions. It is NOT the ledger: numbers here are the design's starting values.

import { HOME, type Earner, type EmpireEvents, type EmpireGate, type EmpireStage, type EmpireState, type OpenRequest, type PowerId, type Rank, type Refusal, type StockId } from '@/empire/api';
import { makeChart } from '@/empire/chart';
import type { Edit, World } from '@/core/world';
import type { ShapePlan } from '@/resolve/plan';
import { PEOPLE } from '@/style/people';
import { RANK_TABLE } from '../ranks';
import { LAND_RANK, stockOfItem } from '../stock';

const STOCKS: readonly StockId[] = ['blocks', 'stairs', 'windmill', 'marble', 'pillar', 'path', 'plaza', 'garden', 'field', 'fence', 'wall', 'stall', 'tree', 'fountain', 'cannon', 'flag'];
const PRICES: Record<StockId, number> = { blocks: 5, stairs: 4, path: 1, plaza: 2, garden: 2, field: 2, fence: 1, wall: 2, tree: 2, stall: 25, fountain: 40, marble: 12, pillar: 10, windmill: 120, cannon: 200, flag: 600 };

/** Census of a world by stock (blocks by kind, floors, edges). */
export function censusOf(world: World): Record<StockId, number> {
  const n = Object.fromEntries(STOCKS.map((s) => [s, 0])) as Record<StockId, number>;
  for (const b of world.blocks.values()) {
    const s = stockOfItem(b.kind);
    if (s) n[s]++;
  }
  for (const f of world.floors.values()) {
    const s = stockOfItem(f);
    if (s) n[s]++;
  }
  for (const e of world.edges.values()) n[e]++;
  return n;
}

export interface FakeOptions {
  /** The town now (the census reads it). */
  world(): World;
  /** People now. */
  people(): number;
  /** Stalls now, by cell, for purses. */
  stalls?(): readonly number[];
  rank?: Rank;
  coins?: number;
  /** Every stock's owned count (instead of the gifts of the ranks reached). */
  stock?: number;
  now?: number;
}

export interface FakeEmpire extends EmpireStage {
  /** Moves time on: purses fill, lightning comes back. */
  tick(now: number, play: number): void;
  /** Reaches the next rank at once (its gift lands when the town says; here at once too). */
  rankUp(): void;
  /** Marks a request done (the town would). */
  finish(n: number): void;
}

export function createFakeEmpire(opts: FakeOptions): FakeEmpire {
  const chart = makeChart(7);
  const rank: Rank = opts.rank ?? 0;
  const owned = Object.fromEntries(STOCKS.map((s) => [s, 0])) as Record<StockId, number>;
  for (const row of RANK_TABLE) if (row.rank <= rank) for (const [s, n] of Object.entries(row.gift)) owned[s as StockId] += n!;
  if (opts.stock !== undefined) for (const s of STOCKS) owned[s] = opts.stock;
  const natural = censusOf(opts.world());
  let now = opts.now ?? 0;
  let play = 0;
  const state: EmpireState = {
    v: 1,
    id: 'fake',
    name: 'Fake',
    seed: 7,
    chartGen: 1,
    created: now,
    updated: now,
    play: 0,
    calendar: 0,
    coins: opts.coins ?? 40,
    owned,
    rank,
    giftDue: null,
    at: HOME,
    regions: {},
    ships: [],
    keels: [],
    inked: [HOME],
    requests: {
      open: [
        { n: 1, region: HOME, want: { type: 'lesson', id: 'homes' }, reward: { coins: 30, stock: { blocks: 4 } }, done: false },
        { n: 2, region: HOME, want: { type: 'lesson', id: 'stall' }, reward: { coins: 20 }, done: false },
        { n: 3, region: HOME, want: { type: 'build', entry: 'chapel' }, reward: { coins: 60, stock: { path: 10 } }, done: false },
      ],
      made: 3,
      nextAt: Infinity,
    },
    raids: { nextAt: Infinity, count: 0, held: 0 },
    built: [],
    fish: {},
    lightning: { charges: 3, nextAt: Infinity },
    colour: 0,
  };
  const listeners = new Map<keyof EmpireEvents, Set<(p: unknown) => void>>();
  const emit = <E extends keyof EmpireEvents>(e: E, payload: EmpireEvents[E]): void => {
    for (const fn of listeners.get(e) ?? []) fn(payload);
  };
  /** Purses at stalls: key → { amount, t }. */
  const purses = new Map<string, { at: number; amount: number }>();
  const RATE = 20;

  const left = (stock: StockId, placed = censusOf(opts.world())[stock]): number => owned[stock] - Math.max(0, placed - natural[stock]);
  const known = (stock: StockId): boolean => RANK_TABLE.some((r) => r.rank <= state.rank && (r.gift[stock] ?? 0) > 0) || owned[stock] > 0;

  const gate: EmpireGate = {
    allows(edits) {
      const world = opts.world();
      const placed = censusOf(world);
      const out: Edit[] = [];
      let first: Refusal | null = null;
      for (const e of edits) {
        const delta: Partial<Record<StockId, number>> = {};
        const add = (s: StockId | null, n: number): void => {
          if (s) delta[s] = (delta[s] ?? 0) + n;
        };
        if (e.type === 'placeBlock') {
          add(stockOfItem(e.kind), 1);
        } else if (e.type === 'eraseBlock') {
          const b = world.blocks.get(e.cell);
          if ((b?.kind as string | undefined) === 'flag') {
            first ??= { why: 'keep' };
            break;
          }
          add(b ? stockOfItem(b.kind) : null, -1);
        } else if (e.type === 'placeFloor') {
          add(e.floor as StockId, 1);
          const old = world.floors.get(e.cell);
          if (old) add(old as StockId, -1);
        } else if (e.type === 'eraseFloor') {
          const old = world.floors.get(e.cell);
          if (old) add(old as StockId, -1);
        } else if (e.type === 'placeEdge') {
          add(e.kind, 1);
          const old = world.edges.get(e.edge);
          if (old) add(old, -1);
        } else if (e.type === 'eraseEdge') {
          const old = world.edges.get(e.edge);
          if (old) add(old, -1);
        } else if (e.type === 'setKind') {
          const b = world.blocks.get(e.cell);
          if (b && stockOfItem(b.kind) !== stockOfItem(e.kind)) {
            first ??= { why: 'stock', stock: stockOfItem(e.kind) ?? 'blocks' };
            break;
          }
        } else if (e.type === 'land' && state.rank < LAND_RANK) {
          first ??= { why: 'rank' };
          break;
        }
        const short = (Object.entries(delta) as [StockId, number][]).find(([s, n]) => n > 0 && (!known(s) || left(s, placed[s] + n) < 0));
        if (short) {
          first ??= known(short[0]) ? { why: 'stock', stock: short[0] } : { why: 'rank' };
          break;
        }
        for (const [s, n] of Object.entries(delta) as [StockId, number][]) placed[s] += n;
        out.push(e);
      }
      if (out.length === 0) return { ok: false, refusal: first ?? { why: 'stock', stock: 'blocks' } };
      return { ok: true, edits: out };
    },
    left: (s) => Math.max(0, left(s)),
    known,
    price: (s, n) => PRICES[s] * n,
    buy(s, n) {
      const cost = PRICES[s] * n;
      if (state.coins < cost) return false;
      state.coins -= cost;
      owned[s] += n;
      emit('coins', { delta: -cost, total: state.coins, at: null, why: 'bought' });
      emit('stock', null);
      return true;
    },
    power(id) {
      if (id === 'hand' || id === 'mallet') return { known: true, cost: 0 };
      if (id === 'mend') return { known: true, cost: 2 };
      if (id === 'torch') return { known: state.rank >= 2, cost: 0, charges: state.lightning.charges };
      if (id === 'bomb') return { known: state.rank >= 3, cost: 60 };
      return { known: state.rank >= 5, cost: 2000 };
    },
    spend(id: PowerId, squares = 1) {
      const p = gate.power(id);
      if (!p.known) return false;
      if (id === 'torch') {
        if (state.lightning.charges <= 0) return false;
        state.lightning.charges--;
        emit('stock', null);
        return true;
      }
      const cost = id === 'mend' ? p.cost * squares : p.cost;
      if (cost === 0) return true;
      if (state.coins < cost) return false;
      state.coins -= cost;
      emit('coins', { delta: -cost, total: state.coins, at: null, why: 'power' });
      return true;
    },
  };

  const stallPurses = (): void => {
    const cells = opts.stalls?.() ?? [];
    for (const at of cells) if (!purses.has(`stall@${at}`)) purses.set(`stall@${at}`, { at, amount: RATE / 4 });
  };

  const fake: FakeEmpire = {
    state,
    chart,
    gate,
    get region() {
      return chart.regions[HOME]!;
    },
    settled: true,
    get now() {
      return now;
    },
    get play() {
      return play;
    },
    get people() {
      return opts.people();
    },
    on(event, fn) {
      let set = listeners.get(event);
      if (!set) listeners.set(event, (set = new Set()));
      set.add(fn as (p: unknown) => void);
      return () => set.delete(fn as (p: unknown) => void);
    },
    earners(): Earner[] {
      stallPurses();
      return [...purses.entries()].map(([key, p]) => ({ key, kind: 'stall', anchor: p.at, at: p.at, rate: RATE, staffed: true, damaged: false }));
    },
    purse: (key) => Math.floor(purses.get(key)?.amount ?? 0),
    purses() {
      stallPurses();
      return [...purses.entries()].filter(([, p]) => p.amount >= 1).map(([key, p]) => ({ key, at: p.at, amount: Math.floor(p.amount), full: p.amount >= RATE * 2 }));
    },
    collect(keys) {
      let sum = 0;
      for (const k of keys) {
        const p = purses.get(k);
        if (!p) continue;
        const n = Math.floor(p.amount);
        sum += n;
        p.amount -= n;
      }
      if (sum > 0) {
        state.coins += sum;
        emit('coins', { delta: sum, total: state.coins, at: null, why: 'purse' });
        emit('earners', null);
      }
      return sum;
    },
    pay(coins, why, at = null) {
      state.coins += coins;
      emit('coins', { delta: coins, total: state.coins, at, why });
    },
    sale: (key) => emit('sale', key),
    requests: () => state.requests.open,
    jobDone() {},
    requestSeen(n) {
      const r = state.requests.open.find((q) => q.n === n);
      if (!r || !r.done) return;
      state.requests.open = state.requests.open.filter((q) => q !== r);
      fake.pay(r.reward.coins ?? 0, 'request', null);
      for (const [s, k] of Object.entries(r.reward.stock ?? {}) as [StockId, number][]) owned[s] += k;
      emit('stock', null);
      emit('requests', null);
    },
    giftLanded(r) {
      for (const [s, n] of Object.entries(RANK_TABLE[r]!.gift)) owned[s as StockId] += n!;
      state.giftDue = null;
      emit('stock', null);
    },
    raid: {
      due: () => false,
      begun: () => ({ hull: 4, warning: 15, limit: 0 }),
      take: () => 0,
      recovered() {},
      lost() {},
      ended() {},
      on: false,
    },
    keel: () => null,
    layKeel(_yard, kind) {
      const cost = kind === 'cog' ? 400 : 1200;
      if (state.coins < cost) return false;
      state.coins -= cost;
      emit('coins', { delta: -cost, total: state.coins, at: null, why: 'bought' });
      return true;
    },
    launched: () => ({ id: 1, kind: 'cog', role: 'flagship', from: HOME, at: { sx: 0, sz: 0 }, heading: 0 }),
    mayLeave: () => true,
    tick(next, p) {
      const dt = Math.max(0, next - now);
      now = next;
      play = p;
      for (const purse of purses.values()) purse.amount = Math.min(RATE * 2, purse.amount + (RATE * dt) / 3_600_000);
    },
    rankUp() {
      if (state.rank >= 5) return;
      state.rank = (state.rank + 1) as Rank;
      state.giftDue = state.rank;
      emit('rank', state.rank);
      fake.giftLanded(state.rank);
    },
    finish(n) {
      const r = state.requests.open.find((q: OpenRequest) => q.n === n);
      if (!r) return;
      r.done = true;
      emit('requests', null);
    },
  };
  return fake;
}


/**
 * The fake behind `?empire-ui=fake` (with `&rank=2&coins=500&stock=9` as the session's addresses have them):
 * the town on screen is its region; people and stalls are read from it.
 */
export function fakeForGame(game: { readonly world: World; readonly shape: ShapePlan }, address: URLSearchParams): FakeEmpire {
  const n = (k: string): number | undefined => (address.has(k) && Number.isFinite(Number(address.get(k))) ? Number(address.get(k)) : undefined);
  const rank = n('rank');
  const coins = n('coins');
  const stock = n('stock');
  return createFakeEmpire({
    world: () => game.world,
    people() {
      let total = 0;
      for (const st of game.shape.structures.values()) if (st.kind === 'house' && st.cells.length > 0) total += Math.ceil(st.cells.length / Math.max(1, PEOPLE.cellsPerResident));
      return total;
    },
    stalls: () => [...game.world.blocks].filter(([, b]) => b.kind === 'stall').map(([cell]) => cell),
    ...(rank !== undefined ? { rank: Math.max(0, Math.min(5, Math.round(rank))) as Rank } : {}),
    ...(coins !== undefined ? { coins } : {}),
    ...(stock !== undefined ? { stock } : {}),
    now: Date.now(),
  });
}
