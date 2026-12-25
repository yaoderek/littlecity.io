// (Sea 40) Her own ironclad: the Iron City's (./ironclad.ts: the ram, the armoured battery, two funnels, two masts with
// course and topsail) in her colours, built in her shipyard once the Iron City is hers. Owner: Sea. Never drawn in Free build.
//
//   hers      her blue and cream on the armour belt over bare iron, her red band on each funnel, her canvas and flags
//             (./empire/livery.ts `ironOfHers`)
//   longer    a tenth longer on the water than the Iron Fleet's (rig.ts `ironclad`), and drawn larger
//             (src/empire/voyage/sailing.ts IRONCLAD_SCALE): the biggest thing she owns
//
// Frame: afloat, +Z the bow.

import { definePart } from '@/gen/api';
import type { MeshBuilder } from '@/gen/mesh';
import { finishShip } from './empire/finish';
import { ironOfHers } from './empire/livery';
import { shipShape } from './hull';
import { itemLivery, wearItem } from './items';
import { drawIronclad, IRON_BANDS } from './ironclad';
import { IRON_LOOK, rigOf, type ShipRig } from './rig';

/** Her ironclad whole, as she sails (the slip's stages are cut from it: ./build-stages.ts). */
export function drawHerIronclad(b: MeshBuilder, rig: ShipRig, params?: Readonly<Record<string, number>>): void {
  const liv = itemLivery(ironOfHers(), params);
  drawIronclad(b, rig, liv, IRON_LOOK.ironclad);
  finishShip(b, shipShape(rig.spec), liv, IRON_BANDS, { anchor: [0.87, 0.3], strake: 0.055, stern: [rig.spec.rail(0) - 0.17, 4, 0.085], seams: false });
}

export default definePart({
  actor: 'ironclad',
  build(item, ctx) {
    const b = ctx.mesh();
    const rig = rigOf('ironclad', Math.abs(Math.round(item.params?.look ?? 0)));
    drawHerIronclad(b, rig, item.params);
    return { mesh: wearItem(b.build(), item.params, rig), animated: true };
  },
});
