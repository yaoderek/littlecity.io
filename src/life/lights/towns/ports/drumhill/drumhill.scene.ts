// `?empire=new&ready=drumhill` (World 26): off Drumhill's harbour, its football ground in the hills behind.

import { defineScene } from '@/app/ready/scene';
import { before } from '../scenes';

export default defineScene({
  id: 'drumhill',
  name: 'Sailing in to Drumhill',
  sees: 'Her boat at the helm off a small harbour: a bridge leads over a river to a football ground cut into the hills, stands on three sides, and round it terrace over terrace of paddies with slate-roofed villages among them.',
  from: 'voyage',
  make: (kit) => before(kit, 'drumhill', [48, 88], [48, 40]),
  up: (lc) => void lc.sea?.takeHelm(),
});
