// Under a sea arch (World card K2): `?empire=new&ready=stack-under`. Her boat at the helm at the mouth of the Gull
// Arch's passage, her bow through it, the arch overhead (./stack.scene.ts `underArch`).

import { defineScene } from '@/app/ready/scene';
import { underArch } from './stack.scene';

export default defineScene({
  id: 'stack-under',
  name: 'Under a sea arch',
  sees: 'Her boat at the helm sailing in under the Gull Arch, by day: the stacks’ sheer rock either side, the arch’s layered underside high over her masts, open water through to the far side.',
  from: 'voyage',
  make: (kit) => underArch(kit, 6) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
