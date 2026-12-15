// The Red Sails' Waters' prepared scene (World 08): `?empire=new&ready=red-sails-waters`. Her galleon at the helm by
// day at the region's corner nearest home, her cogs astern, her bow to the Star Fortress, the water lit and the mist
// cleared along the way to it (../place.scene.ts `fleetInto`). For sailing out among its outposts and towers.

import { defineScene } from '@/app/ready/scene';
import { fleetInto, RED_SAILS_START } from '../place.scene';

export default defineScene({
  id: 'red-sails-waters',
  name: 'The Red Sails’ Waters',
  sees: 'Her galleon at the helm by day at the near corner of the Red Sails’ Waters, heading for the Star Fortress: red pins on outposts and towers about her.',
  from: 'voyage',
  make: (kit) => fleetInto(kit, RED_SAILS_START, 'star-fortress', 'red-sails') ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
