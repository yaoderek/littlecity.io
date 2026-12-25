// (Home 36) New ground claimed, as the town answers it: a few soft notes, and the grass stirring as the light rolls out over
// it, blades and seeds thrown up along its front (the light itself, its ripple and the border: src/render/claim.ts).
// Owner: Home.

import { CELL_H, columnIndex, inColumnBounds } from '@/core/grid';
import { defineSystem, type LifeStage } from '@/life/api';
import { grownLight } from '@/render/claim';
import type { ShapePlan } from '@/resolve/plan';
import { fxOf } from '../../../fx/fx';
import { place } from '../../../motion/pose';
import { momentOf } from '../../sound/hooks';

/** A house's own light and no more (a lighthouse's has its own show); from this far on some of it is new ground. */
const REACH = 16;
/** Tufts thrown up round the ring, and the seconds each flies. */
const TUFTS = 34;
const FLIES = 0.9;
/** The notes again after this long at the least (s): a row of houses laid is one claim. */
const QUIET = 6;

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  seen: number;
  since: number;
}

const LEAF = { actor: 'puff', variant: 'pop' } as const;

export default defineSystem<State>({
  id: 'lights.home.claim',
  order: 42,
  create: (ctx) => ({ stage: ctx.stage, shape: null, seen: grownLight().n, since: QUIET }),
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt) {
    st.since += dt;
    const g = grownLight();
    if (g.n === st.seen) return;
    st.seen = g.n;
    if (g.reach > REACH || !st.shape) return;
    if (st.since >= QUIET) momentOf(st.stage, 'ground');
    st.since = 0;
    const h = st.shape.terrain.height;
    for (let i = 0; i < TUFTS; i++) {
      // (Spread round by the golden angle, further out one after another, each as the front comes to it.)
      const a = i * 2.39996, r = 1.6 + (g.reach - 4) * Math.sqrt((i + 0.5) / TUFTS);
      const x = g.x + Math.cos(a) * r, z = g.z + Math.sin(a) * r;
      const ground = inColumnBounds(Math.floor(x), Math.floor(z)) ? h[columnIndex(Math.floor(x), Math.floor(z))]! : 0;
      if (ground <= 0) continue;
      // The front is eased out (render/mist.ts frontAt): when it is `r` out.
      const wait = g.seconds * (1 - Math.cbrt(Math.max(0, 1 - r / (g.reach + 4))));
      const size = 0.1 + 0.07 * ((i * 0.618) % 1);
      fxOf(st.stage).play(LEAF, FLIES, (t, m) => place(x + Math.cos(a) * t * 0.5, ground * CELL_H + 0.06 + Math.sin(Math.PI * t) * 0.42, z + Math.sin(a) * t * 0.5, a, size * (1 - t * 0.7), size * (1 - t * 0.7), size * (1 - t * 0.7), m), { delay: wait, smooth: true });
    }
  },
  dispose() {},
});
