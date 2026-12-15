// The Sky Village's prepared scene (World 03): `?empire=new&ready=sky-village` (and `&at=dusk`). Chapter 3
// (from the voyage's scene), her ship lying off the Sky Village in the middle sea, on the side toward home,
// her bow to it, the helm taken; the mist cleared round it and its water lit (WRITTEN: ./world-tree.scene.ts
// `offWonder`).

import { defineScene } from '@/app/ready/scene';
import { offWonder } from './world-tree.scene';

export default defineScene({
  id: 'sky-village',
  name: 'The Sky Village',
  sees: 'Her ship off the Sky Village in the middle sea, at the helm, by day: houses on slabs at the tops of tall pillars out of the sea, climbing in rings to the middle, joined by arch bridges, and the light on the highest pillar.',
  from: 'voyage',
  make: (kit) => offWonder(kit, 'sky-village', 46) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
