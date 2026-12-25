// `?empire=new&ready=missile-rock` (Fighting 38): the submersible off Wreckers' Rock, lit, her missile aboard.
import { defineScene } from '@/app/ready/scene';
import { N } from '@/life/lights/lighthouses/wreckers-rock/wreckers-rock.rules';
import { offTower } from './missile-beacon.scene';
import { helmLookingOut } from './missile.scene';

export default defineScene({
  id: 'missile-rock',
  name: 'Wreckers\' Rock, and your missile',
  sees: 'At the helm of the submersible off Wreckers\' Rock, lit, her missile aboard. Click to fire and fly it into the tower: it comes down where you hit it, mast and all, and stands again about three minutes later.',
  from: 'voyage',
  make: (kit) => offTower(kit, N, [1, 3, N]),
  up: (lc) => helmLookingOut(lc, 20),
});
