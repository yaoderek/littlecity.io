// `?empire=new&ready=haverstock` (World 21; Derek, 2026-12-26: "make the towns like Haverstock area look better"): her
// first boat sailing in to the first town from home's side, its front before her, the islands round it seen.

import { defineScene } from '@/app/ready/scene';
import { sailIn } from '../sail-in';

export default defineScene({
  id: 'haverstock',
  name: 'Sailing in to Haverstock',
  sees: 'Her boat at the helm off Haverstock by day: a stone quay and a row of tall houses under red roofs, a street up to the square and its church with the spire highest of all, the lighthouse on its rock, and the town’s own islands round it.',
  from: 'voyage',
  make: (kit) => sailIn(kit, 0),
  up: (lc) => void lc.sea?.takeHelm(),
});
