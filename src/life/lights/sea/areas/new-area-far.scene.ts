// `?empire=new&ready=new-area-far` (Sea 49): her galleon half a minute off the Grey Court's own waters, far to the south-east,
// her bow to them, never seen. Hold W: she comes over the edge, and the whole of it opens, paid as far water pays.

import { defineScene } from '@/app/ready/scene';
import { helmScene } from '@/life/lights/fighting/foes/grey-navy/grey-patrol.scene';
import { directionOf } from '@/empire/voyage/sailing';
import { offArea } from './new-area.scene';

export default defineScene({
  id: 'new-area-far',
  name: 'New area discovered, far out',
  sees: 'At the helm of a galleon half a minute off a rich far area. Hold W: the mist rolls off the whole of it, its name and +6,000 gold come up, and the town earns more. M: its name is on the map, and how many of the 45 areas are found.',
  from: 'launch',
  make(kit) {
    // (Half a minute at a galleon's 1.9 columns a second, with room for her beam.)
    const at = offArea(kit, 'greycourt', null, [56, 44, 32], 4);
    if (!at) return kit.look;
    const [dx, dz] = directionOf(at.heading);
    return helmScene(kit, 'new-area-far', ['galleon'], at, { x: at.x + dx * 60, z: at.z + dz * 60 }, { hull: 2, guns: 2, sails: 1 })?.look ?? kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
