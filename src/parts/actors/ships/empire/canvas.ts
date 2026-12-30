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
/** (Neighbours 10) A survivor town's own cloth, in the order of its colours (src/parts/lights/towns.ts `TOWN_COLOURS`): each its colour striped with cream, brighter than its flag: a sail is seen from above and half in shade. */
export const TOWN_CLOTHS: readonly ClothLook[] = [
  { cloth: '#3f7fc0', emblem: '#fbf1dc', seam: '#24486c' },
  { cloth: '#c4452f', emblem: '#f2c04e', seam: '#6c2d24' },
  { cloth: '#8f5fc0', emblem: '#fbf1dc', seam: '#53386c' },
  { cloth: '#33a08c', emblem: '#fbf1dc', seam: '#245f55' },
  { cloth: '#e09a2c', emblem: '#fbf1dc', seam: '#785320' },
  { cloth: '#4d6fa3', emblem: '#f2c04e', seam: '#2e3c52' },
];
/** (Sea 50) The patched sails out of a wreck: sun-bleached rust and old blue, cloth by cloth, their seams dark. */
export const PATCHED_CLOTH: ClothLook = { cloth: '#d98a5e', emblem: '#6f93ad', seam: '#5d4238' };
/** (Sea 54) The dragon sails a trader sells: deep red and gold, cloth by cloth. */
export const DRAGON_CLOTH: ClothLook = { cloth: '#c23b33', emblem: '#f2c04a', seam: '#7c231f' };
/** (World 26) Kalliste's blue sails: the blue of its domes, white seams. */
export const BLUE_CLOTH: ClothLook = { cloth: '#2f62c9', emblem: '#ffffff', seam: '#1c3a80' };
/** By a spawn's `canvas`: 1 the stripes, 2 the ghost's, then the dyes, then the towns', the patched, (Sea 54) the dragon's, (World 26) the blue last. */
export const CANVASES: readonly (ClothLook | null)[] = [null, STRIPE_CLOTH, GHOST_CLOTH, ...DYED, ...TOWN_CLOTHS, PATCHED_CLOTH, DRAGON_CLOTH, BLUE_CLOTH];
/** The canvas of a town, by its seed (as its banner's own colour is picked). */
export const canvasOfTown = (seed: number): number => 3 + DYED.length + (Math.abs(seed) % TOWN_CLOTHS.length);
/** The canvas of a dye (0: her own; one past the last: the patched sails, two: the dragon's, three: the blue). */
export const canvasOfDye = (dye: number): number => (dye > DYED.length ? CANVASES.length - 3 + Math.min(2, dye - DYED.length - 1) : dye > 0 ? 2 + dye : 0);

/** A livery with another canvas (its cloths in turn, up and down). */
export function onCanvas(liv: Livery, canvas = 0): Livery {
  const c = CANVASES[Math.round(canvas)];
  return c ? { ...liv, ...c, mark: 2 } : liv;
}
