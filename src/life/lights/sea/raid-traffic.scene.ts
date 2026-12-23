// `?empire=new&ready=raid-traffic` (Sea 37, Derek 2026-12-22: "Raiders will also phase through other ships. This is
// unacceptable."). By day, a busy harbour: at the helm of a cog off the home pier, two more of hers lying in the roads
// outside her, and a black sloop and two longships coming in at her from the sea, past them. They steer round every
// hull; run against one, both stop with a knock and a splash.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf, headingOf, hullFits } from '@/empire/voyage/sailing';
import { inTheDay } from '@/life/lights/fighting/day';
import fleet from '@/life/lights/fighting/fleet/fleet.rules';
import longship from '@/life/lights/fighting/foes/longship/longship.rules';
import sloop from '@/life/lights/fighting/foes/sloop/sloop.rules';
import { homeBerth } from './scenes';
import { mooringSpots } from './moor/moor-fleet.scene';

/** Columns out from the pier: hers, her two in the roads, the raiders; and how far to each side of the line. */
const OUT = { her: 4, roads: 9.5, sloop: 17, longships: 20 } as const;
/** Water wanted out along the line, and its width each side. */
const WIDE = 5;

export default defineScene({
  id: 'raid-traffic',
  name: 'Raiders in a busy harbour',
  sees: 'By day: at the helm of her cog off the home pier, two of her ships lying outside her. A black sloop and two longships come in at her past them: round every ship, through none; run against one, both stop with a knock and a splash.',
  from: 'fleet',
  make({ st, state, seed, look }) {
    inTheDay(state);
    const f = contentOf(st.e, fleet);
    const cogs = f?.ships().filter((s) => s.kind === 'cog').map((s) => s.ship as number) ?? [];
    if (!f || cogs.length < 3) return look;
    const size = st.g.plan.size;
    const solid = (x: number, z: number): boolean => x < 0 || z < 0 || x >= size || z >= size || st.g.terrain.height[Math.floor(x) + Math.floor(z) * size] !== 0;
    // The line out to sea: the first off a dock with open water all the way.
    for (const s of mooringSpots(st, seed)) {
      const base = headingOf(s.off.x - s.along.x, s.off.z - s.along.z);
      for (const turn of [0, 20, -20, 40, -40, 60, -60]) {
        const out = (base + turn + 360) % 360, [dx, dz] = directionOf(out);
        const at = (far: number, side: number): { x: number; z: number } => ({ x: s.off.x + dx * far - dz * side, z: s.off.z + dz * far + dx * side });
        let open = true;
        for (let far = 2; far <= OUT.longships + 4 && open; far += 1.5) for (const side of [-WIDE, 0, WIDE]) open &&= hullFits(solid, at(far, side).x, at(far, side).z, out);
        if (!open) continue;
        const [me, a, b] = cogs as [number, number, number];
        const her = { ...at(OUT.her, 0), heading: out }, home = { ...at(OUT.roads, 0), r: 40 }, back = (out + 180) % 360;
        const ra = at(OUT.roads, -1.6), rb = at(OUT.roads + 2.5, 3.2);
        f.lay(me, her.x, her.z, her.heading);
        f.lay(a, ra.x, ra.z, (out + 80) % 360);
        f.lay(b, rb.x, rb.z, (out + 20) % 360);
        contentOf(st.e, sloop)?.lay('traffic', at(OUT.sloop, 0).x, at(OUT.sloop, 0).z, back, home);
        contentOf(st.e, longship)?.lay('traffic', [-3, 2.5].map((side) => ({ ...at(OUT.longships, side), heading: back })), home);
        const berth = homeBerth(st, seed);
        state.voyage = { x: berth.x, z: berth.z, heading: berth.heading, craft: me, ships: { [String(me)]: her } };
        return { x: at(OUT.roads, 0).x, z: at(OUT.roads, 0).z, zoom: 1.6, on: 'boat' };
      }
    }
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
