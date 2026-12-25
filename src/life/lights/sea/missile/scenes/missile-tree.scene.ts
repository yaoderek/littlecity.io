// `?empire=new&ready=missile-tree` (Fighting 38): the submersible off The World Tree, her missile aboard.
import { defineScene } from '@/app/ready/scene';
import { offMonument } from './missile-great.scene';
import { helmLookingOut } from './missile.scene';

export default defineScene({
  id: 'missile-tree',
  name: 'The World Tree, and your missile',
  sees: 'At the helm of the submersible off the World Tree, her missile aboard. Click to fire and fly it into the trunk, the boughs or the village in them: what you hit breaks, and what it carried comes down. About three minutes later it grows back.',
  from: 'voyage',
  make: (kit) => offMonument(kit, 'world-tree', 104),
  up: (lc) => helmLookingOut(lc, 30),
});
