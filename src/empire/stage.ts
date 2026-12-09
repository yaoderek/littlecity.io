// Where the living town finds the empire (FROZEN CONTRACT, Empire step 0; docs/empire/CONTRACTS.md).
//
// The session (src/empire/session) attaches the empire to the view's stage when Empire is being
// played; a life system asks `empireOf(ctx.stage)` and does nothing when it is null (Free build,
// scenarios, the gallery, every test that does not attach one). The same idiom as mischiefOf and
// raidsOf: a WeakMap keyed by the stage, so nothing is global.

import type { LifeStage } from '@/life/api';
import type { EmpireStage } from './api';

const stages = new WeakMap<LifeStage, EmpireStage>();

/** The empire being played on this stage, or null. */
export function empireOf(stage: LifeStage): EmpireStage | null {
  return stages.get(stage) ?? null;
}

/** Attaches the empire to a stage, or (null) takes it off. */
export function attachEmpire(stage: LifeStage, empire: EmpireStage | null): void {
  if (empire) stages.set(stage, empire);
  else stages.delete(stage);
}
