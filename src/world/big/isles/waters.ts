// Which islands each water has (World 23), so she knows by looking how far she has come. Owner: World. Pure data.
//
// A water's list is gone through in order, so the islands beside each other are never the same thing; the first are what
// it is known for.

import { waterWarmth } from '@/core/warmth';
import { TREE_KIND } from '@/world/tree-kinds';
import type { IsleKind } from './isle';

/** The near sea's, by how far out (../empire-world.ts BANDS). */
export const NEAR_ISLES: Readonly<Record<string, readonly IsleKind[]>> = {
  // Home's own waters: green and gentle.
  wilds: ['pines', 'pasture', 'wood', 'marsh', 'ruin'],
  survivors: ['pasture', 'orchard', 'cay', 'wood', 'marsh'],
  // The Red Sails': dry, bare rock and dark cypresses.
  'red-sails': ['scrub', 'burnt', 'ruin', 'cay'],
  // The Iron Fleet's: pines and cliffs.
  'iron-fleet': ['pines', 'heath', 'burnt', 'marsh'],
  // The Grey Court's: heath and old stones.
  'grey-court': ['heath', 'ruin', 'marsh', 'pines'],
};
/** The near sea's islets, by the same. */
export const NEAR_ISLETS: Readonly<Record<string, readonly IsleKind[]>> = {
  wilds: ['stacks', 'cay', 'wood'],
  survivors: ['cay', 'stacks', 'wood'],
};

/** The `nth` kind of a water's list, or the next one on that no island already near is: two side by side are never the same thing. */
export function unlike(of: readonly IsleKind[], nth: number, x: number, z: number, made: readonly { kind: IsleKind; x: number; z: number }[]): IsleKind {
  for (let i = 0; i < of.length; i++) {
    const k = of[(nth + i) % of.length]!;
    if (!made.some((m) => m.kind === k && Math.hypot(m.x - x, m.z - z) < 60)) return k;
  }
  return of[nth % of.length]!;
}

/** Beyond it, by the chart's block as it lies: [row][column] (../chart.ts; the near sea's own is empty). */
export const FAR_ISLES: readonly (readonly (readonly IsleKind[])[])[] = [
  [['marsh', 'wood', 'ruin'], ['wood', 'pines', 'marsh', 'pasture'], ['pines', 'heath'], ['pines', 'heath', 'burnt']],
  [['cay', 'cay', 'marsh', 'orchard'], [], ['pasture', 'pines', 'ruin'], ['pines', 'burnt', 'heath']],
  [['cay', 'pasture', 'cay', 'orchard'], ['scrub', 'burnt', 'scrub'], ['cay', 'scrub', 'cay', 'ruin'], ['heath', 'pines', 'ruin']],
  [['burnt', 'scrub', 'heath'], ['orchard', 'scrub', 'ruin', 'pasture'], ['wood', 'cay'], ['heath', 'pines', 'ruin']],
];

/** What an islet too small for its water's list is: rock in cold water, a cay in warm. */
export const farIslet = (warmth: number): IsleKind => (warmth > 0.3 ? 'cay' : 'stacks');

/** The tree that grows at a column of the far sea's great lands (`h` its level), by its water: palms on the warm shores, cypresses in the dry south, pines in the north and up high. */
export function farTree(x: number, z: number, h: number): number {
  if (h >= 7) return TREE_KIND.pine;
  const w = waterWarmth(x, z), i = Math.floor(x / 256), j = Math.floor(z / 256);
  if (w < -0.45) return TREE_KIND.pine;
  if (w > 0.5 && h <= 2) return TREE_KIND.palm;
  if (j >= 2 && i <= 1) return (x * 7 + z * 13) % 5 < 3 ? TREE_KIND.cypress : TREE_KIND.round;
  return h >= 4 ? TREE_KIND.pine : (x * 5 + z * 11) % 7 < 4 ? TREE_KIND.grove : TREE_KIND.round;
}
