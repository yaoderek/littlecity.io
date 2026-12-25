// `?empire=new&ready=first-launch` (Sea 46): the gold for the mend in hand and the wreck on the beach before the camera; the
// mend is paid for as the page comes up, so its last strokes and her slide into the water are seen, and she can be clicked.

import { layBeach } from '@/life/lights/beach';
import { keptOf, STEPS, taughtBefore } from '@/ui/lights/guide/steps';
import { defineScene } from '../scene';

export default defineScene({
  id: 'first-launch',
  name: 'The boat mended: take her helm at once',
  sees: 'The mend just paid for: hammers, then she slides down the beach into the water and the hand taps on her. Click her at any moment.',
  from: 'town',
  make({ st, state, seed, look }) {
    st.grant({ setGold: st.e.boat.cost + 20, setBlocks: 6 });
    state.guide = keptOf({ taught: new Set([...taughtBefore(STEPS, 3), 'bread-sold']), showing: null, shownFor: 0 }, false);
    const w = layBeach(st.g.terrain, st.g.plan.landing, seed).wreck;
    return { x: w.x, z: w.z, zoom: Math.max(look.zoom, 2.6) };
  },
  up(lc) {
    // (Once the world is on the screen: the loading drawing takes the first moments.)
    const pay = (): void => void (document.querySelector('.lc-loading') ? setTimeout(pay, 200) : lc.lights?.repairBoat());
    setTimeout(pay, 600);
  },
});
