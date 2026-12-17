// `?empire=new&ready=fire-shot` (Sea 29): fire shot at work. Her reticle's scene (../../fighting/blast/reticle.scene.ts:
// her first boat at the helm on lit water, her gun fitted, a burnt hulk off her bow), fire shot bought from the Shop and
// fitted to her (its gold granted), and one ball fired onto the hulk as the page comes up: the hit, and the hulk burns,
// flames licking off its deck and a thread of smoke, a hit more every few seconds while it burns.

import { defineScene } from '@/app/ready/scene';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { GEAR } from '@/empire/lights/sea/gear';
import gun from '../acts/gun.rules';
import reticle from '../../fighting/blast/reticle.scene';
import shop from './shop.rules';

export default defineScene({
  id: 'fire-shot',
  name: 'Fire shot: the hulk burns',
  sees: 'Her first boat at the helm, fire shot fitted, a burnt hulk off her bow; a ball strikes it as the page comes up and it burns: flames off its deck, a thread of smoke, a hit more every three seconds.',
  from: 'voyage',
  make(kit) {
    const look = reticle.make(kit);
    kit.st.grant({ gold: GEAR.fire.unlock + GEAR.fire.price });
    const sh = contentOf(kit.st.e, shop);
    sh?.unlock('fire');
    sh?.buy('fire', 'first');
    return look;
  },
  up(lc) {
    lc.sea?.takeHelm();
    const fire = (n: number): void => {
      const e = (lc as unknown as { lights?: Empire | null }).lights;
      const g = e ? contentOf(e, gun) : null;
      const b = lc.sea?.boat();
      const hulk = g?.foes().find((f) => f.owner === 'hulk');
      if (g && b && hulk) {
        g.her({ x: b.x, z: b.z, heading: 0, craft: { kind: 'first', ship: null } });
        if (g.fireAt({ x: hulk.x, z: hulk.z })) return;
      }
      if (n > 0) setTimeout(() => fire(n - 1), 500);
    };
    setTimeout(() => fire(12), 2500);
  },
});
