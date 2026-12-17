// `?empire=new&ready=mortar` (Sea 29): the mortar before an enemy's guns. Her galleon at the helm by day, two cogs
// astern, 24 columns off the Needle's lookout tower high on the tallest stack (the towers' own scene: ../../fighting/
// towers/off-tower.scene.ts), a mortar unlocked and fitted to her (the Shop's own calls, its gold granted) and loaded.
// The big red circle shows where her view looks; a right click or R lobs the shell onto the tower.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { GEAR } from '@/empire/lights/sea/gear';
import { offTower } from '../../fighting/towers/off-tower.scene';
import shop from '../shop/shop.rules';

export default defineScene({
  id: 'mortar',
  name: 'The mortar before an enemy tower',
  sees: 'At the helm of her galleon by day, a Red Sails lookout tower high on a stack 24 columns off her bow, a mortar fitted on her deck and loaded: its big red circle where her view looks; right-click or R lobs the shell, and a small nuke breaks the tower.',
  from: 'voyage',
  make(kit) {
    const look = offTower(kit) ?? kit.look;
    const { st } = kit;
    const galleon = [...st.e.ships()].sort((a, b) => b.id - a.id).find((s) => s.kind === 'galleon');
    if (galleon) {
      st.grant({ gold: GEAR.mortar.unlock + GEAR.mortar.price });
      const sh = contentOf(st.e, shop);
      sh?.unlock('mortar');
      sh?.buy('mortar', galleon.id);
    }
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
