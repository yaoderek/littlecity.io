// What two of the treasures send off (Sea 45), from ./items.rules.ts: the parrot over to a ship she hit and back with its gold, and a
// shot that just missed her thrown back at who fired it, wet and shining. Nothing is made till the first. Owner: Sea.

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { splash } from '@/life/lights/sea/life/splash';
import { seaOf } from '@/life/lights/sea/show';
import { soundAt } from '@/life/lights/sound/hooks';
import { facingCamera } from '@/life/lights/view';
import { easeInOut } from '@/life/motion/ease';
import { fly } from '@/life/motion/pose';
import { glintMesh } from './glint';
import items, { type Flown } from './items.rules';
import { keepsakeMesh } from './keepsakes';
import { HIDDEN } from './cross';

interface State {
  stage: LifeStage;
  fx: Fx;
  bird: InstanceHandle | null;
  bowl: InstanceHandle | null;
  seen: WeakSet<Flown>;
  hit: WeakSet<Flown>;
}
const M: Mat4 = new Array<number>(16).fill(0);

export default defineSystem<State>({
  id: 'lights.treasure-items',
  order: 48,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), bird: null, bowl: null, seen: new WeakSet(), hit: new WeakSet() }),
  update(st, dt) {
    const e = empireOf(st.stage), api = e ? contentOf(e, items) : null;
    st.fx.step(dt);
    if (!api || (!api.flown.length && !st.bird && !st.bowl)) return;
    let bird = false, shot = false;
    const her = seaOf(st.stage)?.voyage.boat, t = api.now;
    for (const q of api.flown) {
      const u = (t - q.at) / (q.ends - q.at);
      if (q.what === 'shot') {
        if (!st.seen.has(q)) {
          st.seen.add(q);
          splash(st.fx, st.stage, q.x, q.z, 1.1);
          soundAt(st.stage, 'splash', q, { rate: 1.3 });
        }
        if (u >= 1) {
          if (!st.hit.has(q)) {
            st.hit.add(q);
            splash(st.fx, st.stage, q.toX, q.toZ, 1.2);
            soundAt(st.stage, 'hit-wood', { x: q.toX, z: q.toZ });
          }
          continue;
        }
        // A bubble of the bowl's own water, over in an arc.
        shot = true;
        st.bowl ??= st.stage.spawnMesh(keepsakeMesh('fishbowl'), HIDDEN);
        const l = Math.hypot(q.toX - q.x, q.toZ - q.z);
        st.bowl.setMatrix(fly(q.x + (q.toX - q.x) * u, SEA_Y + 0.4 + Math.sin(u * Math.PI) * Math.min(7, 1.5 + l * 0.22), q.z + (q.toZ - q.z) * u, t * 6, t * 7, 0, 0.8, M));
        continue;
      }
      if (u >= 1) continue;
      bird = true;
      if (!st.seen.has(q)) {
        st.seen.add(q);
        soundAt(st.stage, 'gull', q, { rate: 0.75, gain: 1.4 });
      }
      st.bird ??= st.stage.spawnMesh(keepsakeMesh('parrot'), HIDDEN);
      // Out to it, once round its masts, and back to where she is now.
      const hx = her?.x ?? q.x, hz = her?.z ?? q.z, out = u < 0.4 ? easeInOut(u / 0.4) : u > 0.6 ? 1 - easeInOut((u - 0.6) / 0.4) : 1;
      const a = Math.max(0, Math.min(1, (u - 0.4) / 0.2)) * Math.PI * 2, bx = u < 0.5 ? q.x : hx, bz = u < 0.5 ? q.z : hz;
      const x = bx + (q.toX + Math.sin(a) * 1.6 - bx) * out, z = bz + (q.toZ + (1 - Math.cos(a)) * 1.6 - bz) * out;
      const way = u < 0.5 ? Math.atan2(q.toX - bx, q.toZ - bz) : Math.atan2(bx - q.toX, bz - q.toZ);
      st.bird.setMatrix(fly(x, SEA_Y + 2.3 + Math.sin(u * Math.PI) * 1.6 + 0.12 * Math.sin(t * 22), z, way, 0.35, 0.3 * Math.sin(t * 22), 1.1, M));
      if (u > 0.55 && Math.floor((t - dt) * 7) !== Math.floor(t * 7)) {
        const gx = x, gz = z;
        st.fx.play('treasure-glint', glintMesh, 0.6, (k, m) => void facingCamera(gx, SEA_Y + 2.6 - k * 1.2, gz, Math.max(0.001, 0.45 * (1 - k)), m));
      }
    }
    if (!bird && st.bird) st.bird.setMatrix(HIDDEN);
    if (!shot && st.bowl) st.bowl.setMatrix(HIDDEN);
    if (!api.flown.length) {
      st.bird?.release();
      st.bowl?.release();
      st.bird = st.bowl = null;
    }
  },
  dispose(st) {
    st.bird?.release();
    st.bowl?.release();
    st.fx.release();
  },
});
