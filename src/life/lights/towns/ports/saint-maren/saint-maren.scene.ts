// `?empire=new&ready=saint-maren` (World 26): off Saint Maren's quay, the abbey on its mount behind the fishers' roofs.

import { defineScene } from '@/app/ready/scene';
import { before } from '../scenes';

export default defineScene({
  id: 'saint-maren',
  name: 'Sailing in to Saint Maren',
  sees: 'Her boat at the helm off a fishers’ quay of slate roofs: behind it a causeway runs over the sands to an abbey on its mount, one spire over everything, banks of sand in rings round it as the tide goes out.',
  from: 'voyage',
  make: (kit) => before(kit, 'saint-maren', [48, 92], [48, 40]),
  up: (lc) => void lc.sea?.takeHelm(),
});
