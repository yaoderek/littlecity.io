// `?empire=new&ready=longwatch-beacons` (World 26): under Longwatch's gate, where E lights the first beacon; its trader beside her.

import { defineScene } from '@/app/ready/scene';
import { before, known } from '../scenes';

export default defineScene({
  id: 'longwatch-beacons',
  name: 'The beacons of Longwatch',
  sees: 'At the helm below the wall’s gate, the town talked to: E lights the first beacon, the fire goes from tower to tower over every hill, and the waters they see are drawn on her map. The signal fires lie on the trader’s gold cloth; 6,000 gold.',
  from: 'voyage',
  make(kit) {
    known(kit, 'longwatch');
    return before(kit, 'longwatch', [52, 91], [62, 72]);
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
