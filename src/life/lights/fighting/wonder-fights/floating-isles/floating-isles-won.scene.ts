// `?empire=new&ready=floating-isles-won` (Fighting 25): two isles down, the third's chain all but through: one hit wins it. (Alone: her consorts
// would fire it first.)

import { defineScene } from '@/app/ready/scene';
import { atIsles } from './floating-isles-fight.scene';

export default defineScene({
  id: 'floating-isles-won',
  name: 'The Floating Isles, one hit from won',
  sees: 'At the helm of her cog among the Floating Isles, two of them lying in the sea already, the nearest one hanging by a chain all but through. One hit on it where it meets the sea: it comes down, its wave runs out (bow to it), "The Floating Isles give in!", gold floats by, and the three rise up again on their chains.',
  from: 'voyage',
  make: (kit) => atIsles(kit, { x: -15, z: -26 }, { x: -15, z: -14 }, { 0: 0.97, 1: 1, 4: 1 }, ['cog']),
  up: (lc) => void lc.sea?.takeHelm(),
});
