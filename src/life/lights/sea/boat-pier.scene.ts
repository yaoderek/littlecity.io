// `?empire=new&ready=boat-pier`: the first boat's pier step (Sea 16; Slice 04's order). Chapter 3, the boat
// mended where she lies on the sand (her lamp oil aboard with the mend), no pier of hers, 250 gold and Blocks for
// a pier: the pier is the step, three squares are marked in the water, and she comes round to it by herself.

import { defineScene } from '@/app/ready/scene';
import { keptOf, STEPS, taughtBefore } from '@/ui/lights/guide/steps';
import { boatLook, goldTo, tellSea, wrecked } from './scenes';

export default defineScene({
  id: 'boat-pier',
  name: 'Her boat needs a pier',
  sees: 'Chapter 3, the boat mended on the beach, no pier, 250 gold, 12 Blocks. The note asks for three Docks in a row out from the shore; three squares are marked in the water.',
  from: 'voyage',
  make({ st, state, seed }) {
    wrecked(st, 250);
    // (Slice 04) Mended where she lies, no pier first: the oil comes aboard with the mend.
    st.e.repairBoat();
    st.grant({ setBlocks: 12 });
    goldTo(st, 250);
    tellSea(st);
    st.look();
    // (The guide as a player here has it: earlier chapters taught, chapter 3's card read: the boat's step is the note.)
    state.guide = keptOf({ taught: new Set([...taughtBefore(STEPS, 3), 'chapter-3']), showing: null, shownFor: 0 }, false);
    return boatLook(st, seed);
  },
});
