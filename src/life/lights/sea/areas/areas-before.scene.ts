// `?empire=new&ready=areas-before` (Sea 49): a save from before there were areas. She had sailed through the near sea and far
// out: past the Greenwood and the World Tree, round by the Sea Wall and the Floating Isles to the Red Sails' waters.

import { defineScene } from '@/app/ready/scene';
import { SAIL_SIGHT, sweep } from '@/empire/voyage/voyage';
import { boatAt } from '../chart/found';
import { fitted, homeBerth } from '../scenes';

/** Her voyages, corner to corner (columns of the chart). */
const WAY = [[330, 340], [300, 250], [390, 200], [480, 100], [560, 100], [600, 230], [580, 330], [660, 420], [640, 560], [560, 680], [470, 640], [420, 560], [430, 470]] as const;

export default defineScene({
  id: 'areas-before',
  name: 'An old save finds its areas',
  sees: 'A save from before there were areas, its boat long at sea. A moment after it opens, one line says how many areas she had already sailed and the gold for them, and the coins fly to the count. M: they are named on the map, and no water she never sailed is.',
  from: 'voyage',
  make({ st, state, seed, look }) {
    fitted(st);
    const b = homeBerth(st, seed);
    let from: { x: number; z: number } = { x: b.x, z: b.z };
    for (const [x, z] of WAY) {
      sweep(st.field, from, { x, z }, SAIL_SIGHT);
      from = { x, z };
    }
    // WRITTEN: she has cast off before, as a save that sailed so far says.
    const s = st.e.snapshot() as { sea?: { sailed?: boolean } };
    if (s.sea) s.sea.sailed = true;
    st.e = st.fresh(s as unknown as Record<string, unknown>);
    st.look();
    const at = boatAt(st, { x: b.x, z: b.z }, { x: 330, z: 340 });
    if (at) state.voyage = at;
    return look;
  },
});
