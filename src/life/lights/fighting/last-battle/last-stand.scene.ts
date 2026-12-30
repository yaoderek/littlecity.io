// `?empire=new&ready=last-stand` (Fighting 55; `&shield`: before that, the greatest dome still standing): the generator is rubble and the shield gone; she comes through the inner wall with her late fleet.
import { defineScene } from '@/app/ready/scene';
import { helmLookingOut } from '../../sea/missile/scenes/missile.scene';
import { asked, cityPlace, lastScene } from './late-fleet';

export default defineScene({
  id: 'last-stand',
  name: 'The last battle: the last stand',
  sees: 'At the helm of her ironclad in the gap she blew in the inner wall, at the foot of the Great Lighthouse, the shield down. The flagship casts off straight ahead of her, the tower throws its own light across the city at her, and what is left of his fleets comes in. Now a missile, a bomb or a shell gets through. Sink the flagship and it is over: the guns fall silent and the light is hers.',
  from: 'voyage',
  make: (kit) => lastScene(kit, 'last-stand', cityPlace(101, 146), { toward: cityPlace(118, 142), holes: [[97, 148, 6.5]], broken: [...(asked('shield') ? [] : ['generator']), 'keep-5', 'keep-6', ...(asked('broken') ?? [])], lie: [[96, 156], [106, 152], [99, 140], [92, 149], [90, 134], [90, 156]] }),
  up: (lc) => helmLookingOut(lc, 24),
});
