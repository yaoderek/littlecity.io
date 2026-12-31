// Lit water (the Sea's core, 2026-12-13), pure. Owner: Sea.
//
//   lit water   the sea within LIT_WATER columns of the home pier, of every lit lighthouse or relit beacon, or
//               within its own reach of a sea light (the lightship, a bell buoy): calm and bright
//   dark        `darkAt`: columns from the nearest lit water, 0 inside it
//   (Home 45: her lamp's reach, the rough patches of squalls and what they did to her are gone.)

import { hyp } from '@/core/hyp';
import { CRAFT, LIT_WATER, type CraftKind } from './tuning';

/** A source of lit water: its middle, and how far its light lies on the sea (LIT_WATER unless said). */
export interface SeaLight {
  id: string;
  x: number;
  z: number;
  reach: number;
}

/** Columns from the nearest lit water at a point: 0 inside it. With no light at all, everything is far. */
export function darkAt(sources: readonly { x: number; z: number; reach?: number }[], x: number, z: number): number {
  let best = Infinity;
  for (const l of sources) best = Math.min(best, Math.max(0, hyp(x - l.x, z - l.z) - (l.reach ?? LIT_WATER)));
  return best;
}

/** Speed and turn at the helm by kind. */
export function craftOf(kind: CraftKind): { top: number; turn: number } {
  return CRAFT[kind];
}
