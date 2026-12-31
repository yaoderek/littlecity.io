// `?empire=new&ready=quiet-start` (Home 36; Slice 04c's `orchard-sold`): her orchard's apples have just sold at her stall,
// and the guide falls silent. No note, no hand, no ring. The Missions on the right hold what she could do, the mend first;
// a mission starts when she clicks it, and is let go of by a click.

import { overTown, stallTown } from '@/life/lights/home/scenes/first-sale.scene';
import { defineScene } from '../scene';

/** The start's steps a town whose orchard sells is past (the guide's own memory, as the save keeps it). */
export const PAST_ORCHARD: readonly string[] = ['roof', 'house-2', 'fell', 'claim', 'stall', 'stall-empty', 'house-near'];

export default defineScene({
  id: 'quiet-start',
  name: 'The guide falls silent',
  sees: 'Homes, an orchard and a stall, its first apples just sold: nothing is asked of her. The Missions list what she could do; one starts when clicked.',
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
