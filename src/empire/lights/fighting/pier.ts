// Her own pier (Fighting, order 02c): the one answer to "does she lie at her home pier", for the gun's fitting
// (src/life/lights/sea/acts/gun.rules.ts `fit`) and the duel's mending (src/life/lights/fighting/duel `mendHull`),
// and for the shell's tags that offer them. Pure.
//
// The rules do not see the sea: whoever offers the fitting or the mending says where the ship lies (`Lying`): her
// place, whether a helm is hers or she is still under way (coming in to a mooring, launching, relighting), and
// her own berth as the game has it (the first boat's `voyage.berth`, a shipyard ship's berth at the pier). She is
// at her pier when she lies still within PIER.reach of that berth: she comes in to lie on it exactly.

/** Where one of her ships lies, as the shell sees it. */
export interface Lying {
  x: number;
  z: number;
  /** A helm is hers now. */
  helm: boolean;
  /** Still under way to where she will lie (coming in to a mooring, launching, relighting). */
  moving?: boolean;
  /** Her own berth at the home pier. */
  berth: { x: number; z: number };
}

export const PIER = {
  /** Columns from her berth within which she lies at her pier (she comes in to lie on it). */
  reach: 0.5,
} as const;

/** Why she is not at her own pier: at a helm, or away from it (or under way, or nobody said). */
export type PierWhy = 'helm' | 'away';

/** Null: she lies at her own pier. Else why not. */
export function offPier(l: Lying | null | undefined): PierWhy | null {
  if (!l || typeof l !== 'object') return 'away';
  if (l.helm) return 'helm';
  if (l.moving || !l.berth || ![l.x, l.z, l.berth.x, l.berth.z].every(Number.isFinite)) return 'away';
  return Math.hypot(l.x - l.berth.x, l.z - l.berth.z) <= PIER.reach ? null : 'away';
}
