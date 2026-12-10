// What the town's life needs to draw the boat of chapter 3 (CONTRACTS Stage 2). Owner: Voyage.
//
// The shell gives it with `useSea(stage, show)` (./start.ts); ./boat.system.ts draws from it. Free build
// and every scenario never have one, so nothing of the sea is drawn there.

import type { LifeStage } from '@/life/api';
import type { Voyage } from '@/empire/voyage/voyage';

export interface WreckPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
}

export interface SeaShow {
  voyage: Voyage;
  /** Where the wreck lay on the beach (src/life/lights/beach.ts): the mended boat is launched from there. */
  wreck: WreckPose | null;
  /** The helm's own eyes: her sail is drawn brailed up so the bow and the horizon show. */
  brailed: boolean;
}

const shows = new WeakMap<LifeStage, SeaShow>();

export function useSea(stage: LifeStage, show: SeaShow | null): void {
  if (show) shows.set(stage, show);
  else shows.delete(stage);
}

export function seaOf(stage: LifeStage): SeaShow | null {
  return shows.get(stage) ?? null;
}
