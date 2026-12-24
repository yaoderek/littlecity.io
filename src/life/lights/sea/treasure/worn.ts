// What the treasure maps gave her, asked by the ships' drawings (Sea 42): the ship she steers wears it. Owner: Sea.

import { contentOf } from '@/empire/lights/shared/content';
import { craftUpKey, shipKey } from '@/empire/lights/sea/upgrades';
import type { LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { canvasOfDye } from '@/parts/actors/ships/empire/canvas';
import { seaOf } from '../show';
import shop from '../shop/shop.rules';
import { huntOf } from './hunt';
import type { Keepsake } from './maps';
import treasure from './treasure.rules';

const NONE: readonly Keepsake[] = [];
const steered = (stage: LifeStage, ship: 'first' | number): boolean => craftUpKey(seaOf(stage)?.voyage.craft) === shipKey(ship);

/** The things this ship of hers wears (the ones put away left out); none but on the ship she steers. */
export function wornBy(stage: LifeStage, e: object, ship: 'first' | number): readonly Keepsake[] {
  const t = contentOf(e, treasure);
  if (!t || t.dug.length === 0 || !steered(stage, ship)) return NONE;
  // (Held up over its chest, it is not on her yet.)
  const held = huntOf(stage).held;
  return held ? t.worn().filter((k) => k !== held) : t.worn();
}

/** The canvas this ship of hers is under: 0 her own, 1 the stripes, 2 the ghost's, then (Sea 43) the Shop's dyes (src/parts/actors/ships/empire/canvas.ts). */
export function canvasOn(stage: LifeStage, ship: 'first' | number): number {
  const e = empireOf(stage);
  if (!e) return 0;
  const worn = wornBy(stage, e, ship);
  return worn.includes('stripes') ? 1 : worn.includes('ghost') ? 2 : canvasOfDye(contentOf(e, shop)?.look(ship).dye ?? 0);
}
