// Big days pay (discovery round A, proposal 4), as they are seen. Owner: Work.
//
// The town's happenings already drawn by the base game (src/life/town/chains: the market day's traders
// and stalls, the wedding, the band's show, the harvest supper's long table) are started by the rules'
// `bigDay { kind, at, lasts }` event on the play clock instead of their own: this system keeps the clock
// the chains read (./hooks.ts, `bigDaysOf(board.crowd)`). In Empire they come only then:
//
//   market    open while the rules' market day is on (its `lasts`); the traders walking in with their
//             crates and putting the stalls up are its start, and its coins are twice the size
//             (gold.system.ts, ./coins.ts)
//   wedding   one starts as the event comes (it takes as long as it takes)
//   show      the band plays while the show is on
//   supper    the long table is set as the event comes, in any season
//
// What is on is what the rules say (`bigDays()`), or an event heard whose `lasts` has not yet run out here.
// Each event starts its scene once.

import { defineSystem, type LifeStage } from '@/life/api';
import type { BigDayKind } from '@/empire/lights-api';
import { crowdOf } from '../../doors/table';
import { empireOf, type TownEmpire } from '../empire';
import { setBigDayClock, type BigDayClock } from './hooks';
import { reads } from './reads';

interface Day {
  kind: BigDayKind;
  /** Seconds of play it has left (counted here). */
  left: number;
  /** Its scene has been started. */
  taken: boolean;
}

interface State {
  stage: LifeStage;
  empire: TownEmpire | null;
  off: (() => void) | null;
  days: Day[];
  clock: BigDayClock;
  crowd: object | null;
  /** Scenes started (tests). */
  started: number;
}

/** The clock over a list of big days heard, and the rules' own list where it is given. */
export function dayClock(days: Day[], rules: () => readonly { kind: BigDayKind; left: number }[] | null, started: () => void): BigDayClock {
  const now = (kind: BigDayKind): number => {
    const r = rules() ?? [];
    return Math.max(0, ...r.filter((d) => d.kind === kind).map((d) => d.left), ...days.filter((d) => d.kind === kind).map((d) => d.left));
  };
  return {
    on: (kind) => now(kind) > 0,
    left: (kind) => now(kind),
    take(kind) {
      const d = days.find((q) => q.kind === kind && !q.taken && q.left > 0);
      if (!d) return false;
      d.taken = true;
      started();
      return true;
    },
  };
}

function attach(st: State, e: TownEmpire | null): void {
  st.off?.();
  st.off = null;
  st.empire = e;
  st.days.length = 0;
  if (!e) return;
  st.off = e.on('bigDay', (p) => void st.days.push({ kind: p.kind, left: p.lasts, taken: false }));
}

const states = new WeakMap<LifeStage, State>();

/** The big days as the town has them (tests). */
export function bigDaysOn(stage: LifeStage): { on: readonly BigDayKind[]; started: number } | null {
  const st = states.get(stage);
  if (!st) return null;
  return { on: (['market', 'wedding', 'show', 'supper'] as const).filter((k) => st.clock.on(k)), started: st.started };
}

export default defineSystem<State>({
  id: 'lights.work.bigdays',
  order: 41,
  create(ctx) {
    const st: State = { stage: ctx.stage, empire: null, off: null, days: [], clock: null!, crowd: null, started: 0 };
    st.clock = dayClock(st.days, () => {
      const e = st.empire ? reads(st.empire) : null;
      return e?.bigDays ? e.bigDays() : null;
    }, () => void st.started++);
    states.set(ctx.stage, st);
    return st;
  },
  update(st, dt, _signals, ctx) {
    const empire = empireOf(ctx.stage);
    if (empire !== st.empire) attach(st, empire);
    const crowd = empire ? crowdOf(ctx.stage) : null;
    if (crowd !== st.crowd) {
      if (st.crowd) setBigDayClock(st.crowd, null);
      st.crowd = crowd;
      if (crowd) setBigDayClock(crowd, st.clock);
    }
    if (!empire) return;
    for (const d of st.days) d.left -= dt;
    // A day over and started (or never started in time) is forgotten.
    for (let i = st.days.length - 1; i >= 0; i--) if (st.days[i]!.left <= 0) st.days.splice(i, 1);
  },
  dispose(st) {
    attach(st, null);
    if (st.crowd) setBigDayClock(st.crowd, null);
    states.delete(st.stage);
  },
});
