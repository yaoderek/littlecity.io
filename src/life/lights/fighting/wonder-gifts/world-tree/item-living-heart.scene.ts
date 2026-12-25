// `?empire=new&ready=item-living-heart` (Fighting 33): the World Tree, won in an older save, lets its heart fall.
import { defineScene } from '@/app/ready/scene';
import { slotOf } from '@/world/big/chart';
import { offWonder } from '../gift-scene';

export default defineScene({
  id: 'item-living-heart',
  name: 'The Living Heart comes down',
  sees: 'At the helm of her galleon off the World Tree, won before. In a few seconds its heart comes down out of the air, leaves turning after it, and floats ahead of her in a golden light. Sail through it: its card says what it does; E, or "Fit it", and the change runs over her from her stem aft: green timbers, a garden on deck, leaves for sails, a tree on each mast.',
  from: 'voyage',
  make: (kit) => offWonder(kit, 'world-tree', slotOf('world-tree')!, { x: 0, z: 50 }, { x: 0, z: 0 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
