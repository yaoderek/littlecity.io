// `?empire=new&ready=first-ship` (2027-01-01): her Stall up and the gold for the mend there: the guide says "Mend your boat" by itself,
// the hand on the hammer over her; mended, one big "Sail" stands over her.

import { FIRST_DAWN } from '@/empire/lights/sky';
import { type Piece } from '../../lights-ready';
import { defineScene } from '../scene';

/** Where the Stall may go beside the first house (seed 7's columns first; the next that fits on another seed). */
const SPOTS: readonly (readonly [number, number])[] = [[81, 92], [81, 91], [77, 94], [80, 94], [76, 90], [75, 93]];

export default defineScene({
  id: 'first-ship',
  name: 'The first ship',
  sees: 'The note says to mend the boat, the hand on the hammer over her. Click it; then click the big Sail, and hold W.',
  from: 'night',
  make({ st, state }) {
    st.tickTo(FIRST_DAWN + 20);
    st.e.buySpecial('stall');
    for (const c of SPOTS) {
      const stall: Piece = { id: 'stall-first', kind: 'stall', cols: [c], phase: 'town' };
      if (st.build([stall]).length) break;
    }
    st.look();
    st.tick(2);
    st.grant({ setGold: 60 });
    state.guide = { v: 1, taught: ['roof', 'house-2', 'fell', 'claim', 'stall'], off: false };
    const at = st.at.get('stall-first')?.[0] ?? [st.fire.x, st.fire.z];
    return { x: at[0] + 0.5, z: at[1] + 1.5, zoom: 2.6 };
  },
});
