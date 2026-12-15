// A hermit's prepared scene (World 07): `?empire=new&ready=place-lone-house`. Her first boat 25 columns off the
// Greenwood's lone house, facing it, its water lit, the helm taken (../place.scene.ts `offPlace`).

import { defineScene } from '@/app/ready/scene';
import { offPlace } from '../place.scene';

export default defineScene({
  id: 'place-lone-house',
  name: 'A hermit',
  sees: 'Her boat 25 columns off it at the helm, by day. The charcoal burner alone in his house on a small isle; at his door he names the nearest find.',
  from: 'voyage',
  make: (kit) => offPlace(kit, 'lone-house') ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
