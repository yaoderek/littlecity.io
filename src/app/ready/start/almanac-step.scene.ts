// `?empire=new&ready=almanac-step` (Slice 04b): two houses up by the fire, the morning after the first night. The note
// says "Check the Almanac to learn new buildings. Each new building you discover pays gold and Blocks."; the
// Almanac's button on the right breathes and is ringed, the Missions under it.

import { FIRST_DAWN } from '@/empire/lights/sky';
import { defineScene } from '../scene';

export default defineScene({
  id: 'almanac-step',
  name: 'Two houses: the Almanac asked for',
  sees: 'Two houses by the fire; the note asks her to check the Almanac, its button on the right pulsing, the Missions under it.',
  // (From the first night's scene, its house up (two Blocks wide: two houses); played on to the next morning.)
  from: 'night',
  make({ st, state, look }) {
    st.tickTo(FIRST_DAWN + 20);
    st.look();
    st.tick(2);
    // The guide is past the roof and the second house (WRITTEN: the guide's own memory, as the save keeps it).
    state.guide = { v: 1, taught: ['roof', 'house-2'], off: false };
    return { ...look, zoom: 2.6 };
  },
});
