// A standing-stone shrine's prepared scene (World 07): `?empire=new&ready=place-shrine`. Her first boat 25 columns off the
// Greenwood's shrine, facing it, its water lit, the helm taken (../place.scene.ts `offPlace`).

import { defineScene } from '@/app/ready/scene';
import { offPlace } from '../place.scene';

export default defineScene({
  id: 'place-shrine',
  name: 'A standing-stone shrine',
  sees: 'Her boat 25 columns off it at the helm, by day. The green stones: a ring of nine stones on a grassy isle.',
  from: 'voyage',
  make: (kit) => offPlace(kit, 'shrine') ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
