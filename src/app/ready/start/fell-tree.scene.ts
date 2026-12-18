// `?empire=new&ready=fell-tree` (Slice 04c): her orchard sells, the Almanac's note read, the mend's gold still
// coming in. (Home 17) The note says "Hover a tree and click it to chop it down for a Block." with the hand on the
// nearest tree; "Fell a tree" leads the Missions on the right. Nothing in hand but Auto: a tree under the pointer wears
// the axe, and a left-click chops it down.

import { overTown, stallTown } from '@/life/lights/home/scenes/first-sale.scene';
import { defineScene } from '../scene';
import { PAST_ORCHARD } from './orchard-sold.scene';

export default defineScene({
  id: 'fell-tree',
  name: 'Fell a tree',
  sees: 'Homes, an orchard and a selling stall, gold short of the mend: the note asks her to hover a tree and click it to chop it down, the hand on the nearest.',
  from: 'night',
  make({ st, state, look }) {
    const { built, stall } = stallTown(st);
    for (let i = 0; i < 1600 && st.e.gold <= 0; i++) st.tick(0.25);
    st.tick(2);
    st.look();
    // (Slice 04f) Past the bread chain's steps too (Slice 04e put them before the felling): the note here is the felling's.
    state.guide = { v: 1, taught: [...PAST_ORCHARD, 'more', 'bread-field', 'bread-mill', 'bread-bakery', 'bread-sold'], off: false };
    return overTown(st, built, stall, look);
  },
});
