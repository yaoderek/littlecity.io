// The town of "The lights went out" as the interface reaches it (CONTRACTS Stage 1; the Town owner's
// `src/life/lights/**`). Owner: Interface.
//
// From `src/life/lights/taps.ts`: `tapAt(stage, ray)` (a ripe bubble or anything else of the town's under
// the ray was taken; the click goes no further), `setCoinTarget(fn)` and `setBlocksTarget(fn)` (where on
// the canvas gathered coins and won blocks fly: the count's coin, the tray's Blocks count). From
// `src/life/lights/empire.ts`: `useEmpire(stage, empire)` (the town's hold on the Empire) and
// `setLanding(stage, landing)` (where the wreck lies).

import type { LifeStage } from '@/life/api';
import { setLanding, useEmpire, type Landing } from '@/life/lights/empire';
import { gatherAt, setLogbookTarget, setBlocksTarget, setCoinTarget, tapAt, tapsDrawn, type Ray } from '@/life/lights/taps';
import type { Empire } from './api';

export type { Ray };
type Target = (() => readonly [number, number] | null) | null;

/**
 * The town's answer to a click: true if it took it (a ripe bubble gathered). (Slice 04f) `held`: a piece is in hand, so
 * a building's card (the shipyard, a dock, a ship, a town) is not opened: the click places the piece.
 */
export function townTap(stage: LifeStage, ray: Ray, held = false): boolean {
  return tapAt(stage, ray, { held });
}

/** (Slice 04f) The pointer rests along this ray: a ripe bubble under it is gathered. True if one was. */
export function townGather(stage: LifeStage, ray: Ray): boolean {
  return gatherAt(stage, ray);
}

/** (Home 06b7) A click along this ray would be a bubble's or a hand's drawn over the town (nothing is done now). */
export function townTakes(stage: LifeStage, ray: Ray, held = false): boolean {
  return tapsDrawn(stage, ray, held);
}

/** Tells the town where the count's coin and the Blocks count are on the canvas (null: the interface is gone). */
export function flyTargets(coin: Target, blocks: Target, logbook: Target = null): void {
  setCoinTarget(coin);
  setBlocksTarget(blocks);
  // (A discovery's stars fly to the logbook's button.)
  setLogbookTarget(logbook);
}

/** Gives the town the Empire and the landing (null: taken away). */
export function townPlays(stage: LifeStage, empire: Empire | null, landing: Landing | null): void {
  useEmpire(stage, empire);
  setLanding(stage, landing);
}
