// A sea arch from far off (World card K2): `?empire=new&ready=stack-far`. Her boat at the helm about 130 columns
// from the Gull Arch, toward home, her bow to it; the arch in the mist, its far shape over the cloud
// (./stack.show.ts, ./stack.scene.ts `farOff`).

import { defineScene } from '@/app/ready/scene';
import { farOff } from './stack.scene';

export default defineScene({
  id: 'stack-far',
  name: 'A sea arch from far off',
  sees: 'Her boat at the helm far out from the Gull Arch, by day, her bow to it: the two stacks and the arch between them stand over the mist on the horizon as one warm pencilled shape.',
  from: 'voyage',
  make: (kit) => farOff(kit, 130) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
