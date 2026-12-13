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
  /** (Sea, order 04) The kit as it is seen aboard: a piece shows once its crate has been carried aboard. Left out: lit, nothing else. */
  kit?: Record<KitPiece, boolean>;
  /** The kit's crates on the pier beside her berth (./kit.show.ts draws them), each until it is bought. */
  crates?: KitCrate[];
  /** The landings of the relit lighthouses and the pennant planted at each (`pennant`: 0 not yet, rising to 1 planted; ./landfall.show.ts). */
  landings?: { id: string; x: number; y: number; z: number; yaw: number; pennant: number }[];
  /** Each lighthouse's landing in sight (order 04): steps down into the water and a ring bolt, where to lie. `yaw`: the way the steps go down. */
  steps?: { x: number; y: number; z: number; yaw: number }[];
}

export type KitPiece = 'oil' | 'glass' | 'grapnel';

/** A crate's hop when she is clicked with no oil aboard: seconds, and how high. */
export const HOP = { seconds: 0.5, high: 0.32 } as const;

export interface KitCrate {
  piece: KitPiece;
  /** Where it stands (world units: its foot). */
  x: number;
  y: number;
  z: number;
  /** Seconds into its hop (a click on her with no oil aboard), or null. */
  hop: number | null;
  /** Seconds since it was bought (a settler carries it aboard), or null: it stands on the pier. */
  carried: number | null;
}

const shows = new WeakMap<LifeStage, SeaShow>();

export function useSea(stage: LifeStage, show: SeaShow | null): void {
  if (show) shows.set(stage, show);
  else shows.delete(stage);
}

export function seaOf(stage: LifeStage): SeaShow | null {
  return shows.get(stage) ?? null;
}
