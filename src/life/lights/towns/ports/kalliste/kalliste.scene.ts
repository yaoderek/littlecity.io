// `?empire=new&ready=kalliste` (World 26): sailing in to Kalliste through the gap in its rim.

import { defineScene } from '@/app/ready/scene';
import { before } from '../scenes';

export default defineScene({
  id: 'kalliste',
  name: 'Sailing in to Kalliste',
  sees: 'Her boat at the helm before the gap in a drowned crater’s rim: across the bay a cliff covered in white houses under blue domes, a stair zigzagging down to its quay; a lower harbour on the left arm, windmills on the right one.',
  from: 'voyage',
  make: (kit) => before(kit, 'kalliste', [42, 63], [38, 26]),
  up: (lc) => void lc.sea?.takeHelm(),
});
