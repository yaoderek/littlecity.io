// `?empire=new&ready=film-great-lighthouse` (Slice 06): The Great Lighthouse first met, its film as the helm is taken.
import { defineScene } from '@/app/ready/scene';
import { metScene } from './met';

export default defineScene({
  id: 'film-great-lighthouse',
  name: 'Film: the Great Lighthouse, first met',
  sees: 'At the helm of her frigate by day, just come within sight of the Great Lighthouse: its film plays: its dead lens takes the last light: one glint, that grows and lays a road of light over the sea to her; its name; then the helm as it was. Any key skips.',
  from: 'launch',
  make: (kit) => metScene(kit, 'great-lighthouse'),
  up: (lc) => void lc.sea?.takeHelm(),
});
