// `?empire=new&ready=dock-guide` (Slice 04): her boat mended (on the sand, as the first half hour has it), no dock
// of hers: the note says "Build a dock for your boat", the Dock is ringed on the bar and three pale squares lie on
// the water off the shore where a dock works.

import { boatLook, tellSea, wrecked } from '@/life/lights/sea/scenes';
import { keptOf, STEPS, taughtBefore } from '@/ui/lights/guide/steps';
import { defineScene } from '../scene';

export default defineScene({
  id: 'dock-guide',
  name: 'Build a dock for your boat',
  sees: 'The boat mended, no dock of hers, 200 gold and 12 Blocks: the Dock ringed, three pale squares on the water.',
  from: 'voyage',
  make({ st, state, seed }) {
    wrecked(st, 200);
    // (WRITTEN, as a player has it here: the mend paid and her oil aboard with it.)
    const s = st.e.snapshot() as { boatRepaired?: boolean; sea: { kit: Record<'oil', boolean> } };
    s.boatRepaired = true;
    s.sea.kit = { oil: true };
    st.e = st.fresh(s);
    tellSea(st);
    st.look();
    st.grant({ setBlocks: 12 });
    state.guide = keptOf({ taught: new Set([...taughtBefore(STEPS, 3), 'boat-mend']), showing: null, shownFor: 0 }, false);
    return boatLook(st, seed);
  },
});
