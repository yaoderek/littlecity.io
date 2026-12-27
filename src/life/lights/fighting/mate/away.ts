// A fight that goes on without her at the helm, as the town, the map and the bars see it (Fighting 32). Owner: Fighting.
// Read from the rules by ./away.show.ts, a few times a second; drawn by src/ui/lights/fight-mark.ts and ../bar/bar.show.ts.

import type { LifeStage } from '@/life/api';
import type { FleetShip } from '../fleet/fleet.rules';

export interface AwayShip {
  key: string;
  /** What is left of her hull, 0..1. */
  share: number;
  sunk: boolean;
}

export interface Away {
  /** The ship that leads it: the mark points at her, and her helm is the one taken. */
  lead: FleetShip;
  /** (Home 41) "The Gull is in a fight": the mark's own words. */
  words: string;
  x: number;
  z: number;
  /** Her ships in it, the leading one first; one sunk in it stays, sunk. */
  ships: readonly AwayShip[];
  /** Takes the leading ship's helm where she is. */
  take(): void;
}

/** This much of a hull and less is badly hurt. */
export const BADLY = 1 / 3;

const now = new WeakMap<LifeStage, Away>();
export function setAway(stage: LifeStage, a: Away | null): void {
  if (a) now.set(stage, a);
  else now.delete(stage);
}
/** The fight going on without her, or null (no fight, or she is at a helm). */
export const awayOf = (stage: LifeStage): Away | null => now.get(stage) ?? null;
