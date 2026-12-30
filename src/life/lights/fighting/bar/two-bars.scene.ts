// `?empire=new&ready=two-bars` (Fighting 24): two foes at once. Her frigate at sea with two kraken spears aboard, a kraken
// rising round her and a Red Sails pair coming at her: the kraken has the one bar at the top, each brig a small one over it.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { GEAR } from '@/empire/lights/sea/gear';
import shop from '../../sea/shop/shop.rules';
import { layPairAhead } from '../foes/red-pair/red-pair.scene';
import { fleetAtSea } from '../kraken/kraken-fleet.scene';

export default defineScene({
  id: 'two-bars',
  name: 'The health bar: two foes',
  sees: 'At the helm of her frigate, a kraken risen round her and two Red Sails brigs coming at her. The kraken has the one bar at the top; each brig has a small red bar over it. By her own bar, bottom middle: "F Kraken spear (2)".',
  from: 'launch',
  make(kit) {
    const r = fleetAtSea(kit, ['frigate', 'cog'], { hull: 1, guns: 1, sails: 0 });
    if (!r) return kit.look;
    kit.st.grant({ gold: GEAR.spear.unlock + GEAR.spear.price * 2 });
    const sh = contentOf(kit.st.e, shop);
    sh?.unlock('spear');
    for (let i = 0; i < 2; i++) sh?.buy('spear', r.ids[0] ?? 'first');
    kit.st.look();
    layPairAhead(kit, r.her, 24, [{ taken: 3 }, {}]);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
