// `?empire=new&ready=boat-oil`: the first boat's third step (Sea 16). Mended and lying at her pier, nothing
// aboard, 100 gold: the lamp oil's crate is the one thing marked.

import { defineScene } from '@/app/ready/scene';
import { keptOf, STEPS, taughtBefore } from '@/ui/lights/guide/steps';
import { boatLook, herPier, tellSea, wrecked } from './scenes';

export default defineScene({
  id: 'boat-oil',
  name: 'No lamp oil aboard',
  sees: 'Chapter 3, the boat mended at her pier, no kit aboard, 100 gold. The lamp oil\'s crate is marked and the note says she cannot leave the light without it; the spyglass and the grapnel keep quieter tags.',
  from: 'voyage',
  make({ st, state, seed }) {
    wrecked(st, 250);
    if (!herPier(st, seed)) throw new Error('boat-oil: no run of three Docks by the wreck counts as her pier');
    st.e.repairBoat();
    st.grant({ setGold: 100, setBlocks: 12 });
    tellSea(st);
    st.look();
    // (The guide as a player here has it: earlier chapters taught, chapter 3's card read: the boat's step is the note.)
    state.guide = keptOf({ taught: new Set([...taughtBefore(STEPS, 3), 'chapter-3']), showing: null, shownFor: 0 }, false);
    return boatLook(st, seed);
  },
});
