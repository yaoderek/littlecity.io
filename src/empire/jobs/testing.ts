// A stand-in empire for the jobs' tests and the debug address (./dev/play.ts), until the session runs a
// real one: an EmpireStage that keeps coins, counts jobs done and remembers what was paid.

import { REGION, HOME, type Bounty, type ChartRegion, type EmpireEvents, type EmpireStage, type EmpireState, type JobId, type LumpReason, type StockId } from '../api';

export interface FakeEmpire extends EmpireStage {
  paid: { coins: number; why: LumpReason; at: number | null }[];
  done: Record<string, number>;
  /** The calendar, seconds (the harvest's year, the fish's day). */
  setCalendar(seconds: number): void;
}

export function fakeEmpire(seed = 7, bounty: Bounty = 'island'): FakeEmpire {
  const owned = Object.fromEntries((['blocks', 'stairs', 'windmill', 'marble', 'pillar', 'path', 'plaza', 'garden', 'field', 'fence', 'wall', 'stall', 'tree', 'fountain', 'cannon', 'flag'] as StockId[]).map((s) => [s, 0])) as Record<StockId, number>;
  const state: EmpireState = {
    v: 1,
    id: `fake-${seed}`,
    name: 'Fake',
    seed,
    chartGen: 1,
    created: 0,
    updated: 0,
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
  const region: ChartRegion = { id: HOME, bounty, seed, waters: 'home', ring: 0, name: 'Home' };
  const listeners = new Map<string, Set<(p: unknown) => void>>();
  const emit = <E extends keyof EmpireEvents>(e: E, p: EmpireEvents[E]): void => listeners.get(e)?.forEach((fn) => fn(p));
  const fake: FakeEmpire = {
    state,
    chart: { seed, gen: 1, regions: [] },
    gate: {
      allows: (edits) => ({ ok: true, edits }),
      left: () => 99,
      known: () => true,
      price: () => 0,
      buy: () => true,
      power: () => ({ known: true, cost: 0 }),
      spend: () => true,
    },
    region,
    settled: true,
    now: 0,
    play: 0,
    people: 0,
    paid: [],
    done: {},
    on(event, fn) {
      let set = listeners.get(event);
      if (!set) listeners.set(event, (set = new Set()));
      set.add(fn as (p: unknown) => void);
      return () => set!.delete(fn as (p: unknown) => void);
    },
    earners: () => [],
    purse: () => 0,
    purses: () => [],
    collect: () => 0,
    pay(coins, why, at = null) {
      state.coins += coins;
      fake.paid.push({ coins, why, at });
      emit('coins', { delta: coins, total: state.coins, at, why });
    },
    sale: () => undefined,
    requests: () => [],
    jobDone(job: JobId, count: number) {
      fake.done[job] = (fake.done[job] ?? 0) + count;
    },
    requestSeen: () => undefined,
    giftLanded: () => undefined,
    raid: { due: () => false, begun: () => ({ hull: 4, warning: 15, limit: 0 }), take: () => 0, recovered: () => undefined, lost: () => undefined, ended: () => undefined, on: false },
    keel: () => null,
    layKeel: () => false,
    launched: (_yard, at, heading) => ({ id: 1, kind: 'cog', role: 'flagship', from: HOME, at, heading }),
    mayLeave: () => true,
    setCalendar(seconds) {
      state.calendar = seconds;
    },
  };
  void REGION;
  return fake;
}
