// `?empire=new&ready=orchard-sold` (Slice 04c): her orchard's apples have just sold at her stall. The note says
// "Build what the Almanac shows to earn Blocks and gold and unlock new buildings. Or explore and find out.", the
// Almanac's button breathes on the right; the Missions under it.

import { overTown, stallTown } from '@/life/lights/home/scenes/first-sale.scene';
import { defineScene } from '../scene';

/** The start's steps a town whose orchard sells is past (the guide's own memory, as the save keeps it). */
export const PAST_ORCHARD: readonly string[] = ['roof', 'house-2', 'almanac', 'missions', 'stall', 'stall-empty'];

export default defineScene({
  id: 'orchard-sold',
  name: 'The orchard sells',
  sees: 'Homes, an orchard and a stall, its first apples just sold: the note says to build what the Almanac shows or explore, the Almanac button breathing.',
  from: 'night',
  make({ st, state, look }) {
    const { built, stall } = stallTown(st);
    // On to the first sale, and a little after it.
    for (let i = 0; i < 1600 && st.e.gold <= 0; i++) st.tick(0.25);
    st.tick(2);
    st.look();
    state.guide = { v: 1, taught: [...PAST_ORCHARD], off: false };
    return overTown(st, built, stall, look);
  },
});
