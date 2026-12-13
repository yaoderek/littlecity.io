// `?empire=new&ready=boat-pier`: the first boat's first step (Sea 16). Chapter 3, the boat wrecked on the beach,
// no pier of hers, 250 gold and Blocks for a pier: the wreck asks for a pier, three squares are marked in the water.

import { defineScene } from '@/app/ready/scene';
import { keptOf, STEPS, taughtBefore } from '@/ui/lights/guide/steps';
import { boatLook, tellSea, wrecked } from './scenes';

export default defineScene({
  id: 'boat-pier',
  name: 'Her boat needs a pier',
  sees: 'Chapter 3, the boat still wrecked on the beach, no pier, 250 gold, 12 Blocks. The wreck wears a small drawn pier; the note asks for three Docks in a row out from the shore; three squares are marked in the water.',
  from: 'voyage',
  make({ st, state, seed }) {
    wrecked(st, 250);
    st.grant({ setBlocks: 12 });
    tellSea(st);
    st.look();
    // (The guide as a player here has it: earlier chapters taught, chapter 3's card read: the boat's step is the note.)
    state.guide = keptOf({ taught: new Set([...taughtBefore(STEPS, 3), 'chapter-3']), showing: null, shownFor: 0 }, false);
    return boatLook(st, seed);
  },
});
