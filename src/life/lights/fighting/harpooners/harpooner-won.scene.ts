// `?empire=new&ready=harpooner-won` (Fighting 27): one hit from the reward.
import { defineScene } from '@/app/ready/scene';
import { atSea } from './harpooner.scene';

export default defineScene({
  id: 'harpooner-won',
  name: 'The Harpooner beaten',
  sees: 'At the helm of her cog, the black ship close by at its last hit: fire once. It lists and goes under, the dark lifts and the sun comes back, its gold floats (sail through it), and the harpoon is hers: “New: Harpoon. Press F to hook a ship and haul it in”.',
  from: 'voyage',
  make: (kit) => atSea(kit, 'won'),
  up: (lc) => void lc.sea?.takeHelm(),
});
