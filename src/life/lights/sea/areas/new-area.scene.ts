// `?empire=new&ready=new-area` (Sea 49): her first boat half a minute's sail off Haverstock's area, her bow to it, its
// waters never seen. Hold W: she comes over its edge and it is discovered.

// (`offArea` is ./new-area-far.scene.ts's too.)

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { clearAhead, directionOf, hullFits } from '@/empire/voyage/sailing';
import { sightOf, solidOf, sweep } from '@/empire/voyage/voyage';
import { areasOf } from '@/world/big/areas';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { haverstock } from '../moor/moor-kit';
import { fitted, homeBerth } from '../scenes';

/** Columns clear past the area's edge. */
const MORE = 14;

/**
 * A straight run out of area `from` (any but its own when null) into area `id`, one of `offs` columns before its edge: the
 * longest there is, all of it open water for a hull `room` columns to each side.
 */
export function offArea({ st, seed }: Pick<SceneKit, 'st' | 'seed'>, id: string, from: string | null, offs: readonly number[], room = 0): { x: number; z: number; heading: number } | null {
  const map = areasOf(st.g.plan), i = map.list.findIndex((a) => a.id === id), only = from ? map.list.findIndex((a) => a.id === from) : -1;
  if (i < 0) return null;
  const out = (x: number, z: number): boolean => { const a = map.at(x, z); return only >= 0 ? a === only : a >= 0 && a !== i; };
  const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []), berth = homeBerth(st, seed), all = map.columns(i, berth.x, berth.z);
  let best: { x: number; z: number; heading: number; score: number } | null = null;
  for (let k = 0; k < Math.min(all.at.length, 6000); k += 5) {
    const ex = (all.at[k]! % EMPIRE_SIZE) + 0.5, ez = Math.floor(all.at[k]! / EMPIRE_SIZE) + 0.5;
    for (let h = 0; h < 360; h += 15) {
      const [dx, dz] = directionOf(h);
      if (!out(ex - dx * 2, ez - dz * 2)) continue;
      for (const off of offs) {
        if (best && off <= best.score) break;
        const x = ex - dx * off, z = ez - dz * off;
        if (!out(x, z) || !hullFits(solid, x, z, h) || [0, -room, room].some((r) => clearAhead(solid, x + dz * r, z - dx * r, h, off + MORE) < off + MORE)) continue;
        best = { x, z, heading: h, score: off };
        break;
      }
    }
  }
  return best && { x: best.x, z: best.z, heading: best.heading };
}

export default defineScene({
  id: 'new-area',
  name: 'New area discovered',
  sees: 'At the helm half a minute off Haverstock’s waters. Hold W: as she sails in, the mist rolls off the whole area, its windows light, its name and +500 gold come up, the coins stream to the count and the town earns more. M: it has its colour and its name on the map.',
  from: 'voyage',
  make({ st, state, seed, look }) {
    fitted(st);
    // (Half a minute at her first boat's 2.6 columns a second.)
    const town = haverstock(st), at = town && offArea({ st, seed }, town.id, 'home', [72, 56, 42]), berth = homeBerth(st, seed);
    if (!at) return look;
    sweep(st.field, { x: berth.x, z: berth.z }, { x: at.x, z: at.z }, sightOf('first'));
    st.look();
    state.voyage = at;
    return { x: at.x, z: at.z, zoom: 2.4, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
