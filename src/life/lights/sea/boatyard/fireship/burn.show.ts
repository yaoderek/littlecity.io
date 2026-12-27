// The fire ship alight (Sea 43), drawn from ./burn.rules.ts: flames climb from her barrels end to end, thicker by the second,
// smoke streams off her; then the small nuke the mortar's shell makes (../../mortar/mortar.show.ts), and more fires round it.
// The Free game's own fire and smoke. Owner: Sea.

import { SEA_Y } from '@/core/grid';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { drawnHull } from '@/life/lights/ships/fleet.system';
import { fireLobeMesh, smokeMesh } from '@/life/mischief/meshes';
import { easeOut } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { Fx } from '../../acts/gun.show';
import { wentOff } from '@/life/lights/fighting/blast/last-hit';
import { readySmall } from '@/life/lights/fighting/blast/small/small.show';
import { smallNuke } from '../../mortar/mortar.show';
import { seaOf } from '../../show';
import burn, { BURN, type Blaze } from './burn.rules';

interface State {
  stage: LifeStage;
  fx: Fx;
  next: number;
  n: number;
  seen: WeakSet<Blaze>;
}

export default defineSystem<State>({
  id: 'lights.sea.fire-ship',
  order: 47,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), next: 0, n: 0, seen: new WeakSet() }),
  update(st, dt) {
    st.fx.step(dt);
    const e = empireOf(st.stage), b = e ? contentOf(e, burn) : null;
    if (!e || !b) return;
    for (const z of b.blazes) {
      if (st.seen.has(z)) continue;
      st.seen.add(z);
      smallNuke(st, { x: z.x, y: SEA_Y + 0.3, z: z.z, foes: z.foes }, e as Partial<Pick<Empire, 'foes'>>);
      // Her burning timbers thrown out all round, each a fire on the water for a moment.
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7, far = BURN.radius * (0.55 + 0.4 * ((i * 7) % 5) / 5), tone = 1 + (i % 3);
        st.fx.play(`m-fire${i % 3}${tone}`, () => fireLobeMesh(i % 3, tone), 2.4, (t, m) => {
          const out = far * easeOut(Math.min(1, t * 2.6)), s = 0.75 * (t < 0.1 ? t / 0.1 : 1 - (t - 0.1) / 0.9);
          place(z.x + Math.cos(a) * out, SEA_Y + 0.2 + 3 * Math.max(0, Math.sin(Math.min(1, t * 2.6) * Math.PI)), z.z + Math.sin(a) * out, a, s, s * 1.2, s, m);
        }, 0.08);
      }
    }
    if (b.lit !== null) {
      readySmall(st.stage);
      wentOff(st.stage);
    }
    if (b.lit === null || (st.next -= dt) > 0) return;
    const id = seaOf(st.stage)?.voyage?.craft.ship, d = typeof id === 'number' ? drawnHull(st.stage, id) : null;
    if (!d) return;
    const hot = Math.min(1, 0.35 + b.lit / 3);
    st.next = 0.075 / hot;
    const n = st.n++, u = ((n * 0.381) % 1) * 0.78 + 0.1, x = Math.sin(n * 2.4) * 0.34, z = d.rig.hull.z(u, 0.3), m0 = d.m, tone = 1 + (n % 3);
    const px = m0[0]! * x + m0[8]! * z + m0[12]!, pz = m0[2]! * x + m0[10]! * z + m0[14]!;
    st.fx.play(`shot-fire${n % 3}${tone}`, () => fireLobeMesh(n % 3, tone), 0.75, (t, m) => {
      const s = (0.4 + 0.4 * hot) * (t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8);
      place(px, SEA_Y + 0.55 + (0.8 + hot) * easeOut(t), pz, n, s, s * 1.4, s, m);
    });
    if (n % 3 === 0) {
      st.fx.play('shot-smoke', () => smokeMesh(false, 1, 0), 2.2, (t, m) => {
        const s = (0.5 + 0.4 * hot) * (0.5 + t) * (1 - t);
        place(px + t * 0.8, SEA_Y + 2 + 3 * t, pz, n, s, s, s, m);
      });
    }
  },
  dispose(st) {
    st.fx.release();
  },
});
