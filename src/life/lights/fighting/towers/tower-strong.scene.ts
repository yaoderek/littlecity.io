// `?empire=new&ready=tower-strong` (Fighting 16): a far two-gun lookout against her upgraded fleet. The Needle's tower
// (a Red Sails tower high on the tallest stack of the Stacks, two guns, armoured as the far towers are: ARMOUR), by
// day: she at the helm of her frigate OFF columns off it, her bow on it, a galleon and another frigate of hers astern
// (each with Hull 2, Guns 2 and Sails 1, as the Grey Court's patrol scene has them). Its brazier flares, its guns turn
// to her; their towers crack and crumble under her balls (chips), and each gun falls only at the strike that spends its
// armour: a real fight for a fleet.

import { defineScene } from '@/app/ready/scene';
import { helmScene } from '../foes/grey-navy/grey-patrol.scene';
import { REACH_OFF, spotOffTower } from './off-tower.scene';

export default defineScene({
  id: 'tower-strong',
  name: 'A far lookout tower against her upgraded fleet',
  sees: 'At the helm of her frigate by day 18 columns off a far Red Sails lookout on a stack (two armoured guns), a galleon and a frigate of hers astern (Hull, Guns and Sails upgraded): its brazier flares, its guns turn to her under red pins; her balls crack its towers a chip at a time before a gun falls.',
  from: 'launch',
  make(kit) {
    // (After World 10b's karst Stacks, a fleet laid 24 off drifts out of the tower's sight: laid at its gun reach.)
    const at = spotOffTower(kit, undefined, REACH_OFF);
    if (!at) return kit.look;
    const r = helmScene(kit, 'tower-strong', ['frigate', 'galleon', 'frigate'], at, { x: at.tower.x + 0.5, z: at.tower.z + 0.5 }, { hull: 2, guns: 2, sails: 1 });
    if (!r) return kit.look;
    at.lit();
    kit.state.seaWondersSeen = (kit.st.g.plan.wonders ?? []).map((w) => w.id);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
