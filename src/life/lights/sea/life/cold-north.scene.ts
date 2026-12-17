// The cold north's scene (Life 01): `?empire=new&ready=cold-north`. Her ship at the helm in the Crag Sound (World 10's
// cold water under the Highlands): ice floes turning on the dark water, pushed aside by her bow, and
// the Free game's gulls wheeling by the shore and sitting on the water.

import { defineScene } from '@/app/ready/scene';
import { helmIn } from '@/life/lights/lands/highlands.scene';

export default defineScene({
  id: 'cold-north',
  name: 'The cold north',
  sees: 'At the helm in the cold Crag Sound: ice floes afloat round her, turning and bobbing, pushed aside by her bow; gulls wheeling over the shore and sitting on the water.',
  from: 'voyage',
  make: (kit) => helmIn(kit, 'cold-north', 768, 138, 774, 60) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
