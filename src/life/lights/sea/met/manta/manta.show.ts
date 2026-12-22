// The manta ray as it is seen (Sea 36), from ./manta.rules.ts: a great dark shape under the water, its wings beating slowly,
// their tips and its back breaking the surface now and then; its leap, all of it out of the sea; its fall, flat, in a great
// ring of white water.
import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { soundAt } from '@/life/lights/sound/hooks';
import { clamp01, easeInOut } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { splash } from '../../life/splash';
import { MANTA_ROOT, mantaMesh, mantaUnderMesh, wingMesh } from '../kit/beasts.meshes';
import { Rounds } from '../kit/body';
import { Cast, Fresh } from '../kit/cast';
import { Signs } from '../kit/signs';
import lines from './manta.lines';
import manta, { MANTA, type MantaTold } from './manta.rules';

const SIZE = 1.15;
interface State {
  stage: LifeStage;
  fx: Fx;
  cast: Cast;
  signs: Signs;
  rounds: Rounds;
  fresh: Fresh<MantaTold>;
  n: number;
  y: number;
  pitch: number;
  roll: number;
  yaw: number;
  out: boolean;
  m: Mat4;
  m2: Mat4;
  m3: Mat4;
}
const grid = (): Mat4 => new Array<number>(16).fill(0);
export default defineSystem<State>({
  id: 'lights.sea.manta',
  order: 46,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), cast: new Cast(ctx.stage), signs: new Signs(ctx.stage, { strokes: 50, washes: 0, discs: 1 }), rounds: new Rounds(ctx.stage, 'manta'), fresh: new Fresh(), n: 0, y: -0.5, pitch: 0, roll: 0, yaw: 0, out: false, m: grid(), m2: grid(), m3: grid() }),
  update(st, dt, signals) {
    st.fx.step(dt);
    const e = empireOf(st.stage), api = e ? contentOf(e, manta) : null, k = api?.now;
    st.cast.begin();
    st.signs.begin();
    st.rounds.begin();
    for (const q of st.fresh.of(api?.told ?? [])) {
      if (q.what === 'up') {
        sayAtSea({ ui: 'manta-up', text: lines.line('manta.up'), x: q.x, y: SEA_Y + 1, z: q.z, life: 5 }, st.stage);
        soundAt(st.stage, 'whale', q, { gain: 0.5, rate: 1.35 });
      }
      if (q.what === 'angry') sayAtSea({ ui: 'manta-angry', text: lines.line('manta.angry'), x: q.x, y: SEA_Y + 1, z: q.z, life: 4.5 }, st.stage);
      if (q.what === 'mark') soundAt(st.stage, 'serpent-warn', q, { gain: 0.6, rate: 0.8 });
      if (q.what === 'splash' || q.what === 'slam' || q.what === 'struck') {
        splash(st.fx, st.stage, q.x, q.z, 1.9);
        for (let i = 0; i < 5; i++) splash(st.fx, st.stage, q.x + Math.sin(i * 1.26) * 1.7, q.z + Math.cos(i * 1.26) * 1.7, 0.8, 0.04 * i);
        soundAt(st.stage, 'splash-big', q, { rate: 0.8 });
        if (q.what === 'struck') soundAt(st.stage, 'hit-wood', q);
      }
      if (q.what === 'hit' || q.what === 'dead') splash(st.fx, st.stage, q.x, q.z, 0.9);
    }
    if (k) {
      const t = signals.time.seconds, fresh = st.n !== k.n;
      if (fresh) Object.assign(st, { n: k.n, y: -0.7, pitch: 0, roll: 0, yaw: k.yaw, out: false });
      const her = seaOf(st.stage)?.voyage?.boat, under = !!her && Math.hypot(her.x - k.x, her.z - k.z) < 3.6;
      // It rides with its back just out of the water, and goes down whole to pass beneath her, only its shape seen then. (Its
      // wings droop as it goes: raised, their tips would stand out of the sea with nothing between them.)
      const deep = under || (k.phase === 'glide' && Math.sin(t * 0.45) < -0.55);
      let y = deep ? -0.95 : 0.03 + 0.04 * Math.sin(t * 0.9), pitch = 0, roll = 0, flap = deep ? -0.22 : -0.05 + 0.17 * Math.sin(t * 2.1), quick = 3;
      const air = (u: number, high: number): void => {
        y = -0.2 + (high + 0.2) * 4 * u * (1 - u);
        pitch = 0.75 * (1 - 2 * u);
        flap = 0.45 * Math.sin(u * Math.PI * 3);
        quick = 24;
      };
      if (k.phase === 'leap') air(clamp01(k.pt / MANTA.leap), MANTA.high);
      else if (k.phase === 'mark') {
        const u = (k.pt - (MANTA.mark - MANTA.leap)) / MANTA.leap;
        if (u > 0) air(clamp01(u), MANTA.high * 1.15);
        else y = -0.9;
      } else if (k.phase === 'winded') [y, flap] = [0.06 + 0.03 * Math.sin(t * 2), 0.08 * Math.sin(t * 3)];
      else if (k.phase === 'leave') y = -0.2 - 0.8 * clamp01(k.pt / 3);
      else if (k.phase === 'dead') {
        const s = clamp01((k.pt - 2.8) / (MANTA.dies - 2.8));
        [y, roll, flap] = [0.05 - 1.3 * s * s, Math.PI * easeInOut(clamp01(k.pt / 1.3)), 0.35 * (1 - s)];
      }
      const q = 1 - Math.exp(-dt * quick);
      st.y += (y - st.y) * q;
      st.pitch += (pitch - st.pitch) * q;
      st.roll += (roll - st.roll) * q;
      st.yaw += Math.atan2(Math.sin(k.yaw - st.yaw), Math.cos(k.yaw - st.yaw)) * Math.min(1, dt * 5);
      if (st.y > 0.35 && !st.out) splash(st.fx, st.stage, k.x, k.z, 1.2, 0, k.yaw);
      st.out = st.y > 0.35;
      const body = fly(k.x, SEA_Y + st.y, k.z, st.yaw, st.pitch, st.roll, SIZE, st.m);
      if (st.y > -0.62) {
        st.cast.put('body', mantaMesh, body);
        for (const s of [1, -1] as const) st.cast.put(`wing${s}`, () => wingMesh(s), mulInto(st.m2, body, fly(MANTA_ROOT[0] * s, MANTA_ROOT[1], MANTA_ROOT[2], 0, 0, s * flap, 1, st.m3)));
      }
      const gone = k.phase === 'leave' ? clamp01((k.pt - 1) / 3) : k.phase === 'dead' ? clamp01((k.pt - 3) / 1.6) : 0, high = clamp01(st.y / 2);
      const s = SIZE * (1 + 0.12 * high), beat = 1 - 0.06 * Math.abs(flap);
      st.cast.put('under', mantaUnderMesh, place(k.x, SEA_Y + 0.026, k.z, st.yaw, s * beat, 1, s, st.m), (0.6 - 0.35 * high) * (1 - gone) * Math.min(1, k.t / 1.5));
      if (k.mark) st.signs.round(k.mark.x, k.mark.z, MANTA.round, clamp01(k.pt / MANTA.mark), t);
      if (k.phase !== 'dead' && k.phase !== 'leave') st.rounds.add(k.x, SEA_Y + Math.max(0, st.y) + 0.05, k.z, 1.4);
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
