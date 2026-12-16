// A snowy range's scene (World 10b): `?empire=new&ready=snowy-range`. Her ship at the helm on the Wreck Coast, her bow
// to Wreckwatch: the Old Country's mountains rising out of the water, snow lying on their high tops and plastered in
// streaks down their cliffs (./highlands.scene.ts `helmIn`).

import { defineScene } from '@/app/ready/scene';
import { helmIn } from './highlands.scene';

export default defineScene({
  id: 'snowy-range',
  name: 'A snowy range',
  sees: 'Her ship at the helm under the Wreck Mountains, by day: rock and green slopes rising out of the water to high tops under snow, snow caught in streaks down the cliffs.',
  from: 'voyage',
  make: (kit) => helmIn(kit, 'snowy-range', 150, 870, 98, 890) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
