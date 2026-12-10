// Mend 12: while a grower is ripe, a click on its ground gathers it, whatever piece is in hand (./ground.ts).
// Owner: Shore. A tap target of the town's (../taps.ts): the interface offers the town every click first,
// with any piece in hand but a mischief tool, so the click is taken and nothing is built there. The
// gathering itself is the ripe bubbles' own (../ripe.system.ts tapRipe): the same pop, the same people.

import { defineSystem, type LifeStage } from '@/life/api';
import { findProducers } from '@/empire/lights/gold';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import type { CellKey } from '@/core/grid';
import { empireOf } from '../empire';
import { tapRipe } from '../ripe.system';
import { addTapTargets, type TapTarget } from '../taps';
import { ripeGroundAt } from './ground';

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  dressing: DressingPlan | null;
  /** The growers' footprints, worked out for this shape (at a tap, at most once per shape). */
  feet: Map<string, readonly CellKey[]> | null;
  feetFor: ShapePlan | null;
  untap: () => void;
}

function footprints(st: State): Map<string, readonly CellKey[]> {
  if (st.feet && st.feetFor === st.shape) return st.feet;
  const m = new Map<string, readonly CellKey[]>();
  if (st.shape) for (const f of findProducers(st.shape, st.dressing, null)) m.set(f.key, f.cells);
  st.feet = m;
  st.feetFor = st.shape;
  return m;
}

function targets(st: State): TapTarget[] {
  const e = empireOf(st.stage);
  if (!e || !st.shape) return [];
  const ripe = e.ripe();
  if (ripe.length === 0) return [];
  let hit: { key: string; t: number } | null = null;
  return [
    {
      hit(o, d) {
        const feet = footprints(st);
        hit = ripeGroundAt(o, d, ripe, (k) => feet.get(k) ?? null);
        // A hair further than the ground itself: a bubble at the same depth wins.
        return hit ? hit.t + 0.01 : null;
      },
      act() {
        if (hit) tapRipe(st.stage, hit.key);
      },
    },
  ];
}

export default defineSystem<State>({
  id: 'lights.shore.ground',
  order: 41,
  create(ctx) {
    const st: State = { stage: ctx.stage, shape: null, dressing: null, feet: null, feetFor: null, untap: () => {} };
    st.untap = addTapTargets(ctx.stage, () => targets(st));
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
    if (next.dressing) {
      st.dressing = next.dressing;
      st.feetFor = null;
    }
  },
  update() {},
  dispose(st) {
    st.untap();
  },
});
