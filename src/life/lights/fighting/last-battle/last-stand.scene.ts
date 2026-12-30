// `?empire=new&ready=last-stand` (Fighting 55): the generator is rubble and the shield gone; she is in the lagoon with her late fleet.
import { defineScene } from '@/app/ready/scene';
import { helmLookingOut } from '../../sea/missile/scenes/missile.scene';
import { asked, cityPlace, lastScene } from './late-fleet';

export default defineScene({
  id: 'last-stand',
  name: 'The last battle: the last stand',
  sees: 'At the helm of her ironclad in the lagoon at the foot of the Great Lighthouse, the shield down. The flagship casts off at the far side of the lagoon, the tower throws its own light across the city at her, and what is left of his fleets comes in. Now a missile, a bomb or a shell gets through. Sink the flagship and it is over: the guns fall silent and the light is hers.',
  from: 'voyage',
  make: (kit) => lastScene(kit, 'last-stand', cityPlace(114, 148), { toward: cityPlace(125, 146), holes: [[97, 148, 6.5]], broken: ['generator', 'keep-5', 'keep-6', ...(asked('broken') ?? [])], lie: [[96, 156], [106, 143], [101, 142], [95, 148], [90, 134], [96, 138]] }),
  up: (lc) => helmLookingOut(lc, 24),
});
