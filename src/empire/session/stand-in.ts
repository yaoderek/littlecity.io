// A STAND-IN for the ledger's Empire (src/empire/empire.ts), used only until the branch
// empire/ledger has "Empire: the ledger's first cut". Owner: Session. It keeps the contract's shape
// and nothing else: every piece is allowed, nothing earns, no raid is ever due. Delete it at the merge.

import type { Chart, Earner, Empire, EmpireEvents, EmpireState, FocusFacts, Rank, RegionId, StockId } from '../api';
import { HOME } from '../api';

const STOCKS: readonly StockId[] = ['blocks', 'stairs', 'windmill', 'marble', 'pillar', 'path', 'plaza', 'garden', 'field', 'fence', 'wall', 'stall', 'tree', 'fountain', 'cannon', 'flag'];

export function standInState(seed: number, now: number, id: string): EmpireState {
  const owned = Object.fromEntries(STOCKS.map((s) => [s, 99])) as Record<StockId, number>;
  return {
    v: 1,
    id,
    name: 'Empire',
    seed,
    chartGen: 1,
    created: now,
    updated: now,
    play: 0,
    calendar: 0,
    coins: 0,
    owned,
    rank: 0,
    giftDue: null,
    at: HOME,
    regions: {},
    ships: [],
    keels: [],
    inked: [HOME],
    requests: { open: [], made: 0, nextAt: 0 },
    raids: { nextAt: Infinity, count: 0, held: 0 },
    built: [],
    fish: {},
    lightning: { charges: 0, nextAt: 0 },
    colour: 0,
  };
}

export function createStandInEmpire(opts: { state: EmpireState; chart: Chart }): Empire {
  const state = opts.state;
  const chart = opts.chart;
  const listeners = new Map<keyof EmpireEvents, Set<(p: never) => void>>();
  const emit = <E extends keyof EmpireEvents>(e: E, p: EmpireEvents[E]): void => {
    for (const fn of [...(listeners.get(e) ?? [])]) (fn as (p: EmpireEvents[E]) => void)(p);
  };
  let now = state.updated;
  let play = state.play;
  let facts: FocusFacts | null = null;
  const none: readonly Earner[] = [];
  return {
    get state() {
      return state;
    },
    chart,
    gate: {
      allows: (edits) => ({ ok: true, edits }),
      left: (s) => state.owned[s] ?? 0,
      known: () => true,
      price: () => 0,
      buy: () => false,
      power: () => ({ known: true, cost: 0 }),
      spend: () => true,
    },
    get region() {
      return chart.regions[state.at]!;
    },
    settled: true,
    get now() {
      return now;
    },
    get play() {
      return play;
    },
    people: 0,
    on(event, fn) {
      let set = listeners.get(event);
      if (!set) listeners.set(event, (set = new Set()));
      set.add(fn as (p: never) => void);
      return () => void set.delete(fn as (p: never) => void);
    },
    earners: () => none,
    purse: () => 0,
    purses: () => [],
    collect: () => 0,
    pay(coins, why, at = null) {
      state.coins += coins;
      emit('coins', { delta: coins, total: state.coins, at, why });
    },
    sale: (key) => emit('sale', key),
    requests: () => [],
    jobDone() {},
    requestSeen() {},
    giftLanded(_rank: Rank) {},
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
    layKeel: () => false,
    launched(_yard, at, heading) {
      const ship = { id: state.ships.length + 1, kind: 'cog' as const, role: 'flagship' as const, from: state.at, at, heading };
      state.ships.push(ship);
      return ship;
    },
    mayLeave: () => true,
    tick(n, p) {
      now = n;
      play = p;
      state.play = p;
    },
    see(f) {
      facts = f;
    },
    bank() {
      void facts;
    },
    focus(to: RegionId) {
      state.at = to;
      emit('focus', to);
    },
    snapshot: () => ({ ...structuredClone(state), updated: now }),
  };
}
