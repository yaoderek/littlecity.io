// Two hulls that ran against each other on the water (Sea 37): where they met, the sea is thrown up between them, both
// roll with the knock, and it is heard. The rules stop them and shove them apart (src/empire/lights/fighting/hulls.ts).

import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { Fx, splashAt } from '@/life/lights/sea/acts/gun.show';
import { soundAt } from '@/life/lights/sound/hooks';
import { joltShip } from '../blast/hit';
import duel from '../duel/duel.rules';

interface State {
  stage: LifeStage;
  fx: Fx;
  /** The last bump drawn (seconds of play; NaN: none looked at yet, and what is past is not drawn). */
  last: number;
}

export default defineSystem<State>({
  id: 'lights.fighting.bump',
  order: 48,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), last: NaN }),
  update(st, dt) {
    st.fx.step(dt);
    const e = empireOf(st.stage), bumps = (e && contentOf(e, duel)?.bumps) ?? [];
    if (Number.isNaN(st.last)) {
      st.last = bumps.reduce((n, b) => Math.max(n, b.at), 0);
      return;
    }
    for (const b of bumps) {
      if (b.at <= st.last) continue;
      st.last = b.at;
      // (To either side of the bow, clear of both hulls, where it is seen: a big crown and a small one each.)
      for (const side of [1, -1]) {
        splashAt(st.fx, st.stage, b.x + b.ax * side * 0.75, b.z + b.az * side * 0.75, 1);
        splashAt(st.fx, st.stage, b.x + b.ax * side * 1.35, b.z + b.az * side * 1.35, 0.6);
      }
      joltShip(st.stage, b.x, b.z, 0.6);
      soundAt(st.stage, 'hit-wood', { x: b.x, z: b.z }, { gain: 0.4, rate: 0.75 });
    }
  },
  dispose(st) {
    st.fx.release();
  },
});
