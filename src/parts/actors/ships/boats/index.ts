// The Boatyard's boats as drawn (Sea 43): one folder a boat. Owner: Sea.
import { definePart, type Part } from '@/gen/api';
import type { ColorInput } from '@/gen/mesh';
import { livery, type Livery } from '../empire/livery';
import { EMPIRE_STYLE } from '../empire/style';
import { rigOf } from '../rig';
import { carrier } from './carrier/carrier';
import { catamaran, CATAMARAN_STRIPES } from './catamaran/catamaran';
import type { BoatDrawing } from './define';
import { explorer } from './explorer/explorer';
import { firecracker, FIRECRACKER_STRIPES } from './firecracker/firecracker';
import { fireship } from './fireship/fireship';
import { salvager } from './salvager/salvager';
import { sloop } from './sloop/sloop';
import { smack } from './smack/smack';
import { steamer } from './steamer/steamer';
import { submersible } from './submersible/submersible';
import { towboat } from './towboat/towboat';
import { whaler } from './whaler/whaler';

export const BOAT_HULLS = ['sloop', 'smack', 'catamaran', 'whaler', 'explorer', 'steamer', 'towboat', 'salvager', 'fireship', 'submersible', 'firecracker', 'carrier'] as const;
export type BoatHull = (typeof BOAT_HULLS)[number];
export const BOATS_DRAWN: Readonly<Record<BoatHull, BoatDrawing>> = { sloop, smack, catamaran, whaler, explorer, steamer, towboat, salvager, fireship, submersible, firecracker, carrier };
export const isBoatHull = (kind: string): kind is BoatHull => (BOAT_HULLS as readonly string[]).includes(kind);

/** Her mainsail's cloths from the foot up, where she has stripes of her own. */
export const BOAT_STRIPES: Partial<Record<BoatHull, readonly ColorInput[]>> = { catamaran: CATAMARAN_STRIPES, firecracker: FIRECRACKER_STRIPES };

/** Her paint: her own over the Empire's. */
export const boatLivery = (kind: BoatHull): Livery => BOATS_DRAWN[kind].livery(livery(EMPIRE_STYLE.hers));

/** The part of one boat (./<boat>/<boat>.part.ts). */
export function boatPart(kind: BoatHull): Part {
  return definePart({
    actor: kind,
    build(item, ctx) {
      const b = ctx.mesh();
      BOATS_DRAWN[kind].draw(b, rigOf(kind, Math.abs(Math.round(item.params?.look ?? 0))), boatLivery(kind));
      return { mesh: b.build(), animated: true };
    },
  });
}
