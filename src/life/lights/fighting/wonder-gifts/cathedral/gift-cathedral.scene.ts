// `?empire=new&ready=gift-cathedral` (Fighting 31): the Drowned Cathedral, won in an older save, gives its bell ship.
import { defineScene } from '@/app/ready/scene';
import { DOOR, MIDDLE } from '../../wonder-fights/cathedral/place';
import { offWonder } from '../gift-scene';

export default defineScene({
  id: 'gift-cathedral',
  name: 'The Drowned Cathedral gives its bell ship',
  sees: 'At the helm of her galleon off the Drowned Cathedral, won before. In a few seconds the sea boils ahead of her and a white ship with a belfry comes up out of it, the water pouring off her; she tolls, and sails with her.',
  from: 'voyage',
  make: (kit) => offWonder(kit, 'cathedral', MIDDLE, { x: 44, z: 2 }, { x: DOOR.x - MIDDLE.x, z: 0 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
