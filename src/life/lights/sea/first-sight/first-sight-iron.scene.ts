// `?empire=new&ready=first-sight-iron` (Sea 31): a wonder's first sight at the helm (./first-sight.ts). Her frigate just inside
// the Iron City's sight, bow on it, by day; every other wonder already seen, so as the helm is taken its look round plays.

import { defineScene } from '@/app/ready/scene';
import { firstSightScene } from './first-sight.scene';

export default defineScene({
  id: 'first-sight-iron',
  name: 'The Iron City, first seen',
  sees: 'At the helm of her frigate by day west of the Iron City, just come within sight of it: the view swings out and round the walled city and its spire, its name held up, then back to her.',
  from: 'launch',
  make: (kit) => firstSightScene(kit, 'iron-city', 181) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
