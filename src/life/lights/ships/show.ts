// What the town's life needs to draw the player's ships (CONTRACTS Stage 4). Owner: Ships.
//
// The shell gives it with `useShips(stage, show)` (./start.ts); ./fleet.system.ts draws from it. Free build and
// every scenario never have one, so nothing of the player's ships is drawn there (the base yard builds by itself).

import type { LifeStage } from '@/life/api';
import type { Landing } from '../towns/landing';
import type { Director } from './director';
import type { PieceYardDrawn } from './piece-geo';

/** Where a boat at the helm is (the voyage's boat: columns, heading in degrees as the helm's, way; throttle −1 … 1). */
export interface HelmBoat {
  x: number;
  z: number;
  heading: number;
  speed: number;
  throttle: number;
}

export interface ShipsShow {
  /** The rules' ships and the yard's hand-overs (refreshed by the shell once a frame). */
  director: Director;
  /** A survivor town's pier, where a ship on its route lies (columns), or null (not a town of the world). */
  berthOf(town: string): { x: number; z: number } | null;
  /** The player's quay her crates come ashore at (the towns' trader's landing), or null: none she can reach. */
  quay(): Landing | null;
  /** A way over open water from one column to another (x + z × size), or null. */
  way(from: number, to: number): number[] | null;
  /** Open water at this column. */
  open(x: number, z: number): boolean;
  /** The map's size in columns. */
  size: number;
  /** In the player's light (a ship lies where she is seen, never out in the mist). */
  lit(x: number, z: number): boolean;
  /** The player's ships lying idle where the shell last saved them ('yard' off its yard, 'quay' at the quay). */
  lying: Record<number, 'yard' | 'quay'>;
  /** (Sea 47) Exactly where each lay idle, and whether at a pier's berth: she lies there again as the save opens, whoever came in after her. */
  places?: Record<number, { x: number; z: number; yaw: number; berth: boolean }>;
  /** (Home 18) A ship opened under way on her route, this far along it (0 … 1): a scene's, taken once she is drawn there. */
  under?: Record<number, number>;
  /** (Sea 47) Takes a ship's helm from the town's map (false: not now). */
  helm?(ship: 'first' | number): boolean;
  /** Where an idle ship now lies changed: kept with the empire. */
  keep(): void;
  /** The player's shipyards of four pieces (Sea order 06): drawn, built on and launched from by ./yard.system.ts. */
  pieceYards(): readonly PieceYardDrawn[];
}

const shows = new WeakMap<LifeStage, ShipsShow>();

export function useShips(stage: LifeStage, show: ShipsShow | null): void {
  if (show) shows.set(stage, show);
  else shows.delete(stage);
}

export function shipsOf(stage: LifeStage): ShipsShow | null {
  return shows.get(stage) ?? null;
}
