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
/** (Sea 43) The Shop's sail dyes, in its order (src/empire/lights/sea/gear.ts `DYES`): ember, saffron, sea green, sky, plum, midnight. */
export const DYED: readonly ClothLook[] = [
  { cloth: '#dd6a55', emblem: '#fbf1dc', seam: '#a84a3c' },
  { cloth: '#f2c04e', emblem: '#fbf1dc', seam: '#c08f2e' },
  { cloth: '#5fb39a', emblem: '#fbf1dc', seam: '#3f8a75' },
  { cloth: '#7fb2dc', emblem: '#fbf1dc', seam: '#5585b0' },
  { cloth: '#a67bb8', emblem: '#fbf1dc', seam: '#7a558c' },
  { cloth: '#55596e', emblem: '#fbf1dc', seam: '#383b4c' },
];
/** By a spawn's `canvas`: 1 the stripes, 2 the ghost's, then the dyes. */
export const CANVASES: readonly (ClothLook | null)[] = [null, STRIPE_CLOTH, GHOST_CLOTH, ...DYED];
/** The canvas of a dye (0: her own). */
export const canvasOfDye = (dye: number): number => (dye > 0 ? 2 + dye : 0);

/** A livery with another canvas (its cloths in turn, up and down). */
export function onCanvas(liv: Livery, canvas = 0): Livery {
  const c = CANVASES[Math.round(canvas)];
  return c ? { ...liv, ...c, mark: 2 } : liv;
}
