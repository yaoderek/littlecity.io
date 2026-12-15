// The Star Fortress's prepared scene (World 05): `?empire=new&ready=star-fortress` (and `&at=dusk`). Chapter 3
// (from the voyage's scene), her ship lying off the Red Sails' Star Fortress in the far sea, on the side toward
// home, her bow to it, off its sea gate, the helm taken; the mist cleared round it and its water lit (WRITTEN: ./world-tree.scene.ts
// `offWonder`). Nothing is fought for here: its guns are `?ready=star-fortress-guns`.

import { defineScene } from '@/app/ready/scene';
import { offWonder } from './world-tree.scene';

export default defineScene({
  id: 'star-fortress',
  name: 'The Star Fortress',
  sees: 'Her ship off the Star Fortress in the far sea, at the helm, by day: the sea gate dead ahead, a star of five bastions straight out of the sea, grassed ramparts with trees on them, a turret and three cannons on every point, a town of red and orange roofs inside, a round keep of three drums in the middle with the light on top, and a harbour inside the walls under a sea gate.',
  from: 'voyage',
  make: (kit) => offWonder(kit, 'star-fortress', 40, 227) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
