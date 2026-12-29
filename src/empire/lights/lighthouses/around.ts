// How near a wonder she lights it (Wonders 02). Owner: Lighthouses. Pure.
//
// A wonder's light hangs in the middle of it, and the find that stands for it is one column of water at its foot: from any
// other side, or at its own dock, nothing was offered. It is lit from anywhere close round the whole of it.

import { slotBox, slotOf, type WonderSlot } from '@/world/big/chart';
import { wonderSlotOf } from './goals';
import { GREAT } from './tuning';

/** Columns past a wonder's edge from which its light is hers to light. */
export const AROUND = 14;
/** (Fighting 52) The Great Lighthouse from this near its middle: past its outer wall, at the foot of the inner ring. */
export const AROUND_GREAT = 58;

/** The wonder a light is on, the Great Lighthouse too, or null: no wonder's light. */
export const slotOfLight = (id: string): WonderSlot | null => (id === GREAT.id ? (slotOf('great-lighthouse') ?? null) : wonderSlotOf(id));
/** The light on a wonder. */
export const lightOfSlot = (slot: string): string => (slot === 'great-lighthouse' ? GREAT.id : `wonder-${slot}`);

/** Columns from (x, z) to a wonder's edge (0: over it). */
export function fromEdge(s: Pick<WonderSlot, 'x' | 'z' | 'across'>, x: number, z: number): number {
  const [x0, z0, x1, z1] = slotBox(s);
  return Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
}

/** She lies close round the wonder this light is on. */
export function wonderAround(id: string, x: number, z: number): boolean {
  const s = slotOfLight(id);
  if (s && id === GREAT.id) return Math.hypot(x - s.x, z - s.z) <= AROUND_GREAT;
  return !!s && fromEdge(s, x, z) <= AROUND;
}
