// `?empire=new&ready=first-sight-great` (Sea 31): a wonder's first sight at the helm (./first-sight.ts). Her frigate just inside
// the Great Lighthouse's sight, bow on it, by day; every other wonder already seen, so as the helm is taken its look round plays.

import { defineScene } from '@/app/ready/scene';
import { firstSightScene } from './first-sight.scene';

export default defineScene({
  id: 'first-sight-great',
  name: 'The Great Lighthouse, first seen',
  sees: 'At the helm of her frigate by day, just come within sight of the Great Lighthouse: the view swings out and round the mountain and its tower, its name held up, then back to her.',
  from: 'launch',
  make: (kit) => firstSightScene(kit, 'great-lighthouse', 225) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
