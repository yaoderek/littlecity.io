// `?empire=new&ready=yard-guide` (Slice 04): her boat mended at her dock, the dock clicked, no shipyard: the note
// asks for the shipyard's first part ("a long dock into the water"), the Dock is ringed and the part's twelve
// squares lie pale on the water where the whole yard fits.

import { herPier, tellSea } from '@/life/lights/sea/scenes';
import { keptOf, STEPS, taughtBefore } from '@/ui/lights/guide/steps';
import { defineScene } from '../scene';

export default defineScene({
  id: 'yard-guide',
  name: 'Build a shipyard, part by part',
  sees: 'The boat at her dock, the dock clicked, 600 gold and 40 Blocks: the shipyard’s first part asked, its squares pale on the water.',
  from: 'voyage',
  make({ st, state, seed, look }) {
    tellSea(st);
    if (!st.e.boat.pier) herPier(st, seed);
    st.grant({ setGold: 600, setBlocks: 40 });
    state.guide = keptOf({ taught: new Set([...taughtBefore(STEPS, 3), 'boat-mend', 'dock', 'dock-click']), showing: null, shownFor: 0 }, false);
    return { x: st.fire.x + 0.5, z: st.fire.z + 0.5, zoom: Math.min(look.zoom, 2.2) };
  },
});
