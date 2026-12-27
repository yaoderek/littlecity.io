// Sharks round a wreck as they are seen (Sea 36), from ./sharks.rules.ts: a broken hull listing in the water, tall fins going
// round it; one that lines up on her lies nose on with its back out, its lane drawn; its rush throws spray. Beaten, it rolls
// over, floats a moment and sinks.
import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { empireOf } from '@/life/lights/empire';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { sayAtSea } from '@/life/lights/sea/show';
import { soundAt } from '@/life/lights/sound/hooks';
import { clamp01, easeInOut } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { wreckMesh } from '@/parts/lights/landfall';
import { splash } from '../../life/splash';
import { SHARK_HINGE, sharkMesh, sharkTailMesh, sharkUnderMesh } from '../kit/beasts.meshes';
import { Rounds } from '../kit/body';
import { Cast, Fresh } from '../kit/cast';
import { Signs } from '../kit/signs';
import { cutMesh } from '../swordfish/swordfish.meshes';
import lines from './sharks.lines';
import sharks, { SHARK, type SharkTold } from './sharks.rules';

interface Eased {
  y: number;
  pitch: number;
  roll: number;
  spray: number;
}
interface State {
  stage: LifeStage;
  fx: Fx;
  cast: Cast;
  signs: Signs;
  rounds: Rounds;
  fresh: Fresh<SharkTold>;
  n: number;
  all: Eased[];
  m: Mat4;
  m2: Mat4;
  m3: Mat4;
}
const grid = (): Mat4 => new Array<number>(16).fill(0);
export default defineSystem<State>({
  id: 'lights.sea.sharks',
  order: 46,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), cast: new Cast(ctx.stage), signs: new Signs(ctx.stage, { strokes: 30, washes: 12, discs: 0 }), rounds: new Rounds(ctx.stage, 'sharks'), fresh: new Fresh(), n: 0, all: [], m: grid(), m2: grid(), m3: grid() }),
  update(st, dt, signals) {
    st.fx.step(dt);
    const e = empireOf(st.stage), api = e ? contentOf(e, sharks) : null;
    st.cast.begin();
    st.signs.begin();
    st.rounds.begin();
    for (const q of st.fresh.of(api?.told ?? [])) {
      if (q.what === 'up') sayAtSea({ ui: 'sharks-up', text: lines.line('sharks.up'), x: q.x, y: SEA_Y + 1, z: q.z, life: 4.5 }, st.stage);
      if (q.what === 'stores') sayAtSea({ ui: 'sharks-stores', text: lines.line('sharks.stores'), x: q.x, y: SEA_Y + 1, z: q.z, life: 4 }, st.stage);
      if (q.what === 'turn') {
        soundAt(st.stage, 'serpent-warn', q, { gain: 0.45, rate: 1.25 });
        wakeRing(st.stage, q.x, q.z, 0.4, 2.8, 1.2);
      }
      if (q.what === 'rush') soundAt(st.stage, 'splash', q, { gain: 0.8, rate: 1.1 });
      if (q.what === 'bite') {
        soundAt(st.stage, 'hit-wood', q, { gain: 0.8, rate: 1.05 });
        splash(st.fx, st.stage, q.x, q.z, 0.8);
      }
      if (q.what === 'hit' || q.what === 'dead') {
        splash(st.fx, st.stage, q.x, q.z, q.what === 'dead' ? 1.1 : 0.8);
        soundAt(st.stage, 'splash-big', q, { gain: 0.6, rate: 1.2 });
      }
    }
    const k = api?.now;
    if (k) {
      const t = signals.time.seconds, going = k.going === null ? 0 : clamp01(k.going / (SHARK.leaves - 0.5));
      if (st.n !== k.n) {
        st.n = k.n;
        st.all = k.all.map(() => ({ y: -1, pitch: 0, roll: 0, spray: 0 }));
      }
      // The wreck: heeled and awash, riding the swell; at the end it goes down by the stern.
      const sink = k.sinks === null ? 0 : clamp01(k.sinks / (SHARK.dies + 1.2)), came = easeInOut(clamp01(k.t / 1.8));
      if (sink < 1) st.cast.put('wreck', wreckMesh, fly(k.wreck.x, SEA_Y - 0.22 + 0.05 * Math.sin(t * 1.1) - 1.6 * (1 - came) - 2.9 * sink * sink, k.wreck.z, k.wreck.yaw, 0.1 + 0.03 * Math.sin(t * 0.8) + 0.55 * sink, 0.42 + 0.05 * Math.sin(t * 0.95), 1.05, st.m));
      k.all.forEach((f, i) => {
        const d = st.all[i];
        if (!d || f.phase === 'gone') return;
        let y = -0.2, pitch = 0, roll = 0.05 * Math.sin(t * 1.2 + i * 2);
        if (f.phase === 'turn') [y, pitch] = [0.02, 0.06 + 0.015 * Math.sin(t * 24)];
        else if (f.phase === 'rush') [y, pitch] = [0.05, 0.03];
        else if (f.phase === 'past') y = f.pt < SHARK.away - 0.8 ? -0.6 : -0.22;
        else if (f.phase === 'dead') {
          const up = clamp01(f.pt / 0.9), s = clamp01((f.pt - 2.6) / (SHARK.dies - 2.6));
          y = up < 1 ? -0.1 + 1.1 * 4 * up * (1 - up) : 0.03 + 0.03 * Math.sin(f.pt * 3) - 1.1 * s * s;
          pitch = up < 1 ? 0.6 * (1 - 2 * up) : -0.4 * s;
          roll = Math.PI * easeInOut(up);
        } else if (going > 0) y = -0.2 - 0.9 * easeInOut(going);
        const q = 1 - Math.exp(-dt * (f.phase === 'dead' ? 22 : 5));
        d.y += (y - d.y) * q;
        d.pitch += (pitch - d.pitch) * q;
        d.roll += (roll - d.roll) * q;
        const body = fly(f.x, SEA_Y + d.y, f.z, f.yaw, d.pitch, d.roll, 1.12, st.m);
        st.cast.put('body', sharkMesh, body);
        const beat = f.phase === 'dead' ? 0.1 * Math.sin(t * 4) * (1 - clamp01(f.pt / 2)) : (f.phase === 'turn' ? 0.34 : 0.26) * Math.sin(t * (f.phase === 'rush' ? 24 : f.phase === 'turn' ? 15 : 7) + i * 2);
        st.cast.put('tail', sharkTailMesh, mulInto(st.m2, body, fly(SHARK_HINGE[0], SHARK_HINGE[1], SHARK_HINGE[2], beat, 0, 0, 1, st.m3)));
        const fade = f.phase === 'dead' ? clamp01((f.pt - 2.8) / 1) : going, under = clamp01((0.05 - d.y) / 0.2);
        st.cast.put('under', sharkUnderMesh, place(f.x, SEA_Y + 0.028, f.z, f.yaw, 1.12, 1, 1.12, st.m), (0.08 + 0.36 * under) * (1 - fade) * Math.min(1, k.t));
        const cuts = f.phase !== 'dead' && d.y > -0.4 && f.v > 0.8 ? clamp01(f.v / 3.5) * (1 - fade) : 0;
        if (cuts > 0.02) st.cast.put('cut', cutMesh, place(f.x + Math.sin(f.yaw) * 0.1, SEA_Y + 0.045, f.z + Math.cos(f.yaw) * 0.1, f.yaw, 1.3, 1, 1.1 + f.v * 0.2, st.m), 0.75 * cuts);
        if (f.phase === 'rush' && (d.spray -= dt) <= 0) {
          d.spray = 0.1;
          splash(st.fx, st.stage, f.x, f.z, 0.42, 0, f.yaw);
        }
        if (f.lane) st.signs.lane(f.lane.x0, f.lane.z0, f.lane.x1, f.lane.z1, SHARK.width, f.phase === 'rush' ? 1 : clamp01(f.pt / SHARK.sign), f.phase === 'rush' ? clamp01(Math.hypot(f.x - f.lane.x0, f.z - f.lane.z0) / Math.hypot(f.lane.x1 - f.lane.x0, f.lane.z1 - f.lane.z0)) : 0);
        if (f.phase !== 'dead' && k.going === null) st.rounds.add(f.x, SEA_Y + 0.15, f.z, 0.9);
      });
    }
    st.cast.end();
    st.signs.end();
    st.rounds.end();
  },
  dispose(st) {
    st.cast.release();
    st.signs.release();
    st.rounds.release();
    st.fx.release();
  },
});
