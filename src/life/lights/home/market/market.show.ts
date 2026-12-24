// The market posts of her harbour (Home 18; Home 30: pieces she sets down, drawn by src/gen/marketpost): what moves on them.
// The beam of the scales tips as the price leans (the pan of Blocks goes down as they grow dear), easing as she trades; a
// keeper stands between counter and scales. One set down comes down with a drop and a soft squash. The card a click on one
// opens: src/ui/lights/works/market-ui.ts. Owner: Home.

import type { CellKey, Dir4 } from '@/core/grid';
import { compose, rotationY, rotationZ, scaling, translation } from '@/core/mat4';
import { wholeCells } from '@/core/whole';
import type { Empire } from '@/empire/lights-api';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { beamMesh, panMesh, SCALES, TIP } from '@/parts/lights/market-post';
import { wholeFrame } from '@/parts/lights/whole-works';
import { poseOf } from '@/parts/people/pose';
import type { ShapePlan } from '@/resolve/plan';
import { cellsOfKind } from '@/world/standing';
import { empireOf } from '../../empire';
import { Figure } from '../../pieces/figure';
import { MeshPool } from '../../view';

/** Seconds of its drop into place, and to settle. */
const DROP = 0.5;
const SETTLE = 0.3;

export interface Post {
  cells: readonly CellKey[];
  at: { x: number; y: number; z: number; yaw: number };
}
interface Standing extends Post {
  put: number;
  done: boolean;
  lift: InstanceHandle | null;
  keeper: Figure | null;
}
const posts = new WeakMap<LifeStage, readonly Standing[]>();
/** Her market posts that stand now. */
export const marketPosts = (stage: LifeStage): readonly Post[] => posts.get(stage) ?? [];

interface State {
  stage: LifeStage;
  seed: number;
  shape: ShapePlan | null;
  fresh: boolean;
  pool: MeshPool;
  posts: Map<CellKey, Standing> | null;
  list: Standing[];
  clock: number;
  /** The beam's tip now. */
  tip: number;
}

const gone = (p: Standing): void => {
  p.lift?.release();
  p.keeper?.release();
};
function look(st: State): void {
  const { world } = st.shape!, was = st.posts, now = new Map<CellKey, Standing>();
  for (const c of cellsOfKind(world, 'marketpost')) {
    const b = world.blocks.get(c)!, cells = b.color === 0 ? wholeCells('marketpost', c, b.rot as Dir4) : null;
    if (!cells?.every((q) => world.blocks.get(q)?.kind === 'marketpost' && !world.blocks.get(q)!.ruin)) continue;
    const at = wholeFrame(c, b.rot as Dir4), old = was?.get(c);
    now.set(c, old?.at.yaw === at.yaw ? old : { cells, at, put: was ? st.clock : -99, done: !was, lift: null, keeper: null });
  }
  for (const [c, p] of was ?? []) if (now.get(c) !== p) gone(p);
  st.posts = now;
  st.list = [...now.values()];
  posts.set(st.stage, st.list);
}

export default defineSystem<State>({
  id: 'lights.home.market',
  create: (ctx) => ({ stage: ctx.stage, seed: ctx.seed, shape: null, fresh: false, pool: new MeshPool(ctx.stage), posts: null, list: [], clock: 0, tip: 0 }),
  sync(st, next: { shape: ShapePlan }) {
    st.fresh ||= st.shape?.world !== next.shape.world;
    st.shape = next.shape;
  },
  update(st, dt) {
    const e = empireOf(st.stage) as (Partial<Empire> & object) | null;
    if (!e?.market || !st.shape) return;
    st.clock += dt;
    if (st.fresh) {
      st.fresh = false;
      look(st);
    }
    st.pool.begin();
    if (st.list.length) st.tip += (Math.max(-1, Math.min(1, e.market().lean)) * TIP - st.tip) * Math.min(1, dt * 2.5);
    // (It rests with the smallest sway, held drawings four a second, as the town's signs do.)
    const tip = st.tip + 0.018 * Math.sin(Math.floor(st.clock * 4) * 0.42);
    for (const p of st.list) {
      const { x, y, z, yaw } = p.at, t = (st.clock - p.put) / DROP, k = (st.clock - p.put - DROP) / SETTLE;
      if (!p.done) {
        p.lift ??= st.stage.liftStructure(st.shape.structureAt.get(p.cells[0]!) ?? -1);
        const up = t < 1 ? 1.2 * (1 - t * t) : 0, sy = t >= 1 && k < 1 ? 1 - 0.1 * Math.sin(k * Math.PI) : 1;
        p.lift?.setMatrix(compose(translation(0, y * (1 - sy) + up, 0), scaling(1, sy, 1)));
        if (k >= 1) {
          p.done = true;
          p.lift?.release();
          p.lift = null;
        }
        if (t < 1) continue;
      }
      const base = compose(translation(x, y, z), rotationY(yaw));
      // The Blocks' pan hangs on the left arm: dear, it goes down (a turn to the left is a positive turn about Z).
      st.pool.draw('beam', beamMesh, compose(base, translation(SCALES.x, SCALES.y, SCALES.z + 0.05), rotationZ(tip)));
      for (const s of [-1, 1] as const)
        st.pool.draw(s < 0 ? 'blocks' : 'gold', () => panMesh(s < 0 ? 'blocks' : 'gold'), compose(base, translation(SCALES.x + s * SCALES.arm * Math.cos(tip), SCALES.y + s * SCALES.arm * Math.sin(tip), SCALES.z + 0.05)));
      p.keeper ??= new Figure(st.stage, st.seed + 1818 + p.cells[0]!, 3);
      const c = Math.cos(yaw), n = Math.sin(yaw), kx = -0.44, kz = 0.42;
      p.keeper.draw(poseOf('stand', st.clock), x + kx * c + kz * n, y, z - kx * n + kz * c, yaw - 0.5);
    }
    st.pool.end();
  },
  dispose(st) {
    st.pool.release();
    for (const p of st.list) gone(p);
    posts.delete(st.stage);
  },
});
