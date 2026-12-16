// `?empire=new&ready=dock-gone` (Slice 04f): her boat mended, her dock built and then taken up again, as a player did
// (Derek, 2026-12-16: "a player built a dock, then deleted the old dock and the boat, and the tutorial says build
// another dock in the same spot"). Her boat lies afloat where she was, her wheel's tag over her; no dock is asked for
// and no square is marked: the note says "Set sail and get exploring!", the Missions lead with it.

import { herPier, tellSea } from '@/life/lights/sea/scenes';
import { keptOf, STEPS, taughtBefore } from '@/ui/lights/guide/steps';
import { defineScene } from '../scene';

export default defineScene({
  id: 'dock-gone',
  name: 'Her dock taken up',
  sees: 'The boat mended, her dock built and taken up again: she lies afloat with her wheel’s tag; the note says set sail, no dock asked.',
  from: 'voyage',
  make({ st, state, seed, look }) {
    tellSea(st);
    const run = st.e.boat.pier ? null : herPier(st, seed);
    st.grant({ setGold: 12, setBlocks: 6 });
    // Taken up, as her right-click takes it up (the guide had seen it built: the step is taught).
    for (const q of run ?? []) st.b.erase(q.x, 0, q.z);
    st.look();
    state.guide = keptOf({ taught: new Set([...taughtBefore(STEPS, 3), 'boat-mend', 'dock', 'bread-sold']), showing: null, shownFor: 0 }, false);
    return { x: st.fire.x + 0.5, z: st.fire.z + 0.5, zoom: Math.min(look.zoom, 2.2) };
  },
});
