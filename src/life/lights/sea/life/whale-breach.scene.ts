// A whale's breach (Life 01): `?empire=new&ready=whale-breach`. The deep's scene (./deep-whale.scene.ts), but the
// whale that rises at once breaches: up out of the deep nearly upright, over onto its side, down in a great ring,
// and its blow after. (In play one whale in three or so breaches, never the first.)

import { defineScene } from '@/app/ready/scene';
import { helmIn } from '@/life/lights/lands/highlands.scene';
import { sealifeSoon } from './sealife.show';

export default defineScene({
  id: 'whale-breach',
  name: 'A whale breaching',
  sees: 'At the helm in deep blue water: a whale rises clear of the sea well off her bow, rolls over onto its side and falls back in a great ring, and blows.',
  from: 'voyage',
  make: (kit) => helmIn(kit, 'whale-breach', 150, 250, 300, 250) ?? kit.look,
  up: (lc) => {
    lc.sea?.takeHelm();
    sealifeSoon('breach');
  },
});
