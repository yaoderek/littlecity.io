// The kraken spear, its prepared scene (Fighting 23): `?empire=new&ready=kraken-spear`. At the helm of her frigate out
// in the open sea by day, two kraken spears aboard, the kraken dealt at once round her: as its arms rise, by her own
// hull's bar it says "F Kraken spear (2)". F throws one: it flies from her bow on its line to its head, strikes, and the
// kraken goes down at once, its hoard afloat.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { GEAR } from '@/empire/lights/sea/gear';
import shop from '../../sea/shop/shop.rules';
import { fleetAtSea } from './kraken-fleet.scene';

/** Spears aboard her frigate. */
export const SPEAR_SCENE = { spears: 2 } as const;

export default defineScene({
  id: 'kraken-spear',
  name: 'The kraken spear',
  sees: 'At the helm of her frigate out at sea by day, two kraken spears on her foredeck: "Kraken!", its arms rise round her, its head off her bow, and by her own bar "F Kraken spear (2)". Press F: the spear flies from her bow on its line to its head, strikes in a burst of spray and ink, and the kraken goes down at once ("Speared! The kraken is driven off"), its hoard afloat.',
  from: 'launch',
  make(kit) {
    const r = fleetAtSea(kit, ['frigate'], { hull: 1, guns: 1, sails: 0 });
    if (!r) return kit.look;
    const id = r.ids[0];
    const { st } = kit;
    st.grant({ gold: GEAR.spear.unlock + GEAR.spear.price * SPEAR_SCENE.spears });
    const sh = contentOf(st.e, shop);
    sh?.unlock('spear');
    for (let i = 0; i < SPEAR_SCENE.spears; i++) sh?.buy('spear', id ?? 'first');
    st.look();
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
