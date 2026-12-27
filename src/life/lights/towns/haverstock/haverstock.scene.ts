// `?empire=new&ready=haverstock` (World 21; Derek, 2026-12-26: "make the towns like Haverstock area look better"): her
// first boat sailing in to the first town from home's side, its front before her, the islands round it seen.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { inTheDay } from '@/life/lights/fighting/day';
import { EMPIRE_SIZE } from '@/world/big/empire-world';

/** Columns off the town's middle she starts, and how far round it the mist is cleared and the water lit (WRITTEN: her lamp has not been there). */
const OFF = 27, SEEN = 62;

function sailingIn(kit: SceneKit): SceneKit['look'] {
  inTheDay(kit.state);
  const { st, state } = kit, t = st.g.plan.towns[0];
  if (!t) return kit.look;
  st.field.look(Math.round(t.x), Math.round(t.z), SEEN);
  st.e.addSeaLight({ id: `hail:${t.id}`, x: t.x, z: t.z, reach: SEEN });
  st.look();
  const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []);
  const toward = Math.atan2(t.berth.z - t.z, t.berth.x - t.x);
  for (let k = 0; k <= 24; k++) {
    for (const s of k ? [1, -1] : [1]) {
      const a = toward + (s * k * Math.PI) / 24, x = t.x + 0.5 + OFF * Math.cos(a), z = t.z + 0.5 + OFF * Math.sin(a);
      const heading = headingOf(t.x + 0.5 - x, t.z + 0.5 - z);
      if (!hullFits(solid, x, z, heading)) continue;
      state.voyage = { x, z, heading };
      return { x, z, zoom: 2.2, on: 'boat' };
    }
  }
  return kit.look;
}

export default defineScene({
  id: 'haverstock',
  name: 'Sailing in to Haverstock',
  sees: 'Her boat at the helm off Haverstock by day: a stone quay and a row of tall houses under red roofs, a street up to the square and its church with the spire highest of all, the lighthouse on its rock, and the town’s own islands round it.',
  from: 'voyage',
  make: sailingIn,
  up: (lc) => void lc.sea?.takeHelm(),
});
