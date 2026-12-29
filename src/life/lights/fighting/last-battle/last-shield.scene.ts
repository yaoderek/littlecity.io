// `?empire=new&ready=last-shield` (Fighting 52): the ten outposts are broken, and she lies in the field before a gate of the inner
// ring with her full late fleet, the shield over ring and tower (`&broken=inner-west-a,inner-west-b,inner-west`: these are down too;
// `generator`: the last stand; `&at=`, `&off=`: her bearing and columns from the ring's middle).
import { defineScene } from '@/app/ready/scene';
import { OUTPOSTS } from '@/life/lights/wonders/great-lighthouse.plan';
import { helmLookingOut } from '../../sea/missile/scenes/missile.scene';
import { asked, lastScene } from './late-fleet';

export default defineScene({
  id: 'last-shield',
  name: 'The last battle: the shield',
  sees: 'At the helm of her ironclad in the drowned field, its ten outposts broken, before the west gate of the inner ring. The shield lies over ring and tower: fly a missile, a rocket or a shell at the tower and it bursts there, and the dome ripples. Silence the gate’s two guns and break the gate, sail into the lagoon and round to the generator, and break it: the dome comes down across the sky. Then the last stand: the ring’s other guns, its last ships and the tower’s own light.',
  from: 'voyage',
  make: (kit) => lastScene(kit, 'last-shield', { bearing: Number(asked('at')?.[0]) || 176, r: Number(asked('off')?.[0]) || 68 }, { toward: { bearing: 160, r: 60 }, broken: ['citadel-195', 'citadel-255', 'gate-home', ...OUTPOSTS.map((o) => o.id), ...(asked('broken') ?? [])] }),
  up: (lc) => helmLookingOut(lc, 24),
});
