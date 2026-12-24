// The submersible under water (Sea 43), drawn from ./dive.rules.ts: she sinks to her periscope and her shape goes on under the
// surface; bubbles where her air comes up; a charge is a red cask on a keel for a moment, then a column of water through the ship
// above it. The boat herself is lowered by the fleet's drawing (../../../ships/boats/motion.ts `setDive`). Owner: Sea.

import { SEA_Y } from '@/core/grid';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { MIST } from '@/gen/airborne';
import { MeshBuilder, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { hitAt, splashAt } from '@/life/lights/fighting/blast/hit';
import { setDive } from '@/life/lights/ships/boats/motion';
import { place } from '@/life/motion/pose';
import { cached } from '@/parts/lights/art';
import { Fx } from '../../acts/gun.show';
import { LIFE_LOOK, lying } from '../../life/sealife.meshes';
import { crownMesh } from '../../life/splash';
import { seaOf } from '../../show';
import dive, { type Charge } from './dive.rules';

/** Her outline from above, a soft wash on the water (as a dolphin's under it). */
function underMesh(): MeshData {
  return cached('boat-under', () => {
    const b = new MeshBuilder({ ink: 'boat-under' });
    b.setColor(LIFE_LOOK.under).setPattern(MIST).setInk('under');
    const side: [number, number][] = [[0.14, 1.82], [0.34, 1.6], [0.5, 1.05], [0.55, 0.4], [0.53, -0.1], [0.46, -0.65], [0.34, -1.15], [0.18, -1.6], [0.08, -1.95]];
    lying(b, [[0, 0.1], [0, 1.9], ...side, ...side.map(([x, z]): [number, number] => [-x, z]).reverse()]);
    for (const s of [1, -1]) {
      lying(b, [[s * 0.16, -1.42], [s * 0.72, -1.75], [s * 0.72, -2], [s * 0.1, -1.9]]);
      lying(b, [[s * 0.48, 1.05], [s * 0.92, 0.72], [s * 0.88, 0.5], [s * 0.5, 0.62]]);
    }
    return b.build();
  });
}

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];

interface State {
  stage: LifeStage;
  fx: Fx;
  k: number;
  id: number | null;
  shape: InstanceHandle | null;
  bubbles: number;
  n: number;
  m: number[];
  seen: WeakSet<Charge>;
  blown: WeakSet<Charge>;
}

export default defineSystem<State>({
  id: 'lights.sea.dive',
  order: 46,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), k: 0, id: null, shape: null, bubbles: 0, n: 0, m: [...HIDDEN], seen: new WeakSet(), blown: new WeakSet() }),
  update(st, dt) {
    st.fx.step(dt);
    const e = empireOf(st.stage), d = e ? contentOf(e, dive) : null, v = seaOf(st.stage)?.voyage;
    if (!e || !d) return;
    const ship = d.has ? (v?.craft.ship ?? null) : null;
    if (ship !== null) st.id = ship;
    const want = d.down ? 1 : 0;
    if (st.k !== want) {
      st.k = Math.max(0, Math.min(1, st.k + Math.sign(want - st.k) * dt * 1.3));
      if (st.id !== null) setDive(st.stage, st.id, st.k * st.k * (3 - 2 * st.k));
    }
    if (st.k > 0.02 && v) {
      const yaw = (v.boat.heading * Math.PI) / 180 + Math.PI;
      st.shape ??= st.stage.spawnMesh(underMesh(), HIDDEN);
      place(v.boat.x, SEA_Y + 0.02, v.boat.z, yaw, st.k, 1, st.k, st.m);
      st.shape.setMatrix(st.m);
      if ((st.bubbles -= dt) <= 0) {
        const n = st.n++, going = st.k < 1, a = n * 2.4, r = going ? 0.75 : 0.2, x = v.boat.x + Math.cos(a) * r + (going ? 0 : -Math.sin(yaw) * 1.3), z = v.boat.z + Math.sin(a) * r * 1.6 + (going ? 0 : -Math.cos(yaw) * 1.3);
        st.bubbles = going ? 0.06 : 0.5;
        st.fx.play('life-crown', () => crownMesh(6), 0.7, (t, o) => {
          const s = (going ? 0.55 : 0.22) * (0.5 + t) * Math.min(1, (1 - t) * 3);
          place(x, SEA_Y - 0.03, z, a, s, Math.max(0.01, s * 1.1 * Math.sin(Math.PI * t)), s, o);
        });
      }
    } else st.shape?.setMatrix(HIDDEN);
    for (const c of d.charges) {
      if (!st.seen.has(c)) {
        st.seen.add(c);
        for (let i = 0; i < 3; i++) st.fx.play('life-crown', () => crownMesh(6), 0.6, (t, o) => place(c.x + i * 0.4 - 0.4, SEA_Y - 0.03, c.z, i, 0.4 * (1 - t), 0.4 * Math.sin(Math.PI * t) + 0.01, 0.4 * (1 - t), o), i * 0.12);
      }
      if (c.blew === null || st.blown.has(c)) continue;
      st.blown.add(c);
      const f = (e as Partial<Pick<Empire, 'foes'>>).foes?.().find((q) => q.id === c.foe);
      splashAt(st.fx, st.stage, c.x, c.z, 2.6);
      for (let i = 0; i < 4; i++) splashAt(st.fx, st.stage, c.x + Math.cos(i * 1.6) * 1.3, c.z + Math.sin(i * 1.6) * 1.3, 1.1);
      hitAt(st.fx, st.stage, c.x, SEA_Y + 0.5, c.z, { kill: !f || f.taken >= f.hits, ship: true });
    }
  },
  dispose(st) {
    if (st.id !== null) setDive(st.stage, st.id, 0);
    st.shape?.release();
    st.fx.release();
  },
});
