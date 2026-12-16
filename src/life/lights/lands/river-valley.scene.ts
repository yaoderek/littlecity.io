// A river valley's scene (World 10b): `?empire=new&ready=river-valley`. Her ship at the helm off the Grey Court's west
// shore, her bow up the river that runs out of its valley there: low banks a level or two over the water, the valley's
// sides rising either hand, the snowy Court Tower beyond (./highlands.scene.ts `helmIn`).

import { defineScene } from '@/app/ready/scene';
import { helmIn } from './highlands.scene';

export default defineScene({
  id: 'river-valley',
  name: 'A river valley',
  sees: 'Her ship at the helm off the Grey Court, by day: a river running out of a green valley between rising hills, its low banks a level or two over the water, snow on the high tops beyond.',
  from: 'voyage',
  make: (kit) => helmIn(kit, 'river-valley', 826, 632, 870, 629) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
