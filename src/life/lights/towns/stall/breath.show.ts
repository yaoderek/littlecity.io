// The dragon's head on her bow breathes (Sea 54): a tongue of flame from her stem to the ship ahead, a second long, as the
// stall's rules say it did. The ship then burns as fire shot sets one burning (../../sea/shop/shot.show.ts). Owner: Towns.

import { SEA_Y } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { fireLobeMesh } from '@/life/mischief/meshes';
import { easeOut } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import stall, { BREATH } from './stall.rules';

/** Puffs of flame in a breath. */
const PUFFS = 14;

interface State {
  stage: LifeStage;
  fx: Fx;
  /** The last breath drawn. */
  was: number;
}

export default defineSystem<State>({
  id: 'lights.towns.breath',
  order: 47,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), was: -Infinity }),
  update(st, dt) {
    st.fx.step(dt);
    const e = empireOf(st.stage), api = e ? contentOf(e, stall) : null, b = api?.breath;
    if (!b || b.at === st.was) return;
    st.was = b.at;
    if (api.now - b.at > BREATH.lasts) return;
    const dx = b.to.x - b.x, dz = b.to.z - b.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
    for (let i = 0; i < PUFFS; i++) {
      const n = i % 3, tone = 1 + (i % 3), side = Math.sin(i * 2.4) * 0.55;
      st.fx.play(`shot-fire${n}${tone}`, () => fireLobeMesh(n, tone), 0.62, (t, m) => {
        // From her stem outward, widening and rising a little as it goes.
        const k = 1.8 + (d - 1.8) * easeOut(t), s = (0.24 + 0.62 * t) * (t > 0.7 ? (1 - t) / 0.3 : 1);
        place(b.x + ux * k - uz * side * t, SEA_Y + 1.7 - 0.7 * t + Math.sin(i) * 0.2 * t, b.z + uz * k + ux * side * t, i, s, s * 1.15, s, m);
      }, (i / PUFFS) * BREATH.lasts * 0.6);
    }
  },
  dispose(st) {
    st.fx.release();
  },
});
