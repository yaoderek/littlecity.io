// `?empire=new&ready=longwatch` (World 26): off Longwatch's harbour, its wall over every hill in sight.

import { defineScene } from '@/app/ready/scene';
import { before } from '../scenes';

export default defineScene({
  id: 'longwatch',
  name: 'Sailing in to Longwatch',
  sees: 'Her boat at the helm off a little harbour under a gate: from it a great wall climbs away over a whole coast’s ridge both ways, tower after tower, pines on its slopes.',
  from: 'voyage',
  make: (kit) => before(kit, 'longwatch', [60, 100], [63, 60]),
  up: (lc) => void lc.sea?.takeHelm(),
});
