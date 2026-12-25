// The hail's prepared scene (Neighbours 03): `?empire=new&ready=hail`. Chapter 4 (from the trader's scene),
// the first survivor town not yet met (seen from afar, her smoke up; no hail yet), and the boat at the helm five
// columns off her pier (inside her hail reach), her bow toward it. Her pier wears "Talk to <name>".

import { defineScene } from '@/app/ready/scene';
import { keyX, keyY, keyZ } from '@/core/grid';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { STANDING } from '@/empire/lights/tuning';
import { EMPIRE_SIZE } from '@/world/big/empire-world';

/** Columns off her pier the boat lies. */
export const HAIL_OFF = 5;

export default defineScene({
  id: 'hail',
  name: 'A town hailed',
  sees: 'Chapter 4 at the helm, five columns off the first survivor town’s pier, her bow toward it, her pier already wearing "Talk to <name>"; the town not yet met, her smoke up. E: the bell, her name over the town, and what she makes said over her pier.',
  from: 'trader',
  make({ st, state, look }) {
    const town = st.g.plan.towns?.[0];
    if (!town) return look;
    // WRITTEN: the town not met (as before the hail act met her on sight).
    const snap = st.e.snapshot() as { towns: Record<string, { met: boolean; standing: number }>; content: Record<string, Record<string, unknown>> };
    const t = snap.towns[town.id];
    if (t) Object.assign(t, { met: false, standing: STANDING.start });
    delete snap.content['@neighbours'];
    st.e = st.fresh(snap);
    st.look();
    // The boat five columns off her berth, out from the town, her bow back toward it (the nearest way that fits).
    const atSea: number[] = [];
    for (const c of st.g.world.blocks.keys()) if (keyY(c) === 0) atSea.push(keyX(c) + keyZ(c) * EMPIRE_SIZE);
    const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, atSea);
    const bx = town.berth.x + 0.5, bz = town.berth.z + 0.5;
    const out = Math.atan2(bz - town.z, bx - town.x);
    for (const turn of [0, 15, -15, 30, -30, 45, -45, 60, -60, 90, -90]) {
      const a = out + (turn * Math.PI) / 180;
      const x = bx + Math.cos(a) * HAIL_OFF, z = bz + Math.sin(a) * HAIL_OFF;
      const heading = headingOf(bx - x, bz - z);
      if (!hullFits(solid, x, z, heading)) continue;
      state.voyage = { x, z, heading };
      return { x: (x + bx) / 2, z: (z + bz) / 2, zoom: 2.4, on: 'boat' };
    }
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
