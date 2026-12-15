// The Upside-Down City's prepared scene (World 03): `?empire=new&ready=upside-down` (and `&at=dusk`). Chapter 3
// (from the voyage's scene), her ship lying off the Upside-Down City in the middle sea, on the side toward home,
// her bow to it, the helm taken; the mist cleared round it and its water lit (WRITTEN: ./world-tree.scene.ts
// `offWonder`).

import { defineScene } from '@/app/ready/scene';
import { offWonder } from './world-tree.scene';

export default defineScene({
  id: 'upside-down',
  name: 'The Upside-Down City',
  sees: 'Her ship off the Upside-Down City in the middle sea, at the helm, by day: a stone stalk on a crag, a city on a pyramid stood on its point, a second city balanced on the first, and the light at the top of the stalk.',
  from: 'voyage',
  make: (kit) => offWonder(kit, 'upside-down', 44) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
