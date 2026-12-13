// The price seen, prepared: `?empire=new&ready=price` (Lighthouses, order 05). The voyage's scene (chapter 3)
// with Firstlight lit and 2 of the Dry Lamp's 4 casks already carried up, 2,000 gold and 30 blocks, the fitted
// first boat lying at her home berth with nothing aboard: the two casks still owed stand on the pier's end by
// her ("Load 2 casks of oil · 100 gold"); load them, take the helm, lie off number 2, "Carry up 2 casks", then
// "Relight The Dry Lamp · 600 gold" and its gift named once.
//
// WRITTEN into the save the scene starts from, never paid for (firstlight.scene.ts, `lieOff`): number 1 lit
// without its gift, the two casks set down, her gold; and the way out to number 2 is seen, as it is by a boat
// that has been there twice. Then she is laid back at her berth, and the blocks are written (`grant`).

import { defineScene } from '@/app/ready/scene';
import { homeBerth } from '@/life/lights/sea/scenes';
import { lieOff } from './firstlight/firstlight.scene';

/** The lighthouse part paid, the casks already carried up to it, her gold and her blocks. */
export const N = 2;
export const UP = 2;
export const GOLD = 2000;
export const BLOCKS = 30;

export default defineScene({
  id: 'price',
  name: 'The price seen',
  sees: 'Firstlight lit, 2 of the Dry Lamp\'s 4 casks carried up, 2,000 gold, 30 blocks; the boat at her berth, nothing aboard, two casks of oil on the pier by her. Tap them: "Load 2 casks of oil · 100 gold".',
  from: 'voyage',
  make(kit) {
    const { st, state, seed } = kit;
    const was = state.voyage;
    lieOff(kit, { n: N, gold: GOLD, lit: [1], given: { oil: UP } });
    // Back at her berth, as the voyage's scene left her (no pose kept: the sea lays her at her berth).
    if (was === undefined) delete state.voyage;
    else state.voyage = was;
    st.grant({ setBlocks: BLOCKS });
    const berth = homeBerth(st, seed);
    return { x: berth.x, z: berth.z, zoom: 2.6, on: 'boat' };
  },
});
