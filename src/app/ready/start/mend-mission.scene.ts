// `?empire=new&ready=mend-mission` (Slice 04b): two houses up, the Almanac looked in, the mend asked for with no gold.
// The Missions on the right lead with "Place a market stall", the mend under it; the note says "Not enough gold. To
// earn gold, place a market stall anywhere." and the Stall is ringed on the bar.

import { FIRST_DAWN } from '@/empire/lights/sky';
import { defineScene } from '../scene';

export default defineScene({
  id: 'mend-mission',
  name: 'The mend asked for, too little gold',
  sees: 'Two houses, no gold: the Missions on the right, the note says to place a market stall anywhere, the Stall ringed.',
  from: 'night',
  make({ st, state, look }) {
    st.tickTo(FIRST_DAWN + 20);
    st.look();
    st.tick(2);
    // The guide is past the Almanac and the mission's click (WRITTEN: the guide's own memory, as the save keeps it).
    state.guide = { v: 1, taught: ['roof', 'house-2', 'almanac', 'missions'], off: false };
    return { ...look, zoom: 2.6 };
  },
});
