// `?empire=new&ready=first-sight` (Sea 31): a wonder's first sight at the helm (./first-sight.ts). Her frigate just inside
// the sight of world-tree, bow on it, by day; every other wonder already seen, so as the helm is taken its look round plays.

import { defineScene } from '@/app/ready/scene';
import { firstSightScene } from './scenes';

export default defineScene({
  id: 'first-sight',
  name: 'The World Tree, first seen',
  sees: 'At the helm of her frigate by day, just come within sight of the World Tree over the mist ahead: the helm is taken and the view swings out and slowly round the whole tree, its name held up, then back to her.',
  from: 'launch',
  make: (kit) => firstSightScene(kit, 'world-tree', 200) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
