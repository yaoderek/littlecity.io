// `?empire=new&ready=film-babel` (Slice 06): The Babel Spire first met, its film as the helm is taken.
import { defineScene } from '@/app/ready/scene';
import { metScene } from './met';

export default defineScene({
  id: 'film-babel',
  name: 'Film: the Babel Spire, first met',
  sees: 'At the helm of her frigate by day, just come within sight of the Babel Spire: its film plays: lights run up its street from the harbour, all six turns, to one great lamp at the summit; its name; then the helm as it was. Any key skips.',
  from: 'launch',
  make: (kit) => metScene(kit, 'babel'),
  up: (lc) => void lc.sea?.takeHelm(),
});
