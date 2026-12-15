// A trading post's prepared scene (World 07): `?empire=new&ready=place-trading-post`. Her first boat 25 columns off the
// Greenwood's trading post, facing it, its water lit, the helm taken (../place.scene.ts `offPlace`).

import { defineScene } from '@/app/ready/scene';
import { offPlace } from '../place.scene';

export default defineScene({
  id: 'place-trading-post',
  name: 'A trading post',
  sees: 'Her boat 25 columns off it at the helm, by day. Mill Landing: a squat house, four stalls and a pier, where the Greenwood chart is sold for 100 gold.',
  from: 'voyage',
  make: (kit) => offPlace(kit, 'trading-post') ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
