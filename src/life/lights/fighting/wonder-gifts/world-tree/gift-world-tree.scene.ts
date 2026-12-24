// `?empire=new&ready=gift-world-tree` (Fighting 31): the World Tree, lit in an older save, gives its living ship.
import { defineScene } from '@/app/ready/scene';
import { slotOf } from '@/world/big/chart';
import { offWonder } from '../gift-scene';

export default defineScene({
  id: 'gift-world-tree',
  name: 'A seed of the World Tree grows into a ship',
  sees: 'At the helm of her galleon off the World Tree, its light lit before. In a few seconds a golden seed falls into the sea by her and a ship of living wood grows up out of the water in a cloud of leaves.',
  from: 'voyage',
  make: (kit) => offWonder(kit, 'world-tree', slotOf('world-tree')!, { x: 0, z: 50 }, { x: 0, z: 0 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
