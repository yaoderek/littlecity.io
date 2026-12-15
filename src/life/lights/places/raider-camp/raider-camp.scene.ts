// A raider camp's prepared scene (World 08): `?empire=new&ready=place-raider-camp`. By day, her cog at the helm 45
// columns off Scorch Bay, her bow on it: the camp's watchfire, its tents and its beached longships ahead
// (../place.scene.ts `fleetOff`). Nothing is fought.

import { defineScene } from '@/app/ready/scene';
import { fleetOff } from '../place.scene';

export default defineScene({
  id: 'place-raider-camp',
  name: 'A raider camp',
  sees: 'Her cog at the helm by day 45 columns off Scorch Bay: a beach camp of tents round a watchfire, longships drawn up on the sand and a chest.',
  from: 'voyage',
  make: (kit) => fleetOff(kit, 'scorch-bay', 'red-sails-waters', 45, 'cog', false, 1) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
