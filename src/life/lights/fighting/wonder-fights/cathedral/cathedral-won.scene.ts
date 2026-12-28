// `?empire=new&ready=cathedral-won` (Wonders 01; Fighting 25): the bell rung twice, one ring from its light.

import { defineScene } from '@/app/ready/scene';
import { atCathedral } from './cathedral-fight.scene';

export default defineScene({
  id: 'cathedral-won',
  name: 'The Drowned Cathedral, one ring from lit',
  sees: 'At the helm of her cog off the Drowned Cathedral, its bell rung twice before. One shot on the bell: it peals, the fog lifts, the light comes on by itself, "The Drowned Cathedral is at peace!", and its gold floats up before her.',
  from: 'voyage',
  make: (kit) => atCathedral(kit, { x: 34, z: 0 }, { rings: 2 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
