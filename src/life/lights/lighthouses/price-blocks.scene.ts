// The block half of the price, prepared: `?empire=new&ready=price-blocks` (Lighthouses, order 05b). The voyage's
// scene (chapter 3) with Firstlight and the Dry Lamp lit and 20 of the Fallen Tower's 40 blocks already carried
// up (two courses at its foot), 2,000 gold and 30 blocks, the fitted first boat lying at her home berth with
// nothing aboard: the next boatload stands as a pile on the pier's end by her ("Load 10 blocks"); load it, take
// the helm, lie off number 3, "Carry up 10 blocks" and a third course is laid.
//
// WRITTEN into the save the scene starts from, never paid for (firstlight.scene.ts, `lieOff`), as ./price.scene.ts:
// numbers 1 and 2 lit without their gifts, the two boatloads set down, her gold; the way out to number 3 is
// seen. Then she is laid back at her berth, and her blocks are written (`grant`).

import { defineScene } from '@/app/ready/scene';
import { homeBerth } from '@/life/lights/sea/scenes';
import { lieOff } from './firstlight/firstlight.scene';

/** The lighthouse part paid, the blocks already carried up to it, her gold and her blocks. */
export const N = 3;
export const UP = 20;
export const GOLD = 2000;
export const BLOCKS = 30;

export default defineScene({
  id: 'price-blocks',
  name: 'The price in blocks',
  sees: 'Firstlight and the Dry Lamp lit, 20 of the Fallen Tower\'s 40 blocks carried up, 2,000 gold, 30 blocks; the boat at her berth, nothing aboard, a pile of cut blocks on the pier by her. Tap it: "Load 10 blocks".',
  from: 'voyage',
  make(kit) {
    const { st, state, seed } = kit;
    const was = state.voyage;
    lieOff(kit, { n: N, gold: GOLD, lit: [1, 2], given: { blocks: UP } });
    // Back at her berth, as the voyage's scene left her (no pose kept: the sea lays her at her berth).
    if (was === undefined) delete state.voyage;
    else state.voyage = was;
    st.grant({ setBlocks: BLOCKS });
    const berth = homeBerth(st, seed);
    return { x: berth.x, z: berth.z, zoom: 2.6, on: 'boat' };
  },
});
