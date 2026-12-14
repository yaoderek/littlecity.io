// The carried legs' veto, handed to the town's crowd. Owner: Work.
//
// (Home 12b) Every place works the moment it stands (Home 12), so nothing is ever shut and nothing of a shut
// place is drawn: no board, no shutters, no sheet over a stall, no still mill, no worker walking over. What
// is left is the seam the crowd and the board read (./hooks.ts `setShutHooks`): in Empire the base town's own
// carrying legs are not offered, because the rules carry each link themselves (./shut.ts CARRIED_LEGS,
// `planShut`). No job is vetoed. Free build never sets the seam.

import { defineSystem, type LifeStage } from '@/life/api';
import type { StructureId } from '@/resolve/plan';
import { crowdOf } from '../../doors/table';
import { empireOf } from '../empire';
import { setShutHooks, workSwitch, type ShutHooks } from './hooks';
import { planShut, vetoesOf } from './shut';

interface State {
  hooks: ShutHooks;
  crowd: object | null;
}

/** Nothing is shut: the vetoes are empty, and only the carried legs are kept from the crowd. */
const NONE = vetoesOf([]);
const EMPTY: ReadonlySet<StructureId> = new Set();

/** The structures drawn shut now: none (mood.system.ts still asks, to leave their windows alone). */
export function shutNow(_stage: LifeStage): ReadonlySet<StructureId> {
  return EMPTY;
}

export default defineSystem<State>({
  id: 'lights.work.shut',
  order: 43,
  create() {
    return { hooks: { job: () => false, plan: (chain, steps) => planShut(NONE, chain, steps) }, crowd: null };
  },
  update(st, _dt, _signals, ctx) {
    if (workSwitch.off) return;
    const crowd = empireOf(ctx.stage) ? crowdOf(ctx.stage) : null;
    if (crowd === st.crowd) return;
    if (st.crowd) setShutHooks(st.crowd, null);
    st.crowd = crowd;
    if (crowd) setShutHooks(crowd, st.hooks);
  },
  dispose(st) {
    if (st.crowd) setShutHooks(st.crowd, null);
    st.crowd = null;
  },
});
