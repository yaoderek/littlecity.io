// The seams the base game's town reads for "The lights went out" (Round A, Work owner). Owner: Work.
//
// Free build never sets any of these: every reader asks, gets null, and goes on exactly as before. Empire
// sets them from src/life/lights/work (shut.system.ts, bigdays.system.ts):
//
//   shut       which workplaces have no worker (Hands wanted): the crowd sends nobody to work there
//              (src/life/people/crowd.ts, workGoal) and the board offers no plan that would show work or
//              trade at one (src/life/town/board.ts, host.next); a shut windmill's sails run down and stand
//              still (src/life/wind/sails.behaviour.ts)
//   big days   the town's market day, wedding, show and harvest supper start on the rules' play clock, not
//              their own (src/life/town/chains/market-day.ts, wedding.ts, places.ts's show, supper.ts)
//
// Kept by the crowd (a town has one; the board's chains reach it as `board.crowd`), and the mills by the
// stage. No imports from the town: the base files import this one, and nothing else of Empire's.

import type { CellKey } from '@/core/grid';

/** A step of a chain's plan, as far as the shut test needs it. */
export interface StepLike {
  readonly cell: CellKey;
  readonly door: { readonly structure: number } | null;
  readonly tag?: string;
}

export interface ShutHooks {
  /** A job's workplace is shut: nobody goes to work there. */
  job(structure: number | undefined, cell: CellKey): boolean;
  /** A chain's plan would show work or trade at a shut place: it is not offered. */
  plan(chain: string, steps: readonly StepLike[]): boolean;
}

export type BigDayKind = 'market' | 'wedding' | 'show' | 'supper';

export interface BigDayClock {
  /** A big day of this kind is on now (the market is open, the band plays). */
  on(kind: BigDayKind): boolean;
  /** Seconds of play it has left (0 when none is on). */
  left(kind: BigDayKind): number;
  /** A big day of this kind has begun and its scene not yet been started: true once, and it is taken. */
  take(kind: BigDayKind): boolean;
}

const shut = new WeakMap<object, ShutHooks>();
const days = new WeakMap<object, BigDayClock>();
const mills = new WeakMap<object, (structure: number) => boolean>();

/** Empire says which places are shut (null: nothing is). Keyed by the town's crowd. */
export function setShutHooks(crowd: object, h: ShutHooks | null): void {
  if (h) shut.set(crowd, h);
  else shut.delete(crowd);
}
export function shutHooksOf(crowd: object): ShutHooks | null {
  return shut.get(crowd) ?? null;
}

/** Empire's clock for the big days (null: each scene keeps its own). Keyed by the town's crowd. */
export function setBigDayClock(crowd: object, c: BigDayClock | null): void {
  if (c) days.set(crowd, c);
  else days.delete(crowd);
}
export function bigDaysOf(crowd: object): BigDayClock | null {
  return days.get(crowd) ?? null;
}

/** Empire says which windmills stand still (null: none do). Keyed by the stage. */
export function setMillsStill(stage: object, still: ((structure: number) => boolean) | null): void {
  if (still) mills.set(stage, still);
  else mills.delete(stage);
}
/** Whether this windmill's sails should stand still (always false in Free build). */
export function millStill(stage: object, structure: number): boolean {
  return mills.get(stage)?.(structure) ?? false;
}

/** A switch for measuring (the look scripts' cost run): with `off` true the work's own systems draw nothing and walk nobody. */
export const workSwitch = { off: false };
