// Landfall as it is seen (Sea, order 04): the player's pennant planted at each relit lighthouse's landing, on
// a pole a little taller than a settler, rising out of the sand as it is planted and then streaming in the
// wind as her own pennant does; and each lighthouse's landing, stone steps down into the water with a ring bolt
// beside them. The shell says where (./show.ts `landings`, `steps`). Caps: 24 pennants, 12 landings.

import type { Mat4Like } from '@/core/mat4';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { easeOut } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { landingMesh, pennantPoleMesh } from '@/parts/lights/finds';
import { pennantMesh } from './meshes';
import { seaOf } from './show';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const CAP = 24;
/** The pole's height (world units); the pennant flies from its head. */
export const POLE = 1.5;

interface State {
  stage: LifeStage;
  poles: InstanceHandle[];
  flags: InstanceHandle[];
  steps: InstanceHandle[];
  m: number[];
}

export default defineSystem<State>({
  id: 'lights.sea.landfall',
  order: 43,
  create: (ctx) => ({ stage: ctx.stage, poles: [], flags: [], steps: [], m: new Array<number>(16).fill(0) }),
  update(st, _dt, signals) {
    const steps = seaOf(st.stage)?.steps ?? [];
    for (let i = 0; i < Math.max(Math.min(12, steps.length), st.steps.length); i++) {
      const p = i < 12 ? steps[i] : undefined;
      if (!p) st.steps[i]?.setMatrix(HIDDEN);
      else (st.steps[i] ??= st.stage.spawnMesh(landingMesh(), HIDDEN)).setMatrix(place(p.x, p.y, p.z, p.yaw, 1, 1, 1, st.m));
    }
    const all = seaOf(st.stage)?.landings ?? [];
    const n = Math.min(CAP, all.length);
    for (let i = 0; i < Math.max(n, st.poles.length); i++) {
      if (i >= n) {
        st.poles[i]?.setMatrix(HIDDEN);
        st.flags[i]?.setMatrix(HIDDEN);
        continue;
      }
      const l = all[i]!;
      const pole = (st.poles[i] ??= st.stage.spawnMesh(pennantPoleMesh(), HIDDEN));
      const flag = (st.flags[i] ??= st.stage.spawnMesh(pennantMesh(), HIDDEN));
      if (l.pennant <= 0) {
        pole.setMatrix(HIDDEN);
        flag.setMatrix(HIDDEN);
        continue;
      }
      // Planted: it rises out of the sand, and the pennant opens from the pole as it comes up.
      const up = easeOut(Math.min(1, l.pennant));
      pole.setMatrix(place(l.x, l.y - (1 - up) * POLE, l.z, 0, 1, 1, 1, st.m));
      // (Twice her own pennant's size: it is read from the lifted view.)
      const w = signals.wind(l.x, l.z);
      const yaw = Math.atan2(w.dirX, w.dirZ) + Math.sin(signals.time.seconds * 7.3 + i) * 0.12 * Math.min(1, w.strength) + Math.sin(signals.time.seconds * 3.1 + i) * 0.05;
      flag.setMatrix(place(l.x, l.y + up * POLE - 0.04, l.z, yaw, 1.8, 1.8 * up, 1.8 * up * (0.6 + 0.5 * Math.min(1.2, w.strength)), st.m));
    }
  },
  dispose(st) {
    for (const h of [...st.poles, ...st.flags, ...st.steps]) h.release();
  },
});
