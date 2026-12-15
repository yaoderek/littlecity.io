// An armed watchtower's prepared scene (World 08): `?empire=new&ready=place-watchtower-armed`. By day, her galleon at
// the helm 15 columns off Ember Watch, inside its gun's reach, her bow on it, her cogs astern: the tower's red pin
// and its first shots (../place.scene.ts `fleetOff`).

import { defineScene } from '@/app/ready/scene';
import { fleetOff } from '../place.scene';

export default defineScene({
  id: 'place-watchtower-armed',
  name: 'An armed watchtower',
  sees: 'Her galleon at the helm by day 15 columns off Ember Watch, a Red Sails tower on a rock with one cannon under a red pin, firing on her.',
  from: 'voyage',
  make: (kit) => fleetOff(kit, 'ember-watch', 'red-sails-waters', 15, 'galleon', true, 2) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
