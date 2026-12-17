// The cold north's scene (Life 01): `?empire=new&ready=cold-north`. Her ship at the helm in the Crag Sound (World 10's
// cold water under the Highlands): ice floes turning on the dark water, seals on the low rocks, puffins on the cliffs
// and flying low over the water, gulls wheeling by the shore, goats on the high ground.

import { defineScene } from '@/app/ready/scene';
import { helmIn } from '@/life/lights/lands/highlands.scene';

export default defineScene({
  id: 'cold-north',
  name: 'The cold north',
  sees: 'At the helm in the cold Crag Sound: ice floes afloat round her, seals lying on the low rocks, puffins on the cliffs and flying low, gulls over the shore, goats on the heights.',
  from: 'voyage',
  make: (kit) => helmIn(kit, 'cold-north', 768, 138, 774, 60) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
