// The old turtle as it is seen (Sea 36), from ./old-turtle.rules.ts: an islet that turns out to have a head. It rises streaming,
// paddles slowly, looks round at her as she comes near and blinks; the chest on its back is handed over in an arc; then
// down it goes, trees and all, in rings of white water.
import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { empireOf } from '@/life/lights/empire';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { soundAt } from '@/life/lights/sound/hooks';
import { clamp01, easeInOut } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { chestMesh } from '@/parts/lights/shore';
import { splash } from '../../life/splash';
import { flipperMesh, isletMesh, TURTLE_NECK, turtleHeadMesh, turtleUnderMesh } from '../kit/beasts.meshes';
import { Cast, Fresh } from '../kit/cast';
import lines from './old-turtle.lines';
import turtle, { TURTLE, type TurtleTold } from './old-turtle.rules';

/** Where the chest stands on its back, and its size. */
const CHEST = { x: 0.75, y: 1.66, z: 0.75, size: 2.3 } as const;
interface State {
  stage: LifeStage;
  fx: Fx;
  cast: Cast;
  fresh: Fresh<TurtleTold>;
  n: number;
  ring: number;
  m: Mat4;
  m2: Mat4;
  m3: Mat4;
}
const grid = (): Mat4 => new Array<number>(16).fill(0);
export default defineSystem<State>({
  id: 'lights.sea.old-turtle',
  order: 46,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), cast: new Cast(ctx.stage), fresh: new Fresh(), n: 0, ring: 0, m: grid(), m2: grid(), m3: grid() }),
  update(st, dt, signals) {
    st.fx.step(dt);
    const e = empireOf(st.stage), api = e ? contentOf(e, turtle) : null, k = api?.now;
    st.cast.begin();
    for (const q of st.fresh.of(api?.told ?? [])) {
      const white = (size: number): void => {
        for (let i = 0; i < 8; i++) splash(st.fx, st.stage, q.x + Math.sin((i / 8) * 6.28) * 2.7, q.z + Math.cos((i / 8) * 6.28) * 3, size * (0.8 + 0.3 * (i % 2)), 0.1 + i * 0.12);
      };
      if (q.what === 'up') {
        white(0.9);
        sayAtSea({ ui: 'old-turtle-up', text: lines.line('old-turtle.up'), x: q.x, y: SEA_Y + 3, z: q.z, life: 6 }, st.stage);
        soundAt(st.stage, 'whale', q, { gain: 0.8, rate: 0.75 });
      }
      if (q.what === 'gift' && k) {
        sayAtSea({ ui: 'old-turtle-gift', text: lines.line('old-turtle.gift'), x: q.x, y: SEA_Y + 3, z: q.z, life: 4.5 }, st.stage);
        soundAt(st.stage, 'whale', q, { gain: 0.6, rate: 1 });
        const c = Math.cos(k.yaw), s = Math.sin(k.yaw), x0 = k.x + CHEST.x * c + CHEST.z * s, z0 = k.z - CHEST.x * s + CHEST.z * c, her = seaOf(st.stage)?.voyage.boat;
        st.fx.play('turtle-chest', chestMesh, 1.15, (t, m) => {
          const u = easeInOut(t), x1 = her?.x ?? x0, z1 = her?.z ?? z0, size = CHEST.size * (t > 0.85 ? Math.max(0.01, (1 - t) / 0.15) : 1);
          fly(x0 + (x1 - x0) * u, SEA_Y + CHEST.y * (1 - u) + 0.4 * u + 2.2 * 4 * t * (1 - t), z0 + (z1 - z0) * u, k.yaw + t * 3, 0, 0, size, m as Mat4);
        });
      }
      if (q.what === 'startled') {
        sayAtSea({ ui: 'old-turtle-startled', text: lines.line('old-turtle.startled'), x: q.x, y: SEA_Y + 2, z: q.z, life: 4 }, st.stage);
        soundAt(st.stage, 'splash-big', q, { rate: 0.75 });
      }
      if (q.what === 'startled' || q.what === 'dive') white(1.1);
    }
    if (k) {
      const t = signals.time.seconds, rise = k.phase === 'rise' ? easeInOut(clamp01(k.pt / (TURTLE.rises - 0.4))) : 1, down = k.phase === 'dive' ? clamp01((k.pt - 0.25) / (TURTLE.dives - 0.6)) : 0;
      const deep = 5.2 * (1 - rise) + 5.6 * easeInOut(down), slow = Math.sin(t * 0.9);
      const body = fly(k.x, SEA_Y - deep + 0.05 * Math.sin(t * 0.7), k.z, k.yaw, 0.025 * Math.sin(t * 0.6) - 0.2 * Math.sin(down * Math.PI), 0.02 * Math.sin(t * 0.5), 1, st.m);
      st.cast.put('islet', isletMesh, body);
      // Its head turns to her, dips as it breathes, bows as it gives.
      const bow = k.phase === 'given' ? 0.35 * Math.sin(clamp01(k.pt / 1.8) * Math.PI) : 0;
      st.cast.put('head', turtleHeadMesh, mulInto(st.m2, body, fly(TURTLE_NECK[0], TURTLE_NECK[1] - 0.1, TURTLE_NECK[2] - 0.2, k.look * 0.8, 0.05 * Math.sin(t * 0.8) - bow, 0, 1, st.m3)));
      for (const s of [1, -1] as const) {
        const f = (z: number, x: number, size: number, ph: number): void => void st.cast.put(`flipper${s}`, () => flipperMesh(s), mulInto(st.m2, body, fly(x * s, 0.06, z, s * (0.35 * Math.sin(t * 0.9 + ph) + (z > 0 ? -0.35 : 0.55)), 0, s * (0.1 + 0.1 * slow), size, st.m3)));
        f(1.75, 2.0, 1, 0);
        f(-2.1, 1.35, 0.62, 1.6);
      }
      if (k.phase !== 'given' && !api!.told.some((q) => q.what === 'gift') && !(k.phase === 'dive' && !k.startled && k.by >= 1)) st.cast.put('chest', chestMesh, mulInto(st.m2, body, fly(CHEST.x, CHEST.y, CHEST.z, 0.6, 0, 0, CHEST.size, st.m3)));
      st.cast.put('under', turtleUnderMesh, place(k.x, SEA_Y + 0.02, k.z, k.yaw, 1.08, 1, 1.08, st.m), 0.42 * Math.min(1, rise * 1.5) * (1 - clamp01(down * 1.3)));
      if ((st.ring -= dt) <= 0 && down < 0.6) {
        st.ring = 1.6;
        wakeRing(st.stage, k.x, k.z, 2.9, 1.45, 2.4);
      }
    }
    st.cast.end();
  },
  dispose(st) {
    st.cast.release();
    st.fx.release();
  },
});
