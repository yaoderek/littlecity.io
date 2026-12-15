// Red Harbour's prepared scene (World 08): `?empire=new&ready=red-harbour`. Her first boat 25 columns off the Red
// Sails' Waters' signature town on its pier's side, facing the boom across its mouth, its water lit, the helm taken
// (../place.scene.ts `offPlace`).

import { defineScene } from '@/app/ready/scene';
import { offPlace } from '../place.scene';

export default defineScene({
  id: 'red-harbour',
  name: 'Red Harbour',
  sees: 'Her boat off Red Harbour at the helm, by day: a ring of red-roofed Tudor houses round a walled basin, a stone boom across its mouth with tower pier heads, longships moored inside.',
  from: 'voyage',
  make: (kit) => offPlace(kit, 'red-harbour', 25, 'red-sails-waters') ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
