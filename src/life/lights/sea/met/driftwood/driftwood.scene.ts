// Driftwood's prepared scene: `?empire=new&ready=driftwood`. The voyage's scene (chapter 3, the boat mended
// at her berth), a log laid on open water about six columns ahead of her bow, and the helm taken.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { berthOf, solidOf } from '@/empire/voyage/voyage';
import { layBeach } from '@/life/lights/beach';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import driftwood from './driftwood.rules';

export default defineScene({
  id: 'driftwood',
  name: 'Driftwood',
  sees: 'At the helm of the mended boat: a small log adrift ahead. Sail within 3 columns: it goes aboard, +1 block, the sea pill says "Driftwood: 1 block".',
  from: 'voyage',
  make({ st, seed, look }) {
    const height = st.g.terrain.height;
    const water = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < EMPIRE_SIZE && z < EMPIRE_SIZE && height[x + z * EMPIRE_SIZE] === 0;
    const open = (x: number, z: number): boolean => [-1, 0, 1].every((dz) => [-1, 0, 1].every((dx) => water(x + dx, z + dz)));
    const { solid } = solidOf(EMPIRE_SIZE, height, []);
    const berth = berthOf(st.g.plan, solid, layBeach(st.g.terrain, st.g.plan.landing, seed).wreck);
    const [fx, fz] = directionOf(berth.heading);
    // Straight ahead if the water is open there, else a little to either side, a little nearer or further.
    for (const turn of [0, 0.3, -0.3, 0.6, -0.6]) {
      const dx = fx * Math.cos(turn) - fz * Math.sin(turn), dz = fx * Math.sin(turn) + fz * Math.cos(turn);
      for (const d of [6, 7, 5, 8]) {
        const x = Math.floor(berth.x + dx * d), z = Math.floor(berth.z + dz * d);
        if (!open(x, z)) continue;
        contentOf(st.e, driftwood)?.lay(x, z);
        return look;
      }
    }
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
