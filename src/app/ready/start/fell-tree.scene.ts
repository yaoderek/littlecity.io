// `?empire=new&ready=fell-tree` (Slice 04c): her orchard sells, the Almanac's note read, the mend's gold still
// coming in. The note says "Hover over a tree and click it to fell it for Blocks." with the arrow over the nearest
// tree; "Fell a tree" leads the Missions on the right.

import { overTown, stallTown } from '@/life/lights/home/scenes/first-sale.scene';
import { defineScene } from '../scene';
import { PAST_ORCHARD } from './orchard-sold.scene';

export default defineScene({
  id: 'fell-tree',
  name: 'Fell a tree',
  sees: 'Homes, an orchard and a selling stall, gold short of the mend: the note asks her to hover over a tree and click it, the arrow over the nearest tree.',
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
