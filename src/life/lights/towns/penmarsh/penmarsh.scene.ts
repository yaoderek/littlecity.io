// `?empire=new&ready=penmarsh` (World 21, part 2): her first boat sailing in to the second town, its islands round it.

import { defineScene } from '@/app/ready/scene';
import { sailIn } from '../sail-in';

export default defineScene({
  id: 'penmarsh',
  name: 'Sailing in to Penmarsh',
  sees: 'Her boat at the helm off Penmarsh by day: a white town round its own harbour, a tower on each head of the way in, the market hall with its clock at the back of the basin, thatched cottages among wheat up the hill and three windmills on the ridge; round it the marsh with its boardwalk, the orchard in rows, the old mill on its islet.',
  from: 'voyage',
  make: (kit) => sailIn(kit, 1),
  up: (lc) => void lc.sea?.takeHelm(),
});
