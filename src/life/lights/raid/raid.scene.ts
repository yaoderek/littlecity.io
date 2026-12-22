// `?empire=new&ready=raid` (Fighting 03b): the first raid, seen. From the trader's scene: her deals done when she
// lands (the first deal is what brings the first raid), a Mill raised 8 columns from the beach they will land on,
// no defence, played to midday; the sails are in sight as the page opens and ashore within 20 s; 300 gold.

import { defineScene } from '@/app/ready/scene';
import { raidInSight, raise, spotAt } from '../fighting/raiders/scenes';
import { beachOf, dealsDone } from './raid-scenes';

/** Columns from the beach to the Mill. */
const MILL_FROM_BEACH = 8;

export default defineScene({
  id: 'raid',
  name: 'The first raid',
  sees: 'Midday, the first raid: red-and-white sails off the shore as it opens, ashore within 20 s, the Mill 8 columns from their beach; no defence, 300 gold.',
  from: 'trader',
  make({ st }) {
    dealsDone(st);
    const beach = beachOf(st);
    if (beach) raise(st, 'windmill', spotAt(st, beach, MILL_FROM_BEACH), 2);
    raidInSight(st, () => {});
    st.grant({ setGold: 300, setBlocks: 12 });
    st.e.touched(st.play);
    // (Fighting 26b) On the beach they land on, whatever the world.
    const at = beach ?? { x: st.fire.x + 0.5, z: st.fire.z + 0.5 };
    return { x: at.x, z: at.z, zoom: 2 };
  },
});
