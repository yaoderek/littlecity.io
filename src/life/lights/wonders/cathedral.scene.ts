// The Drowned Cathedral's prepared scene (World 01): `?empire=new&ready=cathedral` (and `&at=dusk`). Chapter 3
// (from the voyage's scene), her ship lying off the Drowned Cathedral in the middle sea, on the side toward home,
// her bow to it, the helm taken; the mist cleared round it and its water lit (WRITTEN: ./world-tree.scene.ts
// `offWonder`).

import { defineScene } from '@/app/ready/scene';
import { offWonder } from './world-tree.scene';

export default defineScene({
  id: 'cathedral',
  name: 'The Drowned Cathedral',
  sees: 'Her ship off the Drowned Cathedral in the middle sea, at the helm, by day: spires and a rose window out of the sea, the sea for its floor, its light in the tallest spire.',
  from: 'voyage',
  make: (kit) => offWonder(kit, 'cathedral', 40) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
