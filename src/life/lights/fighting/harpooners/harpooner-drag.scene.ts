// `?empire=new&ready=harpooner-drag` (Fighting 27): just lanced: its harpoon is in her side and its winch is turning.
import { defineScene } from '@/app/ready/scene';
import { atSea } from './harpooner.scene';

export default defineScene({
  id: 'harpooner-drag',
  name: 'A Harpooner’s harpoon in her side',
  sees: 'At the helm of her cog in the Harpooners’ dark, a harpoon about to strike: the view jolts, planks fly, the rope snaps taut and she is hauled over on her side through white water, the winch clanking quicker as she nears. Leave the helm alone and they board: hooks, planks, men swinging over, a fight on her deck, her gold carried off. Sail hard away and shoot the winch, or the rope, and she is free.',
  from: 'voyage',
  make: (kit) => atSea(kit, 'drag'),
  up: (lc) => void lc.sea?.takeHelm(),
});
