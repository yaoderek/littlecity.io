// `?empire=new&ready=film-upside-down` (Slice 06): The Upside-Down City first met, its film as the helm is taken.
import { defineScene } from '@/app/ready/scene';
import { metScene } from './met';

export default defineScene({
  id: 'film-upside-down',
  name: 'Film: the Upside-Down City, first met',
  sees: 'At the helm of her frigate by day, just come within sight of the Upside-Down City: its film plays: drops of the sea fall upward all round it, past its hanging streets into the sky; its name; then the helm as it was. Any key skips.',
  from: 'launch',
  make: (kit) => metScene(kit, 'upside-down'),
  up: (lc) => void lc.sea?.takeHelm(),
});
