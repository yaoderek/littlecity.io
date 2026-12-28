// `?empire=new&ready=angler-chest` (Fighting 50): the bait in another shape, as it comes after the first.
import { defineScene } from '@/app/ready/scene';
import { atSea } from './angler-bait.scene';

export default defineScene({
  id: 'angler-chest',
  name: 'A chest on a sandbar',
  sees: 'At the helm of her frigate, a galleon and a frigate with her. Off her bow a sandbar with a chest on it, gold and crates afloat round it; it is in the Missions with its gold. Sail to it and press E.',
  from: 'voyage',
  make: (kit) => atSea(kit, 'bait', 'chest'),
  up: (lc) => void lc.sea?.takeHelm(),
});
