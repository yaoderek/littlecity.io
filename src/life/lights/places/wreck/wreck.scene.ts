// A wreck on a reef's prepared scene (World 07): `?empire=new&ready=place-wreck`. Her first boat 25 columns off the
// Greenwood's wreck, facing it, its water lit, the helm taken (../place.scene.ts `offPlace`).

import { defineScene } from '@/app/ready/scene';
import { offPlace } from '../place.scene';

export default defineScene({
  id: 'place-wreck',
  name: 'A wreck on a reef',
  sees: 'Her boat 25 columns off it at the helm, by day. The timber barge, broken on its reef rocks, its cargo still aboard to salvage.',
  from: 'voyage',
  make: (kit) => offPlace(kit, 'wreck') ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
