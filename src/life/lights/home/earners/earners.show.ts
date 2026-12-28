// The five that earn, alive (Home 38; pieces she sets down, drawn by src/gen/<kind> from @/parts/lights/earners.ts): one set
// down comes down with a drop and a soft squash; people stand about their work at it; the Glassworks' cone and the Mint's
// melting house smoke. What each pays is the rules' (@/empire/lights/home/tuning.ts RATE) and is seen in the gold a second.
// Caps: people at the nearest eight (four on a phone), none and no smoke at the rough levels. Owner: Home.

import { CELL_H, keyX, keyZ, type CellKey, type Dir4 } from '@/core/grid';
import { compose, scaling, translation } from '@/core/mat4';
import { EARNER_KINDS, wholeCells, type EarnerKind } from '@/core/whole';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { place } from '@/life/motion/pose';
import { EARNER_SMOKE, earnerFrame } from '@/parts/lights/earners';
import { poseOf, type PoseName } from '@/parts/people/pose';
import type { ShapePlan } from '@/resolve/plan';
import { WINDY } from '@/style/animation';
import { cellsOfKind } from '@/world/standing';
import { puffOpacity } from '../../../wind/smoke.behaviour';
import { empireOf } from '../../empire';
import { Figure } from '../../pieces/figure';
import { capFor, rough } from '../../view';

/** Seconds of its drop into place, and to settle. */
const DROP = 0.5;
const SETTLE = 0.3;
/** Buildings with people at them. */
const PEOPLED = 8;

/** Who stands about: where in the building's own frame, what they do, which way they face (radians in that frame). */
interface Stander {
  x: number;
  y: number;
  z: number;
  pose: PoseName;
  face: number;
}
const D = CELL_H, G = 0.025;
const FOLK: Readonly<Record<EarnerKind, readonly Stander[]>> = {
  fishmarket: [
    { x: 0.36, y: D, z: 1.2, pose: 'hammer', face: Math.PI / 2 },
    { x: -0.34, y: D, z: 1.9, pose: 'stand', face: -Math.PI / 2 },
    { x: 1.32, y: D, z: 1.5, pose: 'look', face: -Math.PI / 2 },
    { x: -1.3, y: D, z: 1.2, pose: 'carry', face: 0.4 },
  ],
  countinghouse: [{ x: 0.44, y: G, z: 0.86, pose: 'stand', face: -0.4 }, { x: -0.14, y: G, z: 0.93, pose: 'carry', face: Math.PI }],
  glassworks: [{ x: -0.72, y: G, z: 0.88, pose: 'hammer', face: Math.PI }, { x: 0.1, y: G, z: 0.6, pose: 'look', face: 0 }],
  exchange: [
    { x: -0.5, y: 0.1, z: 1.4, pose: 'chat', face: 1.4 },
    { x: -0.16, y: 0.1, z: 1.4, pose: 'chat', face: -1.4 },
    { x: 0.98, y: 0.3, z: 0.84, pose: 'look', face: 0.3 },
    { x: 1.5, y: G, z: 1.4, pose: 'carry', face: -1.3 },
  ],
  mint: [{ x: 0.34, y: G, z: 1.14, pose: 'stand', face: 0 }, { x: -0.5, y: G, z: 1.36, pose: 'carry', face: -1.4 }],
  rocketworks: [{ x: 0.72, y: G, z: 0.5, pose: 'hammer', face: Math.PI }, { x: 0.2, y: G, z: 0.78, pose: 'carry', face: 1.2 }],
  charthouse: [{ x: 0.1, y: 1.23, z: 0.62, pose: 'look', face: 0 }, { x: -0.6, y: G, z: 0.86, pose: 'stand', face: 0.3 }],
};

interface Standing {
  kind: EarnerKind;
  first: CellKey;
  seq: number;
  at: { x: number; y: number; z: number; yaw: number };
  /** When it was set down (this system's clock); long ago for what stood already. */
  put: number;
  done: boolean;
  lift: InstanceHandle | null;
  folk: Figure[];
}
interface State {
  stage: LifeStage;
  seed: number;
  shape: ShapePlan | null;
  fresh: boolean;
  was: Map<CellKey, Standing> | null;
  list: Standing[];
  smoke: InstanceHandle[];
  clock: number;
}
const M = new Array<number>(16).fill(0);

const gone = (p: Standing): void => {
  p.lift?.release();
  for (const f of p.folk) f.release();
};

