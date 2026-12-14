/**
 * Her rig's state as another show tells it (Fighting's duel each frame): how many rents her sail shows, and
 * whether it is lowered on the yard while she rows home crippled. Sea's sailing (`boat.system.ts`) reads it;
 * nothing outside Sea reaches into her rig. Kept per stage and never saved: the duel tells it again each frame
 * from its own count of her hits, so a loaded game draws what its duel says.
 */
import type { LifeStage } from '@/life/api';

export interface Rig {
  /** Rents in her sail: the hits she has taken (her sail shows up to three). */
  torn: number;
  /** Her sail down on the yard (crippled, under oars); set again once she is mended. */
  lowered: boolean;
}

const WHOLE: Readonly<Rig> = Object.freeze({ torn: 0, lowered: false });
const rigs = new WeakMap<LifeStage, Rig>();

/** Tell her rig (a show outside Sea calls this each frame it has a say in it). */
export function tellRig(stage: LifeStage, rig: Readonly<Rig>): void {
  const r = rigs.get(stage);
  if (r) { r.torn = rig.torn; r.lowered = rig.lowered; }
  else rigs.set(stage, { torn: rig.torn, lowered: rig.lowered });
}

/** Her rig as last told: whole and set when nobody has told it. */
export function rigOf(stage: LifeStage): Readonly<Rig> {
  return rigs.get(stage) ?? WHOLE;
}
