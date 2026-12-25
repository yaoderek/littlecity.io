// `?empire=new&ready=fell-tree` (Slice 04c; Home 36: in the guided part, after the second house): the note asks her to click
// a tree, the hand on the nearest. Under the pointer it wears the axe; a left-click chops it, and its Block flies to the count.

import { FIRST_DAWN } from '@/empire/lights/sky';
import { defineScene } from '../scene';

export default defineScene({
  id: 'fell-tree',
  name: 'Chop a tree',
  sees: 'Two houses up: the note asks her to click a tree, the hand on the nearest.',
  from: 'night',
  make({ st, state, look }) {
    st.tickTo(FIRST_DAWN + 20);
    st.look();
    st.tick(2);
    state.guide = { v: 1, taught: ['roof', 'house-2'], off: false };
    return { ...look, zoom: 2.4 };
  },
});
