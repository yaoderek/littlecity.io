// Longwatch's beacons as they are seen (./fires.ts): there within sight of the town, and burning once she has lit them. Owner: World.

import type { InstanceHandle, LifeStage } from '@/life/api';
import { defineSystem } from '@/life/api';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { empireOf } from '@/life/lights/empire';
import { easeOut } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { seaOf } from '@/life/lights/sea/show';
import { townsAtSea } from '../../hail';
import deeds from '../deeds.rules';
import { beaconsLaid, firesTold, fireMesh, pileMesh } from './fires';

/** Columns from the town her ship is within for them to stand there. */
const SEEN = 170;

interface Fires { stage: LifeStage; t: number; piles: InstanceHandle[]; fires: (InstanceHandle | null)[] }

function clear(st: Fires): void {
  for (const h of [...st.piles, ...st.fires]) h?.release();
  st.piles = [];
  st.fires = [];
}

export default defineSystem<Fires>({
  id: 'lights.longwatch-fires',
  order: 61,
  create: (ctx) => ({ stage: ctx.stage, t: 0, piles: [], fires: [] }),
  update(st, dt) {
    const e = empireOf(st.stage) as Empire | null, t = e && townsAtSea()?.towns.find((q) => q.id === 'longwatch'), b = seaOf(st.stage)?.voyage?.boat;
    if (!e || !t || !b || Math.hypot(b.x - t.x, b.z - t.z) > SEEN) {
      if (st.piles.length) clear(st);
      return;
    }
    st.t += dt;
    const at = beaconsLaid(), told = firesTold(), lit = !!contentOf(e, deeds)?.done('longwatch');
    if (!st.piles.length) st.piles = at.map((p) => st.stage.spawnMesh(pileMesh(), place(p.x, p.y, p.z, p.x, 1, 1, 1)));
    at.forEach((p, i) => {
      const u = told !== null ? Math.max(0, Math.min(1, (told - p.on) / 0.7)) : lit ? 1 : 0;
      if (u <= 0) {
        st.fires[i]?.release();
        st.fires[i] = null;
        return;
      }
      const s = 1.25 * (easeOut(u) + 0.8 * Math.sin(u * Math.PI)), f = st.t * 7 + i * 2.1, tall = 1 + 0.13 * Math.sin(f) + 0.07 * Math.sin(f * 2.3);
      const m = place(p.x, p.y + 0.12, p.z, i * 1.3 + 0.25 * Math.sin(f * 0.6), s * (2 - tall) * 0.95, s * tall, s * (2 - tall) * 0.95);
      if (st.fires[i]) st.fires[i].setMatrix(m);
      else st.fires[i] = st.stage.spawnMesh(fireMesh(), m);
    });
  },
  dispose: clear,
});
