// `?empire=new&ready=set-sail` (Slice 04d): her boat just mended (Home 32: no dock asked for first), no shipyard: the note says
// "Set sail and get exploring! Take the helm of your boat." with the hand at her wheel, and the Missions lead with it.

import { herPier, tellSea } from '@/life/lights/sea/scenes';
import { keptOf, STEPS, taughtBefore } from '@/ui/lights/guide/steps';
import { defineScene } from '../scene';

export default defineScene({
  id: 'set-sail',
  name: 'Set sail and get exploring',
  sees: 'The boat mended at her new dock, a little gold: the note says set sail and explore, the hand at her wheel.',
  from: 'voyage',
  make({ st, state, seed, look }) {
    tellSea(st);
    if (!st.e.boat.pier) herPier(st, seed);
    st.grant({ setGold: 12, setBlocks: 6 });
    state.guide = keptOf({ taught: new Set([...taughtBefore(STEPS, 3), 'boat-mend', 'dock', 'bread-sold']), showing: null, shownFor: 0 }, false);
    return { x: st.fire.x + 0.5, z: st.fire.z + 0.5, zoom: Math.min(look.zoom, 2.2) };
  },
});
