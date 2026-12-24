// `?empire=new&ready=film-cathedral` (Slice 06): The Drowned Cathedral first met, its film as the helm is taken.
import { defineScene } from '@/app/ready/scene';
import { metScene } from './met';

export default defineScene({
  id: 'film-cathedral',
  name: 'Film: the Drowned Cathedral, first met',
  sees: 'At the helm of her frigate by day, just come within sight of the Drowned Cathedral: its film plays: its bell sounds under the water three times, a ring running out over the sea at each, its drowned windows lit a moment; its name; then the helm as it was. Any key skips.',
  from: 'launch',
  make: (kit) => metScene(kit, 'cathedral'),
  up: (lc) => void lc.sea?.takeHelm(),
});
