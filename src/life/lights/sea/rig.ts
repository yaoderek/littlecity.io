/**
 * Her rig's state as another show tells it (Fighting's duel each frame): how many rents her sail shows, how far
 * she has gone down (Fighting 12: heeled, settled, under), and whether the first boat is gone (sunk, none laid again). Sea's sailing (`boat.system.ts`) reads it;
 * nothing outside Sea reaches into her rig. Kept per stage and never saved: the duel tells it again each frame
 * from its own count of her hits, so a loaded game draws what its duel says.
 */
import type { LifeStage } from '@/life/api';

export interface Rig {
  /** Rents in her sail: the hits she has taken (her sail shows up to three). */
  torn: number;
  /** Her sail down on the yard. */
  lowered: boolean;
  /** (Fighting 12) 0 afloat to 1 under: she heels, settles by the stern and goes down. */
  sink?: number;
  /** (Fighting 12) The first boat is lost: nothing of her is drawn. */
  gone?: boolean;
}

const WHOLE: Readonly<Rig> = Object.freeze({ torn: 0, lowered: false, sink: 0, gone: false });
const rigs = new WeakMap<LifeStage, Rig>();

/** Tell her rig (a show outside Sea calls this each frame it has a say in it). */
export function tellRig(stage: LifeStage, rig: Readonly<Rig>): void {
  const r = rigs.get(stage);
  const next = { torn: rig.torn, lowered: rig.lowered, sink: rig.sink ?? 0, gone: rig.gone ?? false };
  if (r) Object.assign(r, next);
  else rigs.set(stage, next);
}

/** Her rig as last told: whole and set when nobody has told it. */
export function rigOf(stage: LifeStage): Readonly<Rig> {
  return rigs.get(stage) ?? WHOLE;
}
