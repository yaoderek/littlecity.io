// A small island's prepared scene (World 07): `?empire=new&ready=place-small-island`. Her first boat 25 columns off the
// Greenwood's small island, facing it, its water lit, the helm taken (../place.scene.ts `offPlace`).

import { defineScene } from '@/app/ready/scene';
import { offPlace } from '../place.scene';

export default defineScene({
  id: 'place-small-island',
  name: 'A small island',
  sees: 'Her boat 25 columns off it at the helm, by day. Fern Isle: a little wooded island with a chest hidden among its trees.',
  from: 'voyage',
  make: (kit) => offPlace(kit, 'small-island') ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
