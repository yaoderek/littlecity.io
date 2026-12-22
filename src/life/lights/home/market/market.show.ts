// The market post at her harbour (Home 18): the stall and its scales, drawn once she has bought it, a keeper by it,
// between counter and scales. The beam tips as the price leans (the pan of Blocks goes down as they grow dear), easing as she trades. Put up
// with a drop and a soft squash. The card and the tag that offers it: src/ui/lights/works/market-ui.ts. Owner: Home.

import { CELL_H, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { compose, rotationZ, scaling, translation } from '@/core/mat4';
import { defineSystem, type LifeStage } from '@/life/api';
import type { Empire } from '@/empire/lights-api';
import { beamMesh, marketPostMesh, panMesh, SCALES, TIP } from '@/parts/lights/market-post';
import { poseOf } from '@/parts/people/pose';
import { empireOf, landingOf } from '../../empire';
import { Figure } from '../../pieces/figure';
import { MeshPool } from '../../view';
import type { ShapePlan } from '@/resolve/plan';
import { beachKeepOff, postSpot, type KeepOff } from './spot';

/** Where the post is, or would be offered (null: nowhere now): the same square for the drawing and the interface. */
const spots = new WeakMap<LifeStage, CellKey | null>();
export const marketAt = (stage: LifeStage): CellKey | null => spots.get(stage) ?? null;

/** Seconds of its drop into place. */
const DROP = 0.5;

interface State {
  stage: LifeStage;
  seed: number;
  shape: ShapePlan | null;
  pool: MeshPool;
  keeper: Figure | null;
  stood: boolean | null;
  put: number;
  clock: number;
  again: number;
  /** The beam's tip now, and where it goes. */
  tip: number;
  /** The landing's beach, which it stands clear of (worked out once). */
  off: KeepOff[] | null;
}

export default defineSystem<State>({
  id: 'lights.home.market',
  create: (ctx) => ({ stage: ctx.stage, seed: ctx.seed, shape: null, pool: new MeshPool(ctx.stage), keeper: null, stood: null, put: -99, clock: 0, again: 0, tip: 0, off: null }),
  sync(st, next: { shape: ShapePlan }) {
    st.shape = next.shape;
    st.again = 0;
  },
  update(st, dt) {
    const e = empireOf(st.stage) as (Partial<Empire> & object) | null;
    if (!e?.market || !e.producers || !st.shape) return;
    st.clock += dt;
    const m = e.market();
    if ((st.again -= dt) <= 0) {
      st.again = 0.5;
      const landing = m.stands || m.offered ? landingOf(st.stage) : null;
      if (landing) st.off ??= beachKeepOff(st.shape.facts.terrain, landing, st.seed);
      spots.set(st.stage, m.stands || m.offered ? postSpot(st.shape.world, st.shape.facts.terrain, e.producers(), marketAt(st.stage), st.off ?? [], landing?.fire ?? null) : null);
    }
    const at = marketAt(st.stage);
    st.pool.begin();
    const here = m.stands && at !== null;
    if (st.stood === false && m.stands) st.put = st.clock;
    st.stood = m.stands;
    if (here) {
      const t = (st.clock - st.put) / DROP;
      const up = t < 1 ? 1.2 * (1 - t * t) : 0, sy = t >= 1 && t < 1.6 ? 1 - 0.1 * Math.sin(((t - 1) / 0.6) * Math.PI) : 1;
      const x = keyX(at) + 0.5, y = keyY(at) * CELL_H + up, z = keyZ(at) + 0.5;
      const base = compose(translation(x, y, z), scaling(1, sy, 1));
      st.pool.draw('post', marketPostMesh, base);
      const want = Math.max(-1, Math.min(1, m.lean)) * TIP;
      st.tip += (want - st.tip) * Math.min(1, dt * 2.5);
      // (It rests with the smallest sway, held drawings four a second, as the town's signs do.)
      const tip = st.tip + 0.018 * Math.sin(Math.floor(st.clock * 4) * 0.42);
      const cx = x + SCALES.x, cy = y + SCALES.y * sy, cz = z + SCALES.z + 0.05;
      // The Blocks' pan hangs on the left arm: dear, it goes down (a turn to the left is a positive turn about Z).
      st.pool.draw('beam', beamMesh, compose(translation(cx, cy, cz), rotationZ(tip)));
      for (const s of [-1, 1] as const) st.pool.draw(s < 0 ? 'blocks' : 'gold', () => panMesh(s < 0 ? 'blocks' : 'gold'), translation(cx + s * SCALES.arm * Math.cos(tip), cy + s * SCALES.arm * Math.sin(tip), cz));
      st.keeper ??= new Figure(st.stage, st.seed + 1818, 3);
      if (t > 1.4) st.keeper.draw(poseOf('stand', st.clock), x + 0.36, y, z + 0.52, 0.5);
      else st.keeper.hide();
    } else st.keeper?.hide();
    st.pool.end();
  },
  dispose(st) {
    st.pool.release();
    st.keeper?.release();
    spots.delete(st.stage);
  },
});
