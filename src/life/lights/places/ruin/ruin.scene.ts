// A ruin's prepared scene (World 07): `?empire=new&ready=place-ruin`. Her first boat 25 columns off the
// Greenwood's ruin, facing it, its water lit, the helm taken (../place.scene.ts `offPlace`).

import { defineScene } from '@/app/ready/scene';
import { offPlace } from '../place.scene';

export default defineScene({
  id: 'place-ruin',
  name: 'A ruin',
  sees: 'Her boat 25 columns off it at the helm, by day. The old sawmill: broken marble walls, an arch and pillars round a plinth with a relic on it.',
  from: 'voyage',
  make: (kit) => offPlace(kit, 'ruin') ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
