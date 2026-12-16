// `?empire=new&ready=stall-empty` (Slice 04): her first roof up and her Stall beside it, nothing for it to sell. The
// note says "Your stall has nothing to sell. Grow something for it"; the Orchard's plot is pencilled pale on the
// ground beside her house and the Tree is ringed on the bar.

import { TOWN, type Piece } from '../../lights-ready';
import { defineScene } from '../scene';

/** Where the Stall may go beside the first house (seed 7's columns first; the next that fits on another seed). */
const SPOTS: readonly (readonly [number, number])[] = [[81, 92], [81, 91], [77, 94], [80, 94], [76, 90], [75, 93]];

export default defineScene({
  id: 'stall-empty',
  name: 'A stall with nothing to sell',
  sees: 'The first house and a Stall beside it, nothing to sell: the note asks for an orchard, its plot pale on the ground, the Tree ringed.',
  from: 'fresh',
  make({ st }) {
    st.build(TOWN.filter((p) => p.phase === 'first'));
    st.look();
    st.e.buySpecial('stall');
    for (const c of SPOTS) {
      const stall: Piece = { id: 'stall-first', kind: 'stall', cols: [c], phase: 'town' };
      if (st.build([stall]).length) break;
    }
    st.look();
    st.tick(2);
    const at = st.at.get('stall-first')?.[0] ?? [st.fire.x, st.fire.z];
    return { x: at[0] + 0.5, z: at[1] + 1.5, zoom: 2.6 };
  },
});
