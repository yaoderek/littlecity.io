// `?empire=new&ready=boat-mend`: the first boat's second step (Sea 16). Her pier built (three Docks, where the
// guide marks them), the wreck lying at it still broken, 250 gold: she wears the hammer and its price.

import { defineScene } from '@/app/ready/scene';
import { keptOf, STEPS, taughtBefore } from '@/ui/lights/guide/steps';
import { boatLook, herPier, tellSea, wrecked } from './scenes';

export default defineScene({
  id: 'boat-mend',
  name: 'The wreck at her pier',
  sees: 'Chapter 3, her pier of three Docks built, the wreck lying at it low in the water, 250 gold. She wears the hammer with "Mend 150" on its tag; a click mends her, watched.',
  from: 'voyage',
  make({ st, state, seed }) {
    wrecked(st, 250);
    if (!herPier(st, seed)) throw new Error('boat-mend: no run of three Docks by the wreck counts as her pier');
    st.grant({ setBlocks: 12 });
    tellSea(st);
    st.look();
    // (The guide as a player here has it: earlier chapters taught, chapter 3's card read: the boat's step is the note.)
    state.guide = keptOf({ taught: new Set([...taughtBefore(STEPS, 3), 'chapter-3']), showing: null, shownFor: 0 }, false);
    return boatLook(st, seed);
  },
});
