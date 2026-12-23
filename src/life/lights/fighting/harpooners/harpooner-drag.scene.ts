// `?empire=new&ready=harpooner-drag` (Fighting 27): just lanced: its harpoon is in her side and its winch is turning.
import { defineScene } from '@/app/ready/scene';
import { atSea } from './harpooner.scene';

export default defineScene({
  id: 'harpooner-drag',
  name: 'A Harpooner’s harpoon in her side',
  sees: 'At the helm of her cog, a harpoon in her side and the rope taut to a black ship close by, its winch hauling her in, her stern swinging. Sail straight away and the winch slows and the rope shivers; shoot the winch, or the rope, and she is free.',
  from: 'voyage',
  make: (kit) => atSea(kit, 'drag'),
  up: (lc) => void lc.sea?.takeHelm(),
});
