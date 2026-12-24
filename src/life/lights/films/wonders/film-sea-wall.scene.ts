// `?empire=new&ready=film-sea-wall` (Slice 06): The Sea Wall first met, its film as the helm is taken.
import { defineScene } from '@/app/ready/scene';
import { metScene } from './met';

export default defineScene({
  id: 'film-sea-wall',
  name: 'Film: the Sea Wall, first met',
  sees: 'At the helm of her frigate by day, just come within sight of the Sea Wall: its film plays: a horn, and beacons lit one after another all along the wall; its name; then the helm as it was. Any key skips.',
  from: 'launch',
  make: (kit) => metScene(kit, 'sea-wall'),
  up: (lc) => void lc.sea?.takeHelm(),
});
