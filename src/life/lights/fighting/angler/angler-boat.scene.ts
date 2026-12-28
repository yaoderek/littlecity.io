// `?empire=new&ready=angler-boat` (Fighting 50): the bait in another shape, as it comes after the first.
import { defineScene } from '@/app/ready/scene';
import { atSea } from './angler-bait.scene';

export default defineScene({
  id: 'angler-boat',
  name: 'A boat in need',
  sees: 'At the helm of her frigate, a galleon and a frigate with her. Off her bow a rock with a small boat cast up on it, a lamp in it, gold and crates afloat round it; it is in the Missions with its gold. Sail to it and press E.',
  from: 'voyage',
  make: (kit) => atSea(kit, 'bait', 'boat'),
  up: (lc) => void lc.sea?.takeHelm(),
});
