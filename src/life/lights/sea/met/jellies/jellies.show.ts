// The lantern jellies as they are seen (Sea 36), from ./jellies.rules.ts: pink bells opening and closing on the water, arms
// trailing under it, a round of light about each. Popped, a bell swells, is gone in white water, and its light goes out.
import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { sayAtSea } from '@/life/lights/sea/show';
import { soundAt } from '@/life/lights/sound/hooks';
import { clamp01, easeInOut } from '@/life/motion/ease';
import { fly, place } from '@/life/motion/pose';
import { splash } from '../../life/splash';
import { bellMesh, haloMesh, trailMesh } from '../kit/beasts.meshes';
import { Rounds } from '../kit/body';
import { Cast, Fresh } from '../kit/cast';
import jellies, { JELLY, type JellyTold } from './jellies.rules';
import lines from './jellies.lines';

interface State {
  stage: LifeStage;
  fx: Fx;
  cast: Cast;
  rounds: Rounds;
  fresh: Fresh<JellyTold>;
  m: Mat4;
}
export default defineSystem<State>({
  id: 'lights.sea.jellies',
  order: 46,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), cast: new Cast(ctx.stage), rounds: new Rounds(ctx.stage, 'jellies'), fresh: new Fresh(), m: new Array<number>(16).fill(0) }),
  update(st, dt, signals) {
    st.fx.step(dt);
    const e = empireOf(st.stage), api = e ? contentOf(e, jellies) : null;
    st.cast.begin();
    st.rounds.begin();
    if (api) {
      api.evening(signals.time.light < 0.75);
      for (const q of st.fresh.of(api.told)) {
        if (q.what === 'up') sayAtSea({ ui: 'jellies-up', text: lines.line('jellies.up'), x: q.x, y: SEA_Y + 1, z: q.z, life: 5 }, st.stage);
        else if (q.what === 'pop') {
          splash(st.fx, st.stage, q.x, q.z, 0.7);
          soundAt(st.stage, 'spout', q, { gain: 0.7, rate: 1.5 + 0.06 * ((q.i ?? 0) % 5) });
        } else {
          splash(st.fx, st.stage, q.x, q.z, 0.35);
          soundAt(st.stage, q.what === 'hurt' ? 'hit-wood' : 'splash', q, { gain: 0.5, rate: 1.6 });
        }
      }
      const k = api.now, t = signals.time.seconds, night = 1 - signals.time.light;
      if (k) {
        const going = k.going === null ? 0 : easeInOut(clamp01(k.going / (JELLY.sinks - 0.3)));
        for (const j of k.all) {
          const up = easeInOut(clamp01((k.t - (j.i % 5) * 0.18) / (JELLY.up - 0.8))) * (1 - going), beat = Math.sin(t * 1.9 + j.beat), S = j.size * 1.35;
          const pop = j.dead === null ? 0 : j.dead / 0.16;
          if (pop >= 1 || up <= 0.01) continue;
          const wide = S * (1 + 0.09 * beat + 0.35 * pop), tall = S * (1 - 0.13 * beat - 0.3 * pop);
          st.cast.put('halo', haloMesh, place(j.x, SEA_Y + 0.02, j.z, j.beat, S * (1.7 + 0.1 * beat), 1, S * (1.7 + 0.1 * beat), st.m), up * (0.1 + 0.2 * night) * (1 - pop));
          st.cast.put('trail', trailMesh, place(j.x, SEA_Y + 0.035, j.z, j.beat + 0.12 * Math.sin(t * 0.7 + j.beat), wide, 1, wide, st.m), 0.5 * up * (1 - pop));
          const m = fly(j.x, SEA_Y + 0.05 + 0.05 * beat - 0.95 * S * (1 - up), j.z, j.beat, 0.07 * Math.sin(t * 0.9 + j.beat), 0.06 * Math.cos(t * 0.8 + j.beat), 1, st.m);
          for (let q = 0; q < 3; q++) [m[q], m[4 + q], m[8 + q]] = [m[q]! * wide, m[4 + q]! * tall, m[8 + q]! * wide];
          if (j.dead === null) st.rounds.add(j.x, SEA_Y + 0.2, j.z, 0.75);
          st.cast.put('bell', bellMesh, m, 1, 0, 0, night > 0.25 ? 2 : 0);
        }
      }
    }
    st.cast.end();
    st.rounds.end();
  },
  dispose(st) {
    st.cast.release();
    st.rounds.release();
    st.fx.release();
  },
});
