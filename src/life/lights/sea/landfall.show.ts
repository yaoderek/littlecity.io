// Each lighthouse's landing (Sea, order 04): stone steps down into the water with a ring bolt beside them. The shell
// says where (./show.ts `steps`). Caps: 12 landings.

import type { Mat4Like } from '@/core/mat4';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { place } from '@/life/motion/pose';
import { landingMesh } from '@/parts/lights/finds';
import { seaOf } from './show';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const CAP = 12;

interface State {
  stage: LifeStage;
  steps: InstanceHandle[];
  m: number[];
}

export default defineSystem<State>({
  id: 'lights.sea.landfall',
  order: 43,
  create: (ctx) => ({ stage: ctx.stage, steps: [], m: new Array<number>(16).fill(0) }),
  update(st) {
    const steps = seaOf(st.stage)?.steps ?? [];
    for (let i = 0; i < Math.max(Math.min(CAP, steps.length), st.steps.length); i++) {
      const p = i < CAP ? steps[i] : undefined;
      if (!p) st.steps[i]?.setMatrix(HIDDEN);
      else (st.steps[i] ??= st.stage.spawnMesh(landingMesh(), HIDDEN)).setMatrix(place(p.x, p.y, p.z, p.yaw, 1, 1, 1, st.m));
    }
  },
  dispose(st) {
    for (const h of st.steps) h.release();
  },
});
