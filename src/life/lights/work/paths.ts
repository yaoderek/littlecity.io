// One way-finder for all the work's walkers on a stage (carriers, workers, apprentices, new workers): the
// walking graph's router is made once per dressing, not once per system. Owner: Work.

import type { LifeStage } from '@/life/api';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { Paths } from '../paths';

const shared = new WeakMap<LifeStage, Paths>();

/** The stage's shared Paths (made on first ask). */
export function pathsOf(stage: LifeStage): Paths {
  let p = shared.get(stage);
  if (!p) shared.set(stage, (p = new Paths()));
  return p;
}

/** The town changed: the shared Paths follows (a router is made only when the walking graph is new). */
export function syncPaths(stage: LifeStage, shape: ShapePlan, dressing: DressingPlan | null): void {
  pathsOf(stage).sync(shape, dressing);
}