function look(st: State): void {
  const { world } = st.shape!, now = new Map<CellKey, Standing>();
  for (const kind of EARNER_KINDS)
    for (const c of cellsOfKind(world, kind)) {
      const b = world.blocks.get(c)!, cells = b.color === 0 ? wholeCells(kind, c, b.rot as Dir4) : null;
      if (!cells?.every((q) => world.blocks.get(q)?.kind === kind && !world.blocks.get(q)!.ruin)) continue;
      const at = earnerFrame(kind, c, b.rot as Dir4), old = st.was?.get(c);
      // (Home 40) Turned: the very same blocks. It stands, and does not come down again.
      const stood = !st.was || [...st.was.values()].some((x) => x.seq === b.seq);
      now.set(c, old?.kind === kind && old.at.yaw === at.yaw ? old : { kind, first: c, seq: b.seq, at, put: stood ? -99 : st.clock, done: stood, lift: null, folk: [] });
    }
  for (const [c, p] of st.was ?? []) if (now.get(c) !== p) gone(p);
  st.was = now;
  st.list = [...now.values()];
}

export default defineSystem<State>({
  id: 'lights.home.earners',
  create: (ctx) => ({ stage: ctx.stage, seed: ctx.seed, shape: null, fresh: false, was: null, list: [], smoke: [], clock: 0 }),
  sync(st, next: { shape: ShapePlan }) {
    st.fresh ||= st.shape?.world !== next.shape.world;
    st.shape = next.shape;
  },
  update(st, dt) {
    if (!empireOf(st.stage) || !st.shape) return;
    st.clock += dt;
    if (st.fresh) {
      st.fresh = false;
      look(st);
    }
    const quiet = rough(), most = quiet ? 0 : capFor(PEOPLED, PEOPLED / 2, 0), t = Math.floor(st.clock * 8) / 8;
    let i = 0;
    st.list.forEach((p, nth) => {
      const { x, y, z, yaw } = p.at, c = Math.cos(yaw), n = Math.sin(yaw), fall = (st.clock - p.put) / DROP, k = (st.clock - p.put - DROP) / SETTLE;
      if (!p.done) {
        p.lift ??= st.stage.liftStructure(st.shape!.structureAt.get(p.first) ?? -1);
        const up = fall < 1 ? 1.4 * (1 - fall * fall) : 0, sy = fall >= 1 && k < 1 ? 1 - 0.08 * Math.sin(k * Math.PI) : 1;
        p.lift?.setMatrix(compose(translation(0, y * (1 - sy) + up, 0), scaling(1, sy, 1)));
        if (k >= 1) {
          p.done = true;
          p.lift?.release();
          p.lift = null;
        }
        if (fall < 1) return;
      }
      if (nth < most)
        FOLK[p.kind].forEach((f, j) => {
          p.folk[j] ??= new Figure(st.stage, st.seed + 3800 + p.first, j + 1);
          p.folk[j]!.draw(poseOf(f.pose, st.clock, j * 0.37), x + f.x * c + f.z * n, y + f.y, z - f.x * n + f.z * c, yaw + f.face);
        });
      else for (const f of p.folk) f.hide();
      const s = quiet ? undefined : EARNER_SMOKE[p.kind];
      if (!s) return;
      const [[mx, my, mz], puffs, size] = s, px = x + mx * c + mz * n, pz = z - mx * n + mz * c;
      for (let q = 0; q < capFor(puffs, Math.ceil(puffs / 2), 0); q++, i++) {
        const a = (t * 0.14 + q / puffs + keyX(p.first) * 0.13 + keyZ(p.first) * 0.07) % 1;
        const h = (st.smoke[i] ??= st.stage.spawn({ actor: 'puff', variant: 'mist', params: { look: i % 4 } }, translation(px, y + my, pz)));
        const big = WINDY.smokeSize * (1 + a * 1.6) * size;
        h.setMatrix(place(px + a * a * 0.7 * size, y + my + 0.05 + a * 1.3 * size, pz - a * a * 0.25 * size, i * 1.7, big, big, big, M));
        h.setParams(0.8 * puffOpacity(a), i);
        h.setVisible(true);
      }
    });
    for (; i < st.smoke.length; i++) st.smoke[i]!.setVisible(false);
  },
  dispose(st) {
    for (const p of st.list) gone(p);
    for (const h of st.smoke) h.release();
  },
});
