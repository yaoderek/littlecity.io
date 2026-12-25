// `?empire=new&ready=claim-land` (Home 36): two houses up and a tree felled. The land no light reaches lies in dusk, the
// light's edge glows, and one square by it is pale: "You can only build on lit land. A house claims more." The House held
// there shows how far its light would reach; held in the dark, it is refused in red and says why.

import { FIRST_DAWN } from '@/empire/lights/sky';
import { defineScene } from '../scene';

export default defineScene({
  id: 'claim-land',
  name: 'Claim new ground',
  sees: 'The dark land beyond the light plainly darker, the light’s edge aglow, a pale square by it for a house: put there, its light rolls out over new ground.',
  from: 'night',
  make({ st, state, look }) {
    st.tickTo(FIRST_DAWN + 20);
    st.look();
    st.tick(2);
    st.grant({ setBlocks: 6 });
    state.guide = { v: 1, taught: ['roof', 'house-2', 'fell'], off: false };
    return { ...look, zoom: 2 };
  },
});
