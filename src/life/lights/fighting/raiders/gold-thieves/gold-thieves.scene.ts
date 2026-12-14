// `?empire=new&ready=raid-thieves`: the gold thieves (Fighting 07a). From the `raid` scene: a keep raised 10
// columns up from the shore's Cannon, the next raid asked of the thieves, played to midday, 300 gold: a skiff of
// two out of the mist within ten seconds, straight for her gold, the keep's troop out after them.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { cannonOf, keepAt, raidAtMidday, spotAt } from '../scenes';
import thieves from './gold-thieves.rules';

export default defineScene({
  id: 'raid-thieves',
  name: 'A raid: gold thieves',
  sees: 'Midday, 300 gold: a skiff of two out of the mist within ten seconds, going for the gold; a keep 10 columns from the beach.',
  from: 'raid-cannon',
  make({ st, look }) {
    const beach = cannonOf(st) ?? st.fire;
    keepAt(st, spotAt(st, beach, 10, 2));
    raidAtMidday(st, () => contentOf(st.e, thieves)?.next());
    // WRITTEN: her gold put back to 300 (what she earned while the day came round to midday).
    st.grant({ setGold: 300 });
    st.e.touched(st.play);
    return { x: beach.x + 0.5, z: beach.z + 0.5, zoom: look?.zoom ?? 2 };
  },
});
