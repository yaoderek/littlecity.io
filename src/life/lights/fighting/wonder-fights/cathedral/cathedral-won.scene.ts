// `?empire=new&ready=cathedral-won` (Fighting 25): two verses sung, the third's bells rung, four of its five singers hushed and the last one hit from it.
// (Alone: her consorts would fire it first.)

import { defineScene } from '@/app/ready/scene';
import { atCathedral } from './cathedral-fight.scene';

export default defineScene({
  id: 'cathedral-won',
  name: 'The Drowned Cathedral, one hit from won',
  sees: 'At the helm of her cog at the way in to the Drowned Cathedral. Sail in, past the spire: the last of the drowned choir rises before the west front. One hit on it: every bell peals, the fog lifts, the light sweeps the nave, "The Drowned Cathedral is at peace!", gold floats by, and its light may be lit.',
  from: 'voyage',
  make: (kit) => atCathedral(kit, { x: 24, z: 0 }, { verse: 2, rung: true, singers: [1, 1, 0.99, 1, 1] }, ['cog']),
  up: (lc) => void lc.sea?.takeHelm(),
});
