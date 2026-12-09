// The cannons fire on a raid's longship (design 6.6 and 7; pieces owner). Runs the battery of
// cannon-guns.ts in Empire only: with no empire on the stage (Free build, scenarios, the gallery)
// it does nothing at all, and Free build has no cannons to fire.

import { empireOf } from '@/empire/stage';
import type { ShapePlan } from '@/resolve/plan';
import { defineSystem, type LifeStage } from '../api';
import { addTapTargets } from './taps';
import { raidsOf } from '../raid/raids';
import { batteryFor, dropBattery, type CannonBattery } from './cannon-guns';

interface State {
  battery: CannonBattery | null;
  /** The guns' tap targets (taps.ts), while the battery is up. */
  offTap: (() => void) | null;
  /** The newest town (kept so an empire attached after the town opened is picked up at once). */
  shape: ShapePlan | null;
}

function open(st: State, stage: LifeStage, seed: number): void {
  const battery = batteryFor(stage, seed);
  st.battery = battery;
  st.offTap = addTapTargets(stage, () => battery.tapTargets());
}
function close(st: State, stage: LifeStage): void {
  st.offTap?.();
  st.offTap = null;
  dropBattery(stage);
  st.battery = null;
}

export default defineSystem<State>({
  id: 'empire.cannon',
  // After the raid (26), so its ships have moved this frame.
  order: 27,
  create() {
    return { battery: null, shape: null, offTap: null };
  },
  sync(st, next, _prev, ctx) {
    st.shape = next.shape;
    if (!empireOf(ctx.stage)) return;
    if (!st.battery) open(st, ctx.stage, ctx.seed);
    st.battery!.sync(next.shape);
  },
  update(st, dt, _signals, ctx) {
    const empire = empireOf(ctx.stage);
    if (!st.battery) {
      if (!empire || !st.shape) return;
      open(st, ctx.stage, ctx.seed);
      st.battery!.sync(st.shape);
    }
    if (!empire) {
      // The empire was taken off this stage: everything baked back and let go.
      close(st, ctx.stage);
      return;
    }
    st.battery!.step(dt, raidsOf(ctx.stage).board);
  },
  dispose(st, ctx) {
    if (st.battery) close(st, ctx.stage);
  },
});
