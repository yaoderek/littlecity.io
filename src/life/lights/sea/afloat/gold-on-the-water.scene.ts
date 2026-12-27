// `?empire=new&ready=gold-on-the-water` (Sea 49): her first boat in the near sea, a row of coins before her bow that leads
// round a shore to a crate, and barrels and crates about.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { clearAhead, headingOf, hullFits } from '@/empire/voyage/sailing';
import { sightOf, solidOf, sweep } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { fitted, homeBerth } from '../scenes';
import afloat, { AFLOAT_AT } from './afloat.rules';

/** Columns before the first coin. */
const OFF = 16;

export default defineScene({
  id: 'gold-on-the-water',
  name: 'Gold on the water',
  sees: 'At the helm in the near sea, a row of coins on the water ahead that leads round the shore to a crate. Sail through them: each is hers as she touches it, its gold flying to the count. Barrels, crates and a rowboat lie about; what is taken comes back once she has been far away.',
  from: 'voyage',
  make({ st, state, seed, look }) {
    fitted(st);
    const api = contentOf(st.e, afloat), berth = homeBerth(st, seed), { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []), C = AFLOAT_AT.cell;
    let best: { x: number; z: number; heading: number; far: number } | null = null;
    const ci = Math.floor(berth.x / C), cj = Math.floor(berth.z / C);
    for (let j = cj - 4; j <= cj + 4; j++)
      for (let i = ci - 4; i <= ci + 4; i++) {
        const p = api?.lot(i, j)?.pieces ?? [];
        if (p.length < AFLOAT_AT.coins) continue;
        const far = Math.hypot(p[0]!.x - berth.x, p[0]!.z - berth.z);
        if (far < 30 || (best && far >= best.far)) continue;
        // Behind the first coin, her bow along the row.
        const dx = p[1]!.x - p[0]!.x, dz = p[1]!.z - p[0]!.z, d = Math.hypot(dx, dz) || 1, x = p[0]!.x - (dx / d) * OFF, z = p[0]!.z - (dz / d) * OFF, heading = headingOf(dx, dz);
        if (hullFits(solid, x, z, heading) && clearAhead(solid, x, z, heading, OFF) >= OFF) best = { x, z, heading, far };
      }
    if (!best) return look;
    sweep(st.field, { x: berth.x, z: berth.z }, { x: best.x, z: best.z }, sightOf('first'));
    st.look();
    state.voyage = { x: best.x, z: best.z, heading: best.heading };
    return { x: best.x, z: best.z, zoom: 2.4, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
