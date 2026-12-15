// A fallen watchtower's prepared scene (World 07): `?empire=new&ready=place-watchtower`. Her first boat 25 columns off the
// Greenwood's watchtower, facing it, its water lit, the helm taken (../place.scene.ts `offPlace`).

import { defineScene } from '@/app/ready/scene';
import { offPlace } from '../place.scene';

export default defineScene({
  id: 'place-watchtower',
  name: 'A fallen watchtower',
  sees: 'Her boat 25 columns off it at the helm, by day. A broken tower of three blocks on a rock: it pays gold and blocks once.',
  from: 'voyage',
  make: (kit) => offPlace(kit, 'watchtower') ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
