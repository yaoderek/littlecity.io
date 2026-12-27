// `?empire=new&ready=new-area` (Sea 49): her first boat half a minute's sail off Haverstock's area, her bow to it, its
// waters never seen. Hold W: she comes over its edge and it is discovered.

import { defineScene } from '@/app/ready/scene';
import { clearAhead, directionOf, hullFits } from '@/empire/voyage/sailing';
import { sightOf, solidOf, sweep } from '@/empire/voyage/voyage';
import { areasOf } from '@/world/big/areas';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { haverstock } from '../moor/moor-kit';
import { fitted, homeBerth } from '../scenes';

/** Columns from the area's edge: about half a minute at her first boat's 2.6 a second; `more` clear past it. */
const OFF = 72, MORE = 14;

export default defineScene({
  id: 'new-area',
  name: 'New area discovered',
  sees: 'At the helm half a minute off Haverstock’s waters. Hold W: as she sails in, the mist rolls off the whole area, its windows light, its name and +500 gold come up, the coins stream to the count and the town earns more. M: it has its colour and its name on the map.',
  from: 'voyage',
  make({ st, state, seed, look }) {
    fitted(st);
    const map = areasOf(st.g.plan), town = haverstock(st), i = map.list.findIndex((a) => a.id === town?.id);
    if (!town || i < 0) return look;
    const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []), berth = homeBerth(st, seed);
    // A straight run out of home's water into it: of the edge's columns, the one with the clearest way in, the nearest home's side.
    let best: { x: number; z: number; heading: number; score: number } | null = null;
    const all = map.columns(i, berth.x, berth.z);
    for (let k = 0; k < Math.min(all.at.length, 6000); k += 5) {
      const ex = (all.at[k]! % EMPIRE_SIZE) + 0.5, ez = Math.floor(all.at[k]! / EMPIRE_SIZE) + 0.5;
      for (let h = 0; h < 360; h += 15) {
        const [dx, dz] = directionOf(h);
        if (map.at(ex - dx * 2, ez - dz * 2) !== 0) continue;
        for (const off of [OFF, 56, 42]) {
          const x = ex - dx * off, z = ez - dz * off;
          if (best && off <= best.score) break;
          if (map.at(x, z) !== 0 || !hullFits(solid, x, z, h) || clearAhead(solid, x, z, h, off + MORE) < off + MORE) continue;
          best = { x, z, heading: h, score: off };
          break;
        }
      }
    }
    if (!best) return look;
    sweep(st.field, { x: berth.x, z: berth.z }, { x: best.x, z: best.z }, sightOf('first'));
    st.look();
    state.voyage = { x: best.x, z: best.z, heading: best.heading };
    return { x: best.x, z: best.z, zoom: 2.4, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
