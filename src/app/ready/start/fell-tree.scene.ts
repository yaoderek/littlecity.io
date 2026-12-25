// `?empire=new&ready=fell-tree` (Slice 04c): (Home 32) her boat mended, home from her first sail with two Blocks,
// the Almanac's note read. (Home 17) The note says "Hover a tree and click it to chop it down for a Block." with the hand on the
// nearest tree; "Fell a tree" is in the Missions on the right. Nothing in hand but Auto: a tree under the pointer wears
// the axe, and a left-click chops it down.

import { overTown, stallTown } from '@/life/lights/home/scenes/first-sale.scene';
import { defineScene } from '../scene';
import { PAST_ORCHARD } from './orchard-sold.scene';

export default defineScene({
  id: 'fell-tree',
  name: 'Fell a tree',
  sees: 'Homes, an orchard and a selling stall, her boat mended and sailed, two Blocks: the note asks her to hover a tree and click it to chop it down, the hand on the nearest.',
  from: 'night',
  make({ st, state, look }) {
    const { built, stall } = stallTown(st);
    for (let i = 0; i < 1600 && st.e.gold <= 0; i++) st.tick(0.25);
    st.tick(2);
    // (WRITTEN, as a player has it here: the mend paid.)
    const s = st.e.snapshot() as { boatRepaired?: boolean };
    s.boatRepaired = true;
    st.e = st.fresh(s);
    st.look();
    st.grant({ setBlocks: 2 });
    // (Slice 04f) Past the bread chain's steps too (Slice 04e put them before the felling): the note here is the felling's.
    state.guide = { v: 1, taught: [...PAST_ORCHARD, 'more', 'bread-field', 'bread-mill', 'bread-bakery', 'bread-sold', 'boat-mend', 'set-sail', 'bring-home'], off: false };
    return overTown(st, built, stall, look);
  },
});
