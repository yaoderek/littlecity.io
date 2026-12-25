// `?empire=new&ready=mortar-fleet`: the mortar against ships under way. Her galleon at the helm, a mortar loaded, a Grey
// Court patrol of four sailing close together 27 columns off her bow. WRITTEN: her galleon, the gold, the patrol.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { GEAR } from '@/empire/lights/sea/gear';
import { directionOf } from '@/empire/voyage/sailing';
import { helmScene, layPatrol } from '@/life/lights/fighting/foes/grey-navy/grey-patrol.scene';
import { seaSpot } from '@/life/lights/sea/scenes';
import shop from '../shop/shop.rules';

export default defineScene({
  id: 'mortar-fleet',
  name: 'The mortar against ships',
  sees: 'At the helm of her galleon, a mortar loaded, four Grey Court ships close together ahead; C, then a click lobs the shell, and every ship in the red circle is badly hurt.',
  from: 'launch',
  make(kit) {
    const at = seaSpot(kit.st, kit.seed, 20, 'out', 26);
    if (!at) return kit.look;
    const [fx, fz] = directionOf(at.heading);
    const r = helmScene(kit, 'mortar-fleet', ['galleon', 'cog'], at, { x: at.x + fx * 20, z: at.z + fz * 20 }, { hull: 2, guns: 2, sails: 2 });
    if (!r) return kit.look;
    const her = ((kit.st.e.snapshot() as { ships?: { id: number }[] }).ships ?? [])[0]?.id;
    if (her !== undefined) {
      kit.st.grant({ gold: GEAR.mortar.unlock + GEAR.mortar.price });
      const sh = contentOf(kit.st.e, shop);
      sh?.unlock('mortar');
      sh?.buy('mortar', her);
    }
    layPatrol(kit, r.her, [
      { kind: 'frigate', across: 3, along: 0 },
      { kind: 'frigate', across: -3, along: 0 },
      { kind: 'frigate', across: 3, along: 7 },
      { kind: 'line', across: -3, along: 7 },
    ], 27);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
