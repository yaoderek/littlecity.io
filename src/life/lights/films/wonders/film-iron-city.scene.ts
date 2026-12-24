// `?empire=new&ready=film-iron-city` (Slice 06): The Iron City first met, its film as the helm is taken.
import { defineScene } from '@/app/ready/scene';
import { metScene } from './met';

export default defineScene({
  id: 'film-iron-city',
  name: 'Film: the Iron City, first met',
  sees: 'At the helm of her frigate by day, just come within sight of the Iron City: its film plays: its great clock strikes, and at every stroke its stacks breathe out together and more of its windows burn; its name; then the helm as it was. Any key skips.',
  from: 'launch',
  make: (kit) => metScene(kit, 'iron-city'),
  up: (lc) => void lc.sea?.takeHelm(),
});
