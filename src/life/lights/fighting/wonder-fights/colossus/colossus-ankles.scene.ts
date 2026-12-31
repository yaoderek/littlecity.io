// `?empire=new&ready=colossus-ankles` (Fighting 25; Fighting 60: the posts are before it now): the Colossus's ankle chains. As the
// fight's scene (./colossus-fight.scene.ts), its wrist's chain broken, her cog out before its feet: the two posts its ankles are
// chained to stand in the open water between her and it.

import { defineScene } from '@/app/ready/scene';
import { atColossus } from './colossus-fight.scene';

export default defineScene({
  id: 'colossus-ankles',
  name: "The Colossus's ankle chains",
  sees: 'At the helm of her cog out before the Colossus, its ball gone. A chain runs from the front of each ankle, over the front of its headland, down to an iron post in the open water: fire at them. It wakes and comes at her with all it has: its hand out of the sky, a handful of stones torn off its headland, waves from its stamp.',
  from: 'voyage',
  make: (kit) => atColossus(kit, { x: 0, z: -27 }, undefined, { wrist: 1 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
