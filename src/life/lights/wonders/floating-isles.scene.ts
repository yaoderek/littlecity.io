// The Floating Isles' prepared scene (World 04): `?empire=new&ready=floating-isles` (and `&at=dusk`). Chapter 3
// (from the voyage's scene), her ship lying off the Floating Isles in the far sea, on the side toward home, her
// bow to them, the helm taken; the mist cleared round them and their water lit (WRITTEN: ./world-tree.scene.ts
// `offWonder`).

import { defineScene } from '@/app/ready/scene';
import { offWonder } from './world-tree.scene';

export default defineScene({
  id: 'floating-isles',
  name: 'The Floating Isles',
  sees: 'Her ship off the Floating Isles in the far sea, at the helm, by day: six islands of rock hanging in the air at six heights, each held to the sea by a chain, a village on every one, rope bridges sagging between them, waterfalls pouring off their edges into the sea and the lighthouse on the highest.',
  from: 'voyage',
  make: (kit) => offWonder(kit, 'floating-isles', 44) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
