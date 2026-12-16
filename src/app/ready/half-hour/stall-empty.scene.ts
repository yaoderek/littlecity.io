// `?empire=new&ready=stall-empty` (Slice 04): her first roof up and her Stall beside it, nothing for it to sell. The
// note says "Your stall has nothing to sell. Grow something for it"; the Orchard's plot is pencilled pale on the
// ground beside her house and the Tree is ringed on the bar.

import { FIRST_DAWN } from '@/empire/lights/sky';
import { type Piece } from '../../lights-ready';
import { defineScene } from '../scene';

/** Where the Stall may go beside the first house (seed 7's columns first; the next that fits on another seed). */
const SPOTS: readonly (readonly [number, number])[] = [[81, 92], [81, 91], [77, 94], [80, 94], [76, 90], [75, 93]];

export default defineScene({
  id: 'stall-empty',
  name: 'A stall with nothing to sell',
  sees: 'The first house and a Stall beside it, nothing to sell: the note asks for an orchard, its plot pale on the ground, the Tree ringed.',
  // (From the first night's scene, its house up; played on to the next morning: a 'fresh' scene keeps nothing built.)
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
    // (Slice 04f) The guide past the steps before it (WRITTEN: the guide's own memory, as the save keeps it): the note
    // here is the orchard's, not "Check the Almanac".
    state.guide = { v: 1, taught: ['roof', 'house-2', 'almanac', 'missions', 'stall'], off: false };
    const at = st.at.get('stall-first')?.[0] ?? [st.fire.x, st.fire.z];
    return { x: at[0] + 0.5, z: at[1] + 1.5, zoom: 2.6 };
  },
});
