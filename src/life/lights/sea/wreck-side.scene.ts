// `?empire=new&ready=wreck-side` (Sea 25): she lies beside a wreck she sees, not a column off it. The fitted first
// boat at the helm alongside the wreck nearest home, her bow along it, a third of a column of water between her
// hull and its own: hold W and she slides past it close, stopped by nothing but what is drawn. (Before, a ring of
// whole columns round the wreck held her a column and more off its side, in open water.)

import { defineScene } from '@/app/ready/scene';
import { directionOf, HULL } from '@/empire/voyage/sailing';
import { depthIn } from '@/empire/voyage/solid';
import { solidOf, WRECK_PAD } from '@/empire/voyage/voyage';
import { wreckBox } from '@/empire/voyage/wreck';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { fitted, homeBerth } from './scenes';

/** Water between her hull and the wreck's as drawn (columns). */
export const WRECK_SIDE_GAP = 0.3;

export default defineScene({
  id: 'wreck-side',
  name: 'Alongside a wreck',
  sees: 'At the helm alongside a wreck, a third of a column off its hull: hold W and she slides past it close; nothing unseen holds her off.',
  from: 'voyage',
  make({ st, state, seed, look }) {
    fitted(st);
    const height = st.g.terrain.height;
    const b = homeBerth(st, seed);
    const wrecks = st.g.plan.finds.filter((f) => f.kind === 'wreck').sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z));
    const { solid } = solidOf(EMPIRE_SIZE, height, [], wrecks);
    for (const f of wrecks) {
      const w = wreckBox(height, EMPIRE_SIZE, f, seed);
      const [fx, fz] = directionOf(w.heading);
      const off = w.beam / 2 + WRECK_PAD + HULL[1] / 2 + WRECK_SIDE_GAP;
      for (const side of [1, -1]) {
        // Abreast of the wreck toward its bow (its reef), her own bow along it the other way, out to sea.
        const heading = (w.heading + 180) % 360;
        const x = w.x - fz * off * side + fx * 1, z = w.z + fx * off * side + fz * 1;
        if (depthIn(solid, { x, z, heading, long: HULL[0], beam: HULL[1] }) > 0) continue;
        state.voyage = { x, z, heading };
        return { x, z, zoom: 2.6, on: 'boat' };
      }
    }
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
