// `?empire=new&ready=film-star-fortress` (Slice 06): The Star Fortress first met, its film as the helm is taken.
import { defineScene } from '@/app/ready/scene';
import { metScene } from './met';

export default defineScene({
  id: 'film-star-fortress',
  name: 'Film: the Star Fortress, first met',
  sees: 'At the helm of her frigate by day, just come within sight of the Star Fortress: its film plays: a gun from each of its five points in turn, smoke and five columns of sea; its name; then the helm as it was. Any key skips.',
  from: 'launch',
  make: (kit) => metScene(kit, 'star-fortress', -70),
  up: (lc) => void lc.sea?.takeHelm(),
});
