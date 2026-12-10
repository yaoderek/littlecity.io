// What the town of "The lights went out" reads of the empire (docs/lights/CONTRACTS.md, Stage 1: the
// `Empire` of src/empire/lights-api.ts). Owner: Town.
//
// Every system here begins `const empire = empireOf(ctx.stage); if (!empire) return;`, so the plain game,
// the scenarios and the old lattice build never run any of it. `empireOf` answers only for an empire
// of this kind (one with `ripe()` and `gather()`): the first Empire build's EmpireStage, attached
// through the same src/empire/stage.ts, is not one.
//
// `TownEmpire` is the part of the frozen `Empire` the town uses (a fake in tests satisfies it too).
// `setLanding` is the shell's: where the landing's fire burns and the cove opens (WorldPlan.landing),
// so the wreck can lie on the right shore. Without it the town finds a beach near the woods.

import type { Empire, EmpireEvents } from '@/empire/lights-api';
import { empireOf as attached } from '@/empire/stage';
import type { LifeStage } from '@/life/api';

export type { Gathering, Producer, ProducerKind, Ripe } from '@/empire/lights-api';
export type TownEvents = EmpireEvents;

/** The empire as the town reads it: the part of the frozen `Empire` (src/empire/lights-api.ts) the town uses. */
export type TownEmpire = Pick<Empire, 'gold' | 'rate' | 'blocks' | 'people' | 'homes' | 'happiness' | 'chapter' | 'night' | 'producers' | 'ripe' | 'on' | 'gather' | 'carried'>;

const own = new WeakMap<LifeStage, TownEmpire>();

/**
 * An empire for the town alone, ahead of the one attached through src/empire/stage.ts (the town's
 * look tool, src/life/lights/testing/look.mjs: a fake, without waking the retired lattice systems).
 */
export function useEmpire(stage: LifeStage, e: TownEmpire | null): void {
  if (e) own.set(stage, e);
  else own.delete(stage);
}

/** The empire of "The lights went out" being played on this stage, or null (Free build, the lattice build, tests without one). */
export function empireOf(stage: LifeStage): TownEmpire | null {
  const mine = own.get(stage);
  if (mine) return mine;
  const e = attached(stage) as unknown as Partial<TownEmpire> | null;
  return e && typeof e.ripe === 'function' && typeof e.gather === 'function' && typeof e.on === 'function' ? (e as TownEmpire) : null;
}

/** The landing as the world's plan has it (WorldPlan.landing): the fire's column and the cove's. */
export interface Landing {
  fire: { x: number; z: number };
  cove: { x: number; z: number };
  /** The rocks a settler fishes from by day (the jobs' shoreRock; heading as a person's, 0 along +z). */
  rock?: { x: number; z: number; heading: number } | null;
}

const landings = new WeakMap<LifeStage, Landing>();

/** The shell says where the landing is (src/app: `setLanding(view.stage, boot.plan.landing)`). */
export function setLanding(stage: LifeStage, landing: Landing | null): void {
  if (landing) landings.set(stage, { fire: { ...landing.fire }, cove: { ...landing.cove }, rock: landing.rock ? { ...landing.rock } : null });
  else landings.delete(stage);
}

export function landingOf(stage: LifeStage): Landing | null {
  return landings.get(stage) ?? null;
}
