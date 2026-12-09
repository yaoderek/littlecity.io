// Attaches a scenario's fake empire (scenario.ts) when its town is synced, and runs its script. Only a
// scenario that put its marker rule in its own rules ever gets one: every other town (Free build, the
// gallery, every other scenario) passes straight through. The first system to run, so the empire is
// there before the other empire systems look for it.

import { attachEmpire, empireOf } from '@/empire/stage';
import { defineSystem } from '@/life/api';
import type { FakeEmpire } from './fake';
import { scenarioFor, type EmpireScenario } from './scenario';

interface State {
  scene: EmpireScenario | null;
  fake: FakeEmpire | null;
  t: number;
}

export default defineSystem<State>({
  id: 'empire.scenario',
  order: -100,
  create() {
    return { scene: null, fake: null, t: 0 };
  },
  sync(st, next, _prev, ctx) {
    const scene = scenarioFor(next.dressing);
    if (!scene || scene === st.scene || !next.dressing) return;
    if (empireOf(ctx.stage) && !st.fake) return;
    st.scene = scene;
    st.fake = scene.make({ shape: next.shape, dressing: next.dressing });
    st.t = 0;
    attachEmpire(ctx.stage, st.fake);
  },
  update(st, dt, _signals, ctx) {
    if (!st.fake || !st.scene) return;
    st.fake.advance(dt);
    st.scene.script?.(st.fake, st.t, ctx.stage);
    st.t += dt;
  },
  dispose(st, ctx) {
    if (st.fake && empireOf(ctx.stage) === st.fake) attachEmpire(ctx.stage, null);
  },
});
