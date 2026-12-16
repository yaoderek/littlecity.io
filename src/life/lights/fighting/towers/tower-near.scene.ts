// `?empire=new&ready=tower-near` (Fighting 16): a near one-gun lookout against her first boat. The Drowned Reach's east
// tower (a Red Sails tower of the near regions, one gun, ARMOUR.near), by day: she at the helm of her first boat, its
// long gun fitted, NEAR columns off it, her bow on it. A quick first taking: a few strikes and its gun falls.

import { defineScene } from '@/app/ready/scene';
import { helmScene } from '../foes/grey-navy/grey-patrol.scene';
import { spotOffTower } from './off-tower.scene';

/** The tower and how far off it she lies (inside its sight and her long gun's reach of its foot). */
export const NEAR_TOWER = { id: 'drowned-east', off: 16 } as const;

export default defineScene({
  id: 'tower-near',
  name: 'A near lookout tower against her first boat',
  sees: 'At the helm of her first boat by day, its long gun fitted, 16 columns off a near Red Sails lookout (one gun): its brazier flares, its gun turns to her under a red pin; a few of her balls crack its tower and the gun falls.',
  from: 'voyage',
  make(kit) {
    const at = spotOffTower(kit, NEAR_TOWER.id, NEAR_TOWER.off);
    if (!at) return kit.look;
    const r = helmScene(kit, 'tower-near', [], at, { x: at.tower.x + 0.5, z: at.tower.z + 0.5 }, { hull: 0, guns: 0, sails: 0 });
    if (!r) return kit.look;
    at.lit();
    kit.state.seaWondersSeen = (kit.st.g.plan.wonders ?? []).map((w) => w.id);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
