// The Great Lighthouse's prepared scene (World 04): `?empire=new&ready=great-lighthouse` (and `&at=dusk`).
// Chapter 3 (from the voyage's scene), her ship lying off the Great Lighthouse in the far sea, on the side
// toward home, her bow to it, the helm taken; the mist cleared round it and its water lit (WRITTEN:
// ./world-tree.scene.ts `offWonder`). Its light is dark and sleeps: its tag says it lights only when every other
// light burns.

import { defineScene } from '@/app/ready/scene';
import { offWonder } from './world-tree.scene';

export default defineScene({
  id: 'great-lighthouse',
  name: 'The Great Lighthouse',
  sees: 'Her ship off the Great Lighthouse in the far sea, at the helm, by day: a mountain of rock with a city climbing its terraces, and out of it a tower in four drums of arcades, the lighthouse on top at the very top of the sky, its light dark until every other light burns.',
  from: 'voyage',
  make: (kit) => offWonder(kit, 'great-lighthouse', 56) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
