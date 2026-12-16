// The Stacks' scene (World 10): `?empire=new&ready=stacks`. Her ship at the helm among the karst towers of the
// south, as in Ha Long Bay, her bow to the Needle, the tallest (./highlands.scene.ts `helmIn`).

import { defineScene } from '@/app/ready/scene';
import { helmIn } from './highlands.scene';

export default defineScene({
  id: 'stacks',
  name: 'The Stacks',
  sees: 'Her ship at the helm among the Stacks, by day: sheer towers of rock by the dozen rising out of green water, the Needle tallest ahead.',
  from: 'voyage',
  make: (kit) => helmIn(kit, 'stacks', 640, 870, 672, 802) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
