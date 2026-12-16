// The Banks' scene (World 10): `?empire=new&ready=warm-banks`. Her ship at the helm on the Banks in the warm west,
// her bow to Green Isle: turquoise shoals and sand cays round her, a low green coast beyond (./highlands.scene.ts `helmIn`).

import { defineScene } from '@/app/ready/scene';
import { helmIn } from './highlands.scene';

export default defineScene({
  id: 'warm-banks',
  name: 'The Banks',
  sees: 'Her ship at the helm on the Banks, by day: warm turquoise shoals banded paler over the sand, cays of sand, Green Isle ahead and deeper blue between the banks.',
  from: 'voyage',
  make: (kit) => helmIn(kit, 'warm-banks', 178, 700, 208, 612) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
