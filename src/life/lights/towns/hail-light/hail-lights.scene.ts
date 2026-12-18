// `?empire=new&ready=hail-lights` (Sea 33): a friendly town just hailed, and lit by it. Chapter 4 (from the trader's
// scene), the first survivor town friendly and hailed, its shore lit for her (./hail-light.rules.ts, asked as the hail
// act asks it), her boat lying five columns off its pier; the view from above over the town and the lit land round it,
// where she may build (its own ground stays theirs).

import { defineScene } from '@/app/ready/scene';
import { keyX, keyY, keyZ } from '@/core/grid';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { contentOf } from '@/empire/lights/shared/content';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { FRIENDLY_STANDING } from '../friendly.scene';
import { HAIL_OFF } from '../hail.scene';
import hailLight from './hail-light.rules';

export default defineScene({
  id: 'hail-lights',
  name: 'A town lit by her hail',
  sees: 'Chapter 4, the first survivor town friendly and just hailed: its shore lit in colour round it out of the mist, her boat off its pier. The ring of lit land round the town is hers to build on; the town itself stays theirs.',
  from: 'trader',
  make({ st, state, look }) {
    const town = st.g.plan.towns?.[0];
    if (!town) return look;
    // WRITTEN: the town met and friendly (as deals and her hail would have made her); then hailed and lit, the rules' own calls.
    const snap = st.e.snapshot() as { towns: Record<string, { met: boolean; standing: number; friendlySince?: number }>; played: number };
    const t = snap.towns[town.id];
    if (t) Object.assign(t, { met: true, standing: FRIENDLY_STANDING, friendlySince: snap.played });
    st.e = st.fresh(snap);
    neighboursOf(st.e).hail(town.id);
    const l = contentOf(st.e, hailLight);
    if (!l?.light(town.id)) throw new Error('hail-lights: the town did not light');
    st.great.push(l.lightOf(town.id)!);
    st.look();
    // Her boat five columns off the town's berth, her bow toward it (the nearest way that fits).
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
      break;
    }
    return { x: town.x, z: town.z, zoom: 0.9 };
  },
});
