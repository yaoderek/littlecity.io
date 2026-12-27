// `?empire=new&ready=new-area-far` (Sea 49): her galleon half a minute off Skerrywatch's waters among the Stacks, far to the south,
// her bow to them, never seen. Hold W: she comes over the edge, and the whole of it opens, paid as far water pays.

import { defineScene } from '@/app/ready/scene';
import { helmScene } from '@/life/lights/fighting/foes/grey-navy/grey-patrol.scene';
import { directionOf } from '@/empire/voyage/sailing';
import { contentOf } from '@/empire/lights/shared/content';
import { key } from '@/core/grid';
import { areasOf } from '@/world/big/areas';
import areas from './areas.rules';
import { offArea } from './new-area.scene';

/** The near sea's areas come first in the list. */
const NEAR_AREAS = 8;

export default defineScene({
  id: 'new-area-far',
  name: 'New area discovered, far out',
  sees: 'At the helm of a galleon half a minute off a rich far area. Hold W: the mist rolls off the whole of it, its name and +6,000 gold come up, and the town earns more. M: its name is on the map, and how many of the 45 areas are found.',
  from: 'launch',
  make(kit) {
    // (Half a minute at a galleon's 1.9 columns a second, with room for her beam.)
    const at = offArea(kit, 'skerrywatch', null, [56, 44, 32], 4);
    if (!at) return kit.look;
    // (The near sea and the waters she lies in are hers already: the next is the one found.)
    const map = areasOf(kit.st.g.plan), cell = key(Math.floor(at.x), 0, Math.floor(at.z)), here = map.at(at.x, at.z);
    contentOf(kit.st.e, areas)?.begin(map, (i) => (i < NEAR_AREAS || i === here ? 1 : 0), cell);
    const [dx, dz] = directionOf(at.heading);
    return helmScene(kit, 'new-area-far', ['galleon'], at, { x: at.x + dx * 60, z: at.z + dz * 60 }, { hull: 2, guns: 2, sails: 1 }, 30)?.look ?? kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
