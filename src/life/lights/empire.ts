// What the town of "The lights went out" reads of the empire (docs/lights/CONTRACTS.md, Stage 1: the
// `Empire` of src/empire/lights-api.ts). Owner: Town.
//
// Every system here begins `const empire = empireOf(ctx.stage); if (!empire) return;`, so the plain game
// and the scenarios never run any of it. The shell gives the empire with `useEmpire` (src/ui/lights/town.ts).
//
// `TownEmpire` is the part of the frozen `Empire` the town uses (a fake in tests satisfies it too).
// `setLanding` is the shell's: where the landing's fire burns and the cove opens (WorldPlan.landing),
// so the wreck can lie on the right shore. Without it the town finds a beach near the woods.

import type { Empire, EmpireEvents } from '@/empire/lights-api';
import type { LifeStage } from '@/life/api';

export type { Gathering, Producer, ProducerKind, Ripe } from '@/empire/lights-api';
export type TownEvents = EmpireEvents;

/** The empire as the town reads it: the part of the frozen `Empire` (src/empire/lights-api.ts) the town uses. */
export type TownEmpire = Pick<Empire, 'gold' | 'rate' | 'blocks' | 'people' | 'homes' | 'happiness' | 'chapter' | 'night' | 'producers' | 'ripe' | 'on' | 'gather' | 'carried' | 'households'>;

const own = new WeakMap<LifeStage, TownEmpire>();

/** The empire the town plays (the shell's, or a fake: the town's look tool, src/life/lights/testing/look.mjs). */
export function useEmpire(stage: LifeStage, e: TownEmpire | null): void {
  if (e) own.set(stage, e);
  else own.delete(stage);
}

/** The empire of "The lights went out" being played on this stage, or null (Free build, the lattice build, tests without one). */
export function empireOf(stage: LifeStage): TownEmpire | null {
  return own.get(stage) ?? null;
}

/** The landing as the world's plan has it (WorldPlan.landing): the fire's column and the cove's. */
export interface Landing {
  fire: { x: number; z: number };
  cove: { x: number; z: number };
  /** The rocks a settler fishes from by day (./shore/rock.ts; heading as a person's, 0 along +z). */
  rock?: { x: number; z: number; heading: number } | null;
  /** Where the wreck lies, for a landing shaped since Home 04 (WorldPlan.landing.wreck; ./beach.ts). */
  wreck?: { x: number; z: number; yaw: number } | null;
}

const landings = new WeakMap<LifeStage, Landing>();

/** The shell says where the landing is (src/app: `setLanding(view.stage, boot.plan.landing)`). */
export function setLanding(stage: LifeStage, landing: Landing | null): void {
  if (landing) landings.set(stage, { fire: { ...landing.fire }, cove: { ...landing.cove }, rock: landing.rock ? { ...landing.rock } : null, wreck: landing.wreck ? { ...landing.wreck } : null });
  else landings.delete(stage);
}

export function landingOf(stage: LifeStage): Landing | null {
  return landings.get(stage) ?? null;
}
