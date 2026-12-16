// A snowy range's scene (World 10b): `?empire=new&ready=snowy-range`. Her ship at the helm in the cold water off the
// Grey Court's north-west shore, her bow to the Court Tower: the island's mountains rising out of the water, snow lying
// on their high tops and plastered in streaks down their cliffs (./highlands.scene.ts `helmIn`).

import { defineScene } from '@/app/ready/scene';
import { helmIn } from './highlands.scene';

export default defineScene({
  id: 'snowy-range',
  name: 'A snowy range',
  sees: 'Her ship at the helm off the Grey Court, by day: mountains rising out of cold water to the Court Tower and Wing Peak under snow, snow caught in streaks down their cliffs.',
  from: 'voyage',
  make: (kit) => helmIn(kit, 'snowy-range', 818, 596, 890, 622) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
