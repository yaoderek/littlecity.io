// What the town of "The lights went out" reads of the empire (docs/lights/CONTRACTS.md, Stage 1: the
// `Empire` of src/empire/lights-api.ts). Owner: Town.
//
// Every system here begins `const empire = empireOf(ctx.stage); if (!empire) return;`, so the plain game,
// the scenarios and the old lattice build never run any of it. `empireOf` answers only for an empire
// of this kind (one with `ripe()` and `gather()`): the first Empire build's EmpireStage, attached
// through the same src/empire/stage.ts, is not one.
//
// `TownEmpire` is the part of the frozen `Empire` the town uses; the real one satisfies it as it is.
// `setLanding` is the shell's: where the landing's fire burns and the cove opens (WorldPlan.landing),
// so the wreck can lie on the right shore. Without it the town finds a beach near the woods.

import type { CellKey } from '@/core/grid';
import { empireOf as attached } from '@/empire/stage';
import type { LifeStage } from '@/life/api';

export interface Producer {
  key: string;
  kind: string;
  at: CellKey;
  rate: number;
  staffed: boolean;
}
export interface Ripe {
  key: string;
  at: CellKey;
  kind: string;
  golden: boolean;
}
export interface Gathering {
  id: number;
  key: string;
  kind: string;
  gold: number;
  stops: readonly CellKey[];
}

export interface TownEvents {
  earned: { at: CellKey; gold: number };
  blocks: { at: CellKey | null; n: number; why: 'discovery' | 'felling' | 'salvage' | 'bought' | 'wreck' };
  discovered: { entry: string; at: CellKey; gold: number; blocks: number };
  settlers: { n: number };
  chapter: { n: number };
  ripe: { key: string };
  away: { hours: number; gold: number; by: readonly { at: CellKey; gold: number }[] };
  changed: null;
}

/** The empire as the town reads it (a subset of the frozen `Empire`). */
export interface TownEmpire {
  readonly gold: number;
  readonly rate: number;
  readonly blocks: number;
  readonly people: number;
  readonly homes: number;
  readonly happiness: number;
  readonly chapter: number;
  producers(): readonly Producer[];
  ripe(): readonly Ripe[];
  on<E extends keyof TownEvents>(e: E, fn: (p: TownEvents[E]) => void): () => void;
  gather(key: string, by: 'tap' | 'job' | 'auto'): Gathering | null;
  carried(id: number, stop: number): void;
}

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
}

const landings = new WeakMap<LifeStage, Landing>();

/** The shell says where the landing is (src/app: `setLanding(view.stage, boot.plan.landing)`). */
export function setLanding(stage: LifeStage, landing: Landing | null): void {
  if (landing) landings.set(stage, { fire: { ...landing.fire }, cove: { ...landing.cove } });
  else landings.delete(stage);
}

export function landingOf(stage: LifeStage): Landing | null {
  return landings.get(stage) ?? null;
}
