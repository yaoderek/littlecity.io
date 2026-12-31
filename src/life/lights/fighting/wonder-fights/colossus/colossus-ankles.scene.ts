// `?empire=new&ready=colossus-ankles` (Fighting 25): in under the Colossus. As the fight's scene (./colossus-fight.scene.ts), its
// wrist's chain broken, her cog already in the harbour behind its feet: the two posts its ankles are chained to stand in the
// water before her, and it stamps.

import { defineScene } from '@/app/ready/scene';
import { atColossus } from './colossus-fight.scene';

export default defineScene({
  id: 'colossus-ankles',
  name: "The Colossus's ankle chains",
  sees: 'In the harbour under the Colossus, its ball gone. A chain runs from each ankle to an iron post in the water: fire at them. It stamps, and a tall wave rolls in between its feet: turn her bow to it and she rides over; broadside it hits her. Its foot comes down after her too, its shadow first: get clear.',
  from: 'voyage',
  make: (kit) => atColossus(kit, { x: 0, z: 17 }, { x: 0, z: 0 }, { wrist: 1 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
