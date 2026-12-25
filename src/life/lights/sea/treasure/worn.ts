// What the treasure maps gave her, asked by the ships' drawings (Sea 42). Owner: Sea. (Sea 45) It is the item of the ship's one slot:
// each of her ships wears its own (src/empire/lights/sea/items).

import { TREASURE_ITEMS } from '@/empire/lights/sea/items/treasures';
import { contentOf } from '@/empire/lights/shared/content';
import type { LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import gifts from '@/life/lights/fighting/wonder-gifts/wonder-gifts.rules';
import { canvasOfDye } from '@/parts/actors/ships/empire/canvas';
import shop from '../shop/shop.rules';
import { huntOf } from './hunt';
import type { Keepsake } from './maps';

const NONE: readonly Keepsake[] = [];
/** (One list a thing: asked every frame.) */
const ONE = Object.fromEntries(Object.keys(TREASURE_ITEMS).map((k) => [k, [k as Keepsake]])) as unknown as Record<string, readonly Keepsake[]>;

/** The treasure this ship of hers wears (none, or one). */
export function wornBy(stage: LifeStage, e: object, ship: 'first' | number): readonly Keepsake[] {
  const id = contentOf(e, gifts)?.worn(ship);
  // (On its way to her from over its chest, it is not on her yet.)
  return id && huntOf(stage).held !== id ? (ONE[id] ?? NONE) : NONE;
}

/** The canvas this ship of hers is under: 0 her own, 1 the stripes, 2 the ghost's, then (Sea 43) the Shop's dyes (src/parts/actors/ships/empire/canvas.ts). */
export function canvasOn(stage: LifeStage, ship: 'first' | number): number {
  const e = empireOf(stage);
  if (!e) return 0;
  const worn = wornBy(stage, e, ship);
  return worn.includes('stripes') ? 1 : worn.includes('ghost') ? 2 : canvasOfDye(contentOf(e, shop)?.look(ship).dye ?? 0);
}
