// `?empire=new&ready=marmora` (World 26): before Marmora's harbour, the great arena over its roofs.

import { defineScene } from '@/app/ready/scene';
import { before } from '../scenes';

export default defineScene({
  id: 'marmora',
  name: 'Sailing in to Marmora',
  sees: 'Her boat at the helm before a harbour between two moles, a light at the end of one: behind it a street of columns, a vast marble arena, orange roofs row over row up the hill, and a temple on its crown.',
  from: 'voyage',
  make: (kit) => before(kit, 'marmora', [48, 93], [48, 40]),
  up: (lc) => void lc.sea?.takeHelm(),
});
