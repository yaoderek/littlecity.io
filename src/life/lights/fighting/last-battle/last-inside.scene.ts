// `?empire=new&ready=last-inside` (Fighting 55): she is through the wall into the harbour's wide water, her late fleet coming in behind
// her, and everything in the city stands (`&broken=mirror-1,flak-2,prison-1`: these are down already).
import { defineScene } from '@/app/ready/scene';
import { helmLookingOut } from '../../sea/missile/scenes/missile.scene';
import { asked, cityPlace, lastScene } from './late-fleet';

export default defineScene({
  id: 'last-inside',
  name: 'The last battle: inside, under the shield',
  sees: 'At the helm of her ironclad just inside the wall, the hole she made behind her and her late fleet coming through it. The ships in the harbour cast off; others come down the canals after them, from another side each time. The tower’s light goes from mirror to mirror and sweeps the water: get behind a wall or a row of houses. Lie still and the mortars find you. The three flak forts own the sky, the shipyard sends out a gunboat a minute, the prison’s ships fight for her once its guns are silent. The shield stops whatever flies: south, through the inner wall, its generator stands under the greatest dome.',
  from: 'voyage',
  make: (kit) => lastScene(kit, 'last-inside', cityPlace(99, 33), { toward: cityPlace(95, 60), holes: [[98, 22.5, 6.5]], lie: [[98, 8], [104, 27], [97, 23], [93, 27], [91, 12], [106, 4]], ...(asked('broken') ? { broken: asked('broken')! } : {}) }),
  up: (lc) => helmLookingOut(lc, 24),
});
