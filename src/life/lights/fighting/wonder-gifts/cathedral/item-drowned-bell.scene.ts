// `?empire=new&ready=item-drowned-bell` (Fighting 33): the Drowned Cathedral, won in an older save, gives up its bell.
import { defineScene } from '@/app/ready/scene';
import { DOOR, MIDDLE } from '../../wonder-fights/cathedral/place';
import { offWonder } from '../gift-scene';

export default defineScene({
  id: 'item-drowned-bell',
  name: 'The Drowned Bell comes up',
  sees: 'At the helm of her galleon off the Drowned Cathedral, won before. In a few seconds the sea boils ahead of her and the great bell comes up out of it, streaming with weed and water, and floats there in a green light. Sail through it: its card says what it does; E, or "Fit it", and it goes over her from the water up: pale timbers, weed, ghost lamps, the bell in its arch.',
  from: 'voyage',
  make: (kit) => offWonder(kit, 'cathedral', MIDDLE, { x: 44, z: 2 }, { x: DOOR.x - MIDDLE.x, z: 0 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
