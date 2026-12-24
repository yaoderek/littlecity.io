// `?empire=new&ready=film-world-tree` (Slice 06): The World Tree first met, its film as the helm is taken.
import { defineScene } from '@/app/ready/scene';
import { metScene } from './met';

export default defineScene({
  id: 'film-world-tree',
  name: 'Film: the World Tree, first met',
  sees: 'At the helm of her frigate by day, just come within sight of the World Tree: its film plays: it breathes: leaves go out from its crown on a slow wind, twice, and its birds go up and wheel round it; its name; then the helm as it was. Any key skips.',
  from: 'launch',
  make: (kit) => metScene(kit, 'world-tree'),
  up: (lc) => void lc.sea?.takeHelm(),
});
