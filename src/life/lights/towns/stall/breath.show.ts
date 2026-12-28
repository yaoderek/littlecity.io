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
const PUFFS = 46;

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
      // (The heart of it pale and narrow, red at its edges.)
      const n = i % 3, tone = 1 + (i % 3), side = Math.sin(i * 2.4) * (0.35 + 0.3 * (i % 3));
      st.fx.play(`shot-fire${n}${tone}`, () => fireLobeMesh(n, tone), 0.7, (t, m) => {
        // From her jaws outward, widening as it goes, a tongue as wide as a boat at its end.
        const k = 1.8 + (d - 1.4) * easeOut(t), s = (0.45 + 1.25 * t) * (t > 0.72 ? (1 - t) / 0.28 : 1);
        place(b.x + ux * k - uz * side * t * 1.5, SEA_Y + 1.6 - 0.9 * t + Math.sin(i * 1.7) * 0.35 * t, b.z + uz * k + ux * side * t * 1.5, i, s, s * 1.1, s, m);
      }, (i / PUFFS) * BREATH.lasts * 0.75);
    }
  },
  dispose(st) {
    st.fx.release();
  },
});
