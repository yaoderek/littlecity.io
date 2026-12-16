// `?empire=new&ready=fell-tree` (Slice 04c): her orchard sells, the Almanac's note read, the mend's gold still
// coming in. (Slice 04d) The note says "Pick the Axe in Tools, then click a tree to fell it for a Block." with the
// hand at the Tools tab (then the Axe, then the nearest tree); "Fell a tree" leads the Missions on the right.

import { overTown, stallTown } from '@/life/lights/home/scenes/first-sale.scene';
import { defineScene } from '../scene';
import { PAST_ORCHARD } from './orchard-sold.scene';

export default defineScene({
  id: 'fell-tree',
  name: 'Fell a tree',
  sees: 'Homes, an orchard and a selling stall, gold short of the mend: the note asks her to pick the Axe in Tools and click a tree.',
  from: 'night',
  make({ st, state, look }) {
    const { built, stall } = stallTown(st);
    for (let i = 0; i < 1600 && st.e.gold <= 0; i++) st.tick(0.25);
    st.tick(2);
    st.look();
    state.guide = { v: 1, taught: [...PAST_ORCHARD, 'more'], off: false };
    return overTown(st, built, stall, look);
  },
});
