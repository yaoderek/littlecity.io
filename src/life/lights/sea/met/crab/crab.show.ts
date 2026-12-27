// The giant crab as it is seen (Sea 36), from ./crab.rules.ts: it heaves up out of the shallows, streaming; shut, it crouches
// with its claws folded before its face; to throw it rears, both claws high over it with a rock between; struck open it reels
// back. Beaten, its claws drop, it settles and slides under.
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
import { splash } from '../../life/splash';
import { clawMesh, CRAB_SHOULDER, crabMesh, crabUnderMesh, rockMesh } from '../kit/beasts.meshes';
import { Rounds } from '../kit/body';
import { Cast, Fresh } from '../kit/cast';
import { Signs } from '../kit/signs';
import lines from './crab.lines';
import crab, { CRAB, type CrabTold } from './crab.rules';

/** How much bigger than its mesh it stands. */
const SIZE = 1.15;
interface State {
  stage: LifeStage;
  fx: Fx;
  cast: Cast;
  signs: Signs;
  rounds: Rounds;
  fresh: Fresh<CrabTold>;
  /** Eased: its height, its rearing, its claws' lift, their folding in. */
  y: number;
  rear: number;
  lift: number;
  fold: number;
  n: number;
  jolt: number;
  clanged: boolean;
  m: Mat4;
  m2: Mat4;
  m3: Mat4;
}
const grid = (): Mat4 => new Array<number>(16).fill(0);
export default defineSystem<State>({
  id: 'lights.sea.crab',
  order: 46,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), cast: new Cast(ctx.stage), signs: new Signs(ctx.stage, { strokes: 80, washes: 0, discs: 3 }), rounds: new Rounds(ctx.stage, 'crab'), fresh: new Fresh(), y: -2.4, rear: 0, lift: 0, fold: 1, n: 0, jolt: 0, clanged: false, m: grid(), m2: grid(), m3: grid() }),
  update(st, dt, signals) {
    st.fx.step(dt);
    const e = empireOf(st.stage), api = e ? contentOf(e, crab) : null, k = api?.now;
    st.cast.begin();
    st.signs.begin();
    st.rounds.begin();
    for (const q of st.fresh.of(api?.told ?? [])) {
      if (q.what === 'up') {
        sayAtSea({ ui: 'crab-up', text: lines.line('crab.up'), x: q.x, y: SEA_Y + 3, z: q.z, life: 5 }, st.stage);
        for (let i = 0; i < 4; i++) splash(st.fx, st.stage, q.x + Math.sin(i * 1.7) * 1.1, q.z + Math.cos(i * 1.7) * 0.9, 0.8 + (i % 2) * 0.5, 0.15 + i * 0.22);
        soundAt(st.stage, 'splash-big', q, { gain: 0.8, rate: 0.85 });
      }
      if (q.what === 'lift') soundAt(st.stage, 'creak', q, { gain: 0.8, rate: 1.4 });
      if (q.what === 'throw') soundAt(st.stage, 'rope', q, { gain: 0.8, rate: 0.8 });
      if (q.what === 'clang') {
        soundAt(st.stage, 'hit-stone', q, { gain: 0.8, rate: 1.7 });
        st.jolt = 0.5;
        if (!st.clanged) sayAtSea({ ui: 'crab-clang', text: lines.line('crab.clang'), x: q.x, y: SEA_Y + 3, z: q.z, life: 3 }, st.stage);
        st.clanged = true;
      }
      if (q.what === 'hit' || q.what === 'dead') {
        st.jolt = 1;
        soundAt(st.stage, 'crumble', q, { gain: 0.45, rate: 1.8 });
      }
      if (q.what === 'fall' || q.what === 'struck') {
        splash(st.fx, st.stage, q.x, q.z, 1.25);
        soundAt(st.stage, q.what === 'struck' ? 'hit-wood' : 'splash-big', q, { gain: 0.8 });
      }
    }
    if (k) {
      if (st.n !== k.n) Object.assign(st, { n: k.n, y: -2.6, rear: 0, lift: 0, fold: 1, jolt: 0, clanged: false });
      const t = signals.time.seconds, dead = k.phase === 'dead', sink = k.phase === 'sink' ? clamp01(k.pt / CRAB.sinks) : dead ? clamp01((k.pt - 2.4) / (CRAB.dies - 2.4)) : 0;
      const up = k.phase === 'lift' ? easeInOut(clamp01(k.pt / 0.7)) : 0, flung = k.phase === 'open' ? 1 : 0, reel = k.phase === 'reel' ? Math.sin(clamp01(k.pt / CRAB.reel) * Math.PI) : 0;
      const to = (a: number, b: number, r: number): number => a + (b - a) * (1 - Math.exp(-r * dt));
      st.y = to(st.y, dead ? -0.35 - 2.6 * sink * sink : k.phase === 'sink' ? -2.8 * easeInOut(sink) : k.phase === 'rise' && k.pt < 0.15 ? -2.4 : k.phase === 'shut' ? -0.12 : 0.18, 4);
      st.rear = to(st.rear, up * 0.24 - flung * 0.2 + reel * 0.42 + (dead ? 0.12 : 0), flung ? 16 : 7);
      st.lift = to(st.lift, up * 1.45 + flung * 0.35 + reel * 0.7 - (dead ? 0.35 : 0), flung ? 20 : 7);
      st.fold = to(st.fold, k.phase === 'shut' || k.phase === 'rise' ? 1 : dead ? 0.1 : k.phase === 'lift' ? 0.42 : 0, 7);
      st.jolt = Math.max(0, st.jolt - dt * 1.8);
      const shake = st.jolt * 0.1 * Math.sin(t * 46), side = Math.sin(t * 0.9) * 0.22 * (dead ? 0 : 1);
      const x = k.x + Math.cos(k.yaw) * side, z = k.z - Math.sin(k.yaw) * side;
      const body = fly(x, SEA_Y + (st.y + 0.035 * Math.sin(t * 2.2)) * SIZE, z, k.yaw + shake, st.rear, shake * 0.7 + 0.03 * Math.sin(t * 1.8), SIZE, st.m);
      st.cast.put('body', crabMesh, body);
      for (const s of [1, -1] as const) {
        const h = CRAB_SHOULDER, open = 0.5 - 0.95 * st.fold + 0.06 * Math.sin(t * 1.6 + s);
        mulInto(st.m2, body, fly(h[0] * s, h[1], h[2], s * open, st.lift, 0, 1, st.m3));
        st.cast.put(`claw${s}`, () => clawMesh(s), st.m2);
      }
      st.cast.put('under', crabUnderMesh, place(x, SEA_Y + 0.025, z, k.yaw, SIZE * 1.25, 1, SIZE * 1.25, st.m), 0.34 * clamp01((st.y + 2.2) / 1.6));
      if (k.phase !== 'dead' && Math.random() < dt * 0.9) wakeRing(st.stage, x, z, 1.3, 3, 1.6);
      if (k.phase !== 'dead' && k.phase !== 'sink') st.rounds.add(x, SEA_Y + 0.8, z, 1.5);
      for (const q of k.rocks) {
        st.signs.round(q.x, q.z, q.r, clamp01(q.t / q.T), t);
        if (q.t < q.hold) continue;
        const u = (q.t - q.hold) / (q.T - q.hold);
        st.cast.put('rock', rockMesh, fly(q.x0 + (q.x - q.x0) * u, SEA_Y + 3 * (1 - u) + 4.4 * 4 * u * (1 - u) * 0.8, q.z0 + (q.z - q.z0) * u, t * 2, t * 5, 0, 1, st.m));
      }
      // The rock between its claws, from the moment it lifts.
      if (k.phase === 'lift') st.cast.put('rock', rockMesh, mulInto(st.m2, body, fly(0, 0.55 + 1.75 * clamp01(st.lift / 1.45), 1.25 - 0.85 * clamp01(st.lift / 1.45), 0, 0, 0, clamp01(k.pt / 0.35), st.m3)));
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
