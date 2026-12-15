// A reef's prepared scene (World card K1): `?empire=new&ready=place-reef`. Her first boat 25 columns off the
// Greenwood's reef, Otter Reef, at the mouth of its first way through, her bow on it, its water lit, the helm taken
// (../place.scene.ts `offPlace`).

import { defineScene } from '@/app/ready/scene';
import { offPlace } from '../place.scene';

export default defineScene({
  id: 'place-reef',
  name: 'A reef',
  sees: 'Her boat 25 columns off it at the helm, by day. Otter Reef: warm rock just over the water, pale shallows and foam among it, a way through ahead, an old hull in its middle.',
  from: 'voyage',
  make: (kit) => offPlace(kit, 'reef') ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
