// `?empire=new&ready=missile-fallen` (Fighting 38): the submersible off the Fallen Tower, raised and lit, her missile aboard.
import { defineScene } from '@/app/ready/scene';
import { N } from '@/life/lights/lighthouses/fallen-tower/fallen-tower.rules';
import { offTower } from './missile-beacon.scene';
import { helmLookingOut } from './missile.scene';

export default defineScene({
  id: 'missile-fallen',
  name: 'The Fallen Tower, and your missile',
  sees: 'At the helm of the submersible off the Fallen Tower, raised and lit, her missile aboard. Click to fire and fly it into the tower: it falls again, where you hit it, and stands up again about three minutes later.',
  from: 'voyage',
  make: (kit) => offTower(kit, N, [1, N]),
  up: (lc) => helmLookingOut(lc, 20),
});
