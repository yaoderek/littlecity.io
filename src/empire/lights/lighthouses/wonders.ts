// The wonders' lights (Slice 01c, "the wonders' lights to win"). Owner: Lighthouses.
//
// Each built wonder of the chart has a light (the world's `wonder-<id>`, src/world/big/lighthouses.ts
// `wonderLights`): dark until she comes up beside its foot and lights it with E for gold, as any lighthouse of the
// chain. They stand outside the chase (never the next, never the far one, never counted before the Great one).
// The price grows outward on the chart: so much gold a column from the fire. Lit, its light clears the whole wonder
// from its foot. A guarded wonder is held by the chain's own guarded rule: the content that puts guns on it claims
// its number (`ctx.claimLighthouse({ n, ready })`, WONDER_N on in the chart's order) and `ready` says when they are
// down.

import { slotOf } from '@/world/big/chart';

export const WONDER_LIGHT = {
  /** Gold a column of the way from the fire to its foot (to the nearest 100): about 2,900 for the nearest. */
  gold: 12,
  /** Its light's reach, in the wonder's own width: from its foot it clears to the far side. */
  reach: 1.25,
} as const;

/** The wonder of a light's id (`wonder-<slot id>`), or null if it is no wonder's. */
export function wonderSlotOf(id: string): { id: string; across: number } | null {
  if (!id.startsWith('wonder-')) return null;
  const s = slotOf(id.slice(7));
  return s ? { id: s.id, across: s.across } : null;
}

/** What lighting a wonder's light costs: so much a column from the fire, to the nearest 100. */
export function wonderGold(at: { x: number; z: number }, fire: { x: number; z: number }): number {
  return Math.max(100, Math.round((Math.hypot(at.x - fire.x, at.z - fire.z) * WONDER_LIGHT.gold) / 100) * 100);
}

/** A wonder's light's reach (columns), from its foot: the whole wonder. */
export function wonderReach(id: string): number | null {
  const w = wonderSlotOf(id);
  return w ? Math.ceil(w.across * WONDER_LIGHT.reach) : null;
}
