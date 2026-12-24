// `?empire=new&ready=film-colossus` (Slice 06): The Colossus first met, its film as the helm is taken.
import { defineScene } from '@/app/ready/scene';
import { metScene } from './met';

export default defineScene({
  id: 'film-colossus',
  name: 'Film: the Colossus, first met',
  sees: 'At the helm of her frigate by day, just come within sight of the Colossus: its film plays: his shut eyes open, he finds her and lifts his head; its name; then the helm as it was. Any key skips.',
  from: 'launch',
  make: (kit) => metScene(kit, 'colossus'),
  up: (lc) => void lc.sea?.takeHelm(),
});
