// Her first boat sailing in to a composed town, its front before her and its islands seen (World 21), for the prepared
// scenes of each. Owner: World.

// (A type only, gone when built: this is the scene files' helper, shell code as they are, kept beside them.)
// eslint-disable-next-line no-restricted-imports
import type { SceneKit } from '@/app/ready/scene';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { inTheDay } from '@/life/lights/fighting/day';
import { EMPIRE_SIZE } from '@/world/big/empire-world';

/** Columns off the town's middle she starts, and how far round it the mist is cleared and the water lit (WRITTEN: her lamp has not been there). */
const OFF = 27, SEEN = 62;

/** At the helm before town `i` of the plan. */
export function sailIn(kit: SceneKit, i: number): SceneKit['look'] {
  inTheDay(kit.state);
  const { st, state } = kit, t = st.g.plan.towns[i];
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
