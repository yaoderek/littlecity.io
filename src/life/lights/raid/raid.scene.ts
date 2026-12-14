// `?empire=new&ready=raid` (Fighting 03b): the first raid, seen. From the trader's scene: her deals done when she
// lands (the first deal is what brings the first raid), a Mill raised 8 columns from the beach they will land on,
// no defence, played to midday until the raid sets out 5 s after the page opens; 300 gold.

import { defineScene } from '@/app/ready/scene';
import { raidAtMidday, raise, spotAt } from '../fighting/raiders/scenes';
import { beachOf, dealsDone } from './raid-scenes';

/** Columns from the beach to the Mill. */
const MILL_FROM_BEACH = 8;

export default defineScene({
  id: 'raid',
  name: 'The first raid',
  sees: 'Midday, the first raid: the bell 5 s after it opens, red-and-white sails off the shore, the Mill 8 columns from their beach; no defence, 300 gold.',
  from: 'trader',
  make({ st }) {
    dealsDone(st);
    const beach = beachOf(st);
    const mill = beach ? raise(st, 'windmill', spotAt(st, beach, MILL_FROM_BEACH), 2) : null;
    raidAtMidday(st, () => {}, 5);
    st.grant({ setGold: 300, setBlocks: 12 });
    st.e.touched(st.play);
    const a = mill ?? beach ?? { x: st.fire.x, z: st.fire.z };
    const b = beach ?? a;
    return { x: (a.x + b.x) / 2 + 0.5, z: (a.z + b.z) / 2 + 0.5, zoom: 2 };
  },
});
