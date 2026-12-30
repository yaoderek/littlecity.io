// `?empire=new&ready=last-light` (Look 12, Fighting 55): the city is beaten, its flagship sunk, and she lies in the lagoon at the
// tower's foot with her full late fleet: E lights it, and the game's ending plays (../../films/ending).
import { defineScene } from '@/app/ready/scene';
import { helmLookingOut } from '../../sea/missile/scenes/missile.scene';
import { cityPlace, lastScene } from './late-fleet';

export default defineScene({
  id: 'last-light',
  name: 'The last battle: the light',
  sees: 'At the helm of her ironclad in the lagoon at the foot of the Great Lighthouse, the last gun silent: E lights it. The day goes down, the lamp takes, and one ring of light goes out over the walls and the whole chart, home to her own beach in the morning.',
  from: 'voyage',
  make: (kit) => lastScene(kit, 'last-light', cityPlace(142, 100), { toward: cityPlace(134, 90), won: true, holes: [[152, 93, 6]], broken: ['generator', 'guard-1', 'guard-2'], lie: [[150, 92], [148, 107], [152, 113], [156, 119], [146, 112], [150, 126]] }),
  up: (lc) => helmLookingOut(lc, 30),
});
