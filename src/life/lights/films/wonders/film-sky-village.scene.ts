// `?empire=new&ready=film-sky-village` (Slice 06): The Sky Village first met, its film as the helm is taken.
import { defineScene } from '@/app/ready/scene';
import { metScene } from './met';

export default defineScene({
  id: 'film-sky-village',
  name: 'Film: the Sky Village, first met',
  sees: 'At the helm of her frigate by day, just come within sight of the Sky Village: its film plays: a lamp is lit at every door from the lowest ring to the highest pillar, and paper lanterns are let go; its name; then the helm as it was. Any key skips.',
  from: 'launch',
  make: (kit) => metScene(kit, 'sky-village'),
  up: (lc) => void lc.sea?.takeHelm(),
});
