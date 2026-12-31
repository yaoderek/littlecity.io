// `?empire=new&ready=colossus-cove` (Fighting 60): no hiding under the Colossus. As the fight's scene (./colossus-fight.scene.ts), her
// cog already in the mouth of the harbour behind its feet.

import { defineScene } from '@/app/ready/scene';
import { atColossus } from './colossus-fight.scene';

export default defineScene({
  id: 'colossus-cove',
  name: 'Hiding behind the Colossus',
  sees: 'At the helm of her cog in the harbour behind the Colossus, its three chains whole. It wakes and is after her at once: its foot comes down in the channel, it squats and its hand reaches back for her between its legs, stones come over its shoulder, waves roll in. It hardly stops: she is better off outside.',
  from: 'voyage',
  make: (kit) => atColossus(kit, { x: 0, z: 9 }, { x: 0, z: 0 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
