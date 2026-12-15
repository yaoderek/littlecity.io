// A Red Sails outpost's prepared scene (World 08): `?empire=new&ready=place-outpost`. By day, her galleon at the helm
// and her cogs astern, 50 columns off Cinder Point, her bow on it: its guns' red pins and its sloop ahead
// (../place.scene.ts `fleetOff`). Nothing is fought or taken.

import { defineScene } from '@/app/ready/scene';
import { fleetOff } from '../place.scene';

export default defineScene({
  id: 'place-outpost',
  name: 'A Red Sails outpost',
  sees: 'Her galleon at the helm by day, her cogs astern, 50 columns off Cinder Point: a walled rock under a red flag, two cannons with red pins and a sloop at anchor.',
  from: 'voyage',
  make: (kit) => fleetOff(kit, 'cinder-point', 'red-sails-waters', 50, 'galleon', true, 2) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
