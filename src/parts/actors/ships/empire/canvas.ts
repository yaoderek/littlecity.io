// (Sea 42) The two canvases a treasure map may lead to, set on any ship of hers in place of her own: cloth and mark alone,
// her paint stays. Owner: Sea. Spawned with `canvas` (0, or left out: the side's own); Free build never does.
//
//   stripes    a holiday's canvas: teal and cream, cloth by cloth
//   ghost      a lost ship's canvas: pale sea-green, thin as mist, its cloths two shades of nothing

import type { Livery } from './livery';

export interface ClothLook {
  cloth: string;
  emblem: string;
  seam: string;
}
export const STRIPE_CLOTH: ClothLook = { cloth: '#fbf1dc', emblem: '#1f9e97', seam: '#b7ae9c' };
export const GHOST_CLOTH: ClothLook = { cloth: '#d3f3e6', emblem: '#a9dfd0', seam: '#7fbcb0' };
/** By a spawn's `canvas`: 1 the stripes, 2 the ghost's. */
export const CANVASES: readonly (ClothLook | null)[] = [null, STRIPE_CLOTH, GHOST_CLOTH];

/** A livery with another canvas (its cloths in turn, up and down). */
export function onCanvas(liv: Livery, canvas = 0): Livery {
  const c = CANVASES[Math.round(canvas)];
  return c ? { ...liv, ...c, mark: 2 } : liv;
}
