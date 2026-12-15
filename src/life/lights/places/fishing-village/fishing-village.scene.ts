// A fishing village's prepared scene (World 07): `?empire=new&ready=place-fishing-village`. Her first boat 25 columns off the
// Greenwood's fishing village, facing it, its water lit, the helm taken (../place.scene.ts `offPlace`).

import { defineScene } from '@/app/ready/scene';
import { offPlace } from '../place.scene';

export default defineScene({
  id: 'place-fishing-village',
  name: 'A fishing village',
  sees: 'Her boat 25 columns off it at the helm, by day. Alder Cove: houses, a pier and fences on a wooded shore, the headman at the pier.',
  from: 'voyage',
  make: (kit) => offPlace(kit, 'fishing-village') ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
