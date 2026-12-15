// Land the squads (Fighting, order 11): with squads aboard the ships following her, off the beach of a garrison
// not yet beaten, the helm's act sets them down there (../../fighting/fleet/fleet.rules.ts: `landAt`). Ashore, they
// storm the nearest garrison's gate by themselves (../../fighting/squads/ground.rules.ts).

import { contentOf } from '@/empire/lights/shared/content';
import fleet, { FLEET } from '../../fighting/fleet/fleet.rules';
import lines from '../../fighting/fleet/fleet.lines';
import ground from '../../fighting/squads/ground.rules';
import { defineAct } from './act';

/** Columns from her boat within which a beach is offered: the run in to it and the reach of a landing. */
export const LAND_REACH = FLEET.shore + 13;

export default defineAct({
  name: 'land',
  targets(w) {
    const f = contentOf(w.empire, fleet);
    const g = contentOf(w.empire, ground);
    if (!f || !g || f.carrying() <= 0) return [];
    const out: { id: string; x: number; z: number; reach: number; r: number }[] = [];
    const boat = w.voyage.boat;
    for (const gar of g.garrisons()) {
      if (gar.beaten) continue;
      const at = gar.gate ?? gar;
      // The beach nearest its gate that her ships can reach: the gate's own, else one on the way from the gate to her
      // (a gate may lie nearer a pond or the far shore than the water she is on).
      let b = f.beach(at.x, at.z);
      for (let i = 1; b && !f.canLand(b.x, b.z) && i <= 6; i++) {
        const k = i / 6;
        b = f.beach(at.x + (boat.x - at.x) * k, at.z + (boat.z - at.z) * k);
      }
      if (b) out.push({ id: `land-${gar.id}`, x: b.x, z: b.z, reach: LAND_REACH, r: 1.6 });
    }
    return out;
  },
  word: () => lines.line('fleet.landE'),
  can: (w, t) => contentOf(w.empire, fleet)?.canLand(t.x, t.z) ?? false,
  do: (w, t) => (contentOf(w.empire, fleet)?.landAt(t.x, t.z) ?? 0) > 0,
});
