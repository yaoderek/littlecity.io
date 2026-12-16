// `?empire=new&ready=explored` (Sea 25): explored water shows. The voyage scene with a voyage already sailed: from
// her berth south-west past the lit water and round the islands south of home, the swath either side of her track
// explored as the boat explores it (the voyage's own `sweep`). The view stands far back over it: lit water in its
// blue, her track a lane of thin bright haze through the bank (seen, not hers), the unexplored under the whole mist.
// Press M: the same on the map.

import { defineScene } from '@/app/ready/scene';
import { SAIL_SIGHT, sweep } from '@/empire/voyage/voyage';
import { fitted, homeBerth } from './scenes';

/** Her voyage: legs from her berth, each a heading (the helm's degrees) and columns sailed. */
export const EXPLORED_LEGS: readonly (readonly [heading: number, columns: number])[] = [[180, 40], [120, 30], [60, 28]];

export default defineScene({
  id: 'explored',
  name: 'Explored water',
  sees: 'Far back over home: her voyage south of home a lane of thin bright haze through the mist, lighter than the bank, paler than lit water. M: the same on the map.',
  from: 'voyage',
  make({ st, seed }) {
    fitted(st);
    const b = homeBerth(st, seed);
    let at = { x: b.x, z: b.z };
    let sum = { x: 0, z: 0, n: 0 };
    for (const [h, d] of EXPLORED_LEGS) {
      const r = (h * Math.PI) / 180;
      const to = { x: at.x - Math.sin(r) * d, z: at.z - Math.cos(r) * d };
      sweep(st.field, at, to, SAIL_SIGHT);
      sum = { x: sum.x + to.x, z: sum.z + to.z, n: sum.n + 1 };
      at = to;
    }
    // (Between home and her track.)
    return { x: (b.x + sum.x / sum.n) / 2, z: (b.z + sum.z / sum.n) / 2, zoom: 0.45 };
  },
});
