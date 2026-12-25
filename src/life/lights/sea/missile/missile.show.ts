// The missile as it is seen and heard (Fighting 36), drawn from its pilot (./pilot.ts) and nothing else. Owner: Sea.
//
//   the breath   the water boils over the boat; every mesh the nuke will want is drawn once, out of sight
//   the launch   a column of water, crowns of spray round it, drops falling back
//   the flight   the missile with its flame (as long as its fuel), a trail of the Free game's smoke that stays in the sky,
//                lines of wind, a wake where it skims
//   the hit      the Free game's nuke (src/life/mischief), not drawn here

import { SEA_Y } from '@/core/grid';
import { rand } from '@/core/rand';
import type { MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { splashAt, warmHits } from '@/life/lights/fighting/blast/hit';
import { ashMesh, dustMesh, dustWallMesh, emberMesh, fireLobeMesh, firelightMesh, nukeCoreMesh, shockBandMesh, shockRingMesh, smokeMesh, sprayMesh } from '@/life/mischief/meshes';
import { easeOut } from '@/life/motion/ease';
import { fly, place } from '@/life/motion/pose';
import { Fx } from '../acts/gun.show';
import { crownMesh } from '../life/splash';
import { strokeMesh } from '../meshes';
import { flameMesh, lidMesh, missileMesh, tracerMesh, tubeMesh, windMesh } from './art';
import { FLIGHT, noseOf } from './flight';
import { flownOn, type Flown } from './pilot';
import { missileSound, type MissileSound } from './sound';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const SIZE = 1.15;
/** The trail: a puff every `every` columns, this many at most, staying this long (seconds) and growing to this. */
const TRAIL = { every: 0.85, most: 760, life: 24, grow: 1.6, wide: 1.5 } as const;
/** Its flame's skins: how wide and long each is (columns), outer first. */
const FLAMES = [[0.4, 1.9], [0.4, 1.45], [0.4, 0.95]] as const;
/** The top of her tower (../boatyard/submersible: columns ahead of her middle, over the water). */
const HATCH = { z: 0.05, y: 1.08 } as const;
const WIND = { n: 26, ahead: 26 } as const;

/** Everything the nuke draws: each once before it is wanted, one a frame, so the bang costs no long frame. */
const NUKE_MESHES: readonly (() => MeshData)[] = [
  nukeCoreMesh, shockBandMesh, shockRingMesh, firelightMesh, sprayMesh, ashMesh, emberMesh,
  ...[0, 1, 2].flatMap((l) => [0, 1, 2, 3].map((t) => () => fireLobeMesh(l, t))),
  ...[0, 1, 2].flatMap((l) => [0, 1, 2].map((s) => () => smokeMesh(false, l, s))),
  ...[0, 1, 2].flatMap((l) => [() => smokeMesh(true, l), () => dustMesh(l), () => dustWallMesh('spray', l), () => dustWallMesh('dust', l), () => dustWallMesh('mist', l)]),
];

interface Puff {
  h: InstanceHandle;
  x: number;
  y: number;
  z: number;
  born: number;
  big: number;
  turn: number;
  set: boolean;
}

interface State {
  stage: LifeStage;
  fx: Fx;
  sound: MissileSound | null;
  of: Flown | null;
  body: InstanceHandle | null;
  flames: InstanceHandle[];
  hatch: { lid: InstanceHandle; tube: InstanceHandle } | null;
  tracers: InstanceHandle[];
  wind: { h: InstanceHandle; x: number; y: number; z: number; long: number }[];
  trail: Puff[];
  spare: InstanceHandle[][];
  puffs: number;
  gone: number;
  warm: InstanceHandle[];
  clock: number;
  burst: boolean;
  wakeAt: number;
  close: number;
  m: number[];
}

/** The column of water it comes up through. */
function launchSpray(st: State, x: number, z: number): void {
  splashAt(st.fx, st.stage, x, z, 3);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, r = i === 0 ? 0 : 0.7 + (i % 3) * 0.35, tall = (i === 0 ? 3.6 : 2.4) - r;
    st.fx.play('missile-crown', () => crownMesh(11), 1.25 + (i % 3) * 0.12, (t, m) => {
      const w = (0.9 + 1.5 * easeOut(t)) * Math.min(1, (1 - t) * 4);
      place(x + Math.cos(a) * r * (1 + t), SEA_Y - 0.05, z + Math.sin(a) * r * (1 + t), a, w, Math.max(0.02, tall * Math.sin(Math.PI * Math.min(1, t * 1.15) ** 0.7)), w, m);
    }, i * 0.025);
  }
  for (let i = 0; i < 26; i++) {
    const a = i * 2.399, out = 1 + 3.6 * rand(i, 'spray'), up = 1.4 + 3.4 * rand(i, 'high');
    st.fx.play('missile-spray', sprayMesh, 1.5, (t, m) => {
      const s = 0.42 * Math.min(1, t * 9) * (1 - t) ** 0.7 * (0.6 + 0.6 * rand(i, 'big'));
      place(x + Math.cos(a) * out * t, SEA_Y + up * 4 * t * (1 - t) + 0.1, z + Math.sin(a) * out * t, a, s, s, s, m);
    }, 0.02 + i * 0.012);
  }
}

export default defineSystem<State>({
  id: 'lights.sea.missile',
  order: 47,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), sound: null, of: null, body: null, flames: [], hatch: null, tracers: [], wind: [], trail: [], spare: [[], [], []], puffs: 0, gone: 0, warm: [], clock: 0, burst: false, wakeAt: 0, close: 0, m: [...HIDDEN] }),
  update(st, dt) {
    const o = flownOn(st.stage);
    if (!o && !st.of && !st.trail.length && !st.fx.count) return;
    st.clock += dt;
    st.fx.step(dt);
    const spawn = (mesh: () => MeshData): InstanceHandle => st.stage.spawnMesh(mesh(), HIDDEN);
    if (o && o !== st.of) {
      st.of = o;
      st.burst = false;
      st.puffs = 0;
      st.wakeAt = 0;
      st.close = 0;
      warmHits(st.fx);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.2, r = 0.25 + 0.5 * rand(i, 'boil');
        st.fx.play('life-crown', () => crownMesh(6), 0.4, (t, m) => {
          const w = 0.3 + 0.7 * t;
          place(o.from.x + Math.cos(a) * r, SEA_Y - 0.04, o.from.z + Math.sin(a) * r, a, w, Math.max(0.01, 0.7 * w * Math.sin(Math.PI * t)), w, m);
        }, 0.08 + i * 0.045);
      }
    }
    if (o && st.warm.length < NUKE_MESHES.length) st.warm.push(spawn(NUKE_MESHES[st.warm.length]!));
    // The hatch on her tower, thrown open in the held breath, and shut as she goes under.
    if (o && o.phase === 'breath') {
      const h = (st.hatch ??= { lid: spawn(lidMesh), tube: spawn(tubeMesh) }), yaw = (o.from.heading * Math.PI) / 180 + Math.PI, k = easeOut(Math.min(1, o.t / 0.28));
      const x = o.from.x + Math.sin(yaw) * HATCH.z, z = o.from.z + Math.cos(yaw) * HATCH.z;
      h.tube.setMatrix(place(x, SEA_Y + HATCH.y, z, yaw, 1, 1, 1, st.m));
      h.lid.setMatrix(fly(x - Math.sin(yaw) * 0.27, SEA_Y + HATCH.y + 0.02, z - Math.cos(yaw) * 0.27, yaw, k * 1.9, 0, 1, st.m));
    } else if (st.hatch && (!o || o.t > 0.25)) {
      st.hatch.lid.release();
      st.hatch.tube.release();
      st.hatch = null;
    }
    const f = o?.phase === 'flight' ? o.f : null;
    if (f && o) {
      if (!st.burst) {
        st.burst = true;
        launchSpray(st, o.from.x, o.from.z);
        st.sound = missileSound();
      }
      const n = noseOf(f), yaw = (f.heading * Math.PI) / 180 + Math.PI, pitch = (f.pitch * Math.PI) / 180;
      st.body ??= spawn(missileMesh);
      st.body.setMatrix(fly(f.x, f.y, f.z, yaw, pitch, f.bank, SIZE, st.m));
      // Its flame: as long as its fuel lasts, white at its heart; the last three seconds it coughs.
      const left = f.fuel / FLIGHT.fuel, cough = f.fuel <= 0 ? 0 : f.fuel < 3 && Math.sin(st.clock * 23) * Math.sin(st.clock * 7.3) > 0.25 ? 0.35 : 1;
      while (st.flames.length < FLAMES.length) st.flames.push(spawn(() => flameMesh(st.flames.length)));
      const long = (0.45 + 0.55 * left) * cough * (f.boosting ? 1.75 : 1);
      st.flames.forEach((h, i) => {
        const [w, l] = FLAMES[i]!, lick = 1 + 0.1 * Math.sin(st.clock * 61 + i * 2) + 0.07 * Math.sin(st.clock * 97 + i), back = 0.74 * SIZE;
        const m = fly(f.x - n[0] * back, f.y - n[1] * back, f.z - n[2] * back, yaw, pitch, f.bank, 1, st.m), wide = w * (0.7 + 0.3 * cough) * (f.boosting ? 1.15 : 1) * (2 - lick), far = l * long * lick;
        for (let c = 0; c < 3; c++) {
          m[c] = m[c]! * wide;
          m[4 + c] = m[4 + c]! * wide;
          m[8 + c] = m[8 + c]! * far;
        }
        h.setMatrix(far < 0.01 ? HIDDEN : m);
        h.setParams(1);
      });
      // The trail, a puff every so far along the way flown.
      const flown = f.age * FLIGHT.speed;
      while (st.puffs * TRAIL.every < flown && f.fuel > 0) {
        const back = flown - st.puffs * TRAIL.every + 2.1, i = st.puffs++, look = i % 3;
        if (st.trail.length >= TRAIL.most) {
          const old = st.trail.shift()!;
          st.spare[old.turn % 3]!.push(old.h);
        }
        st.trail.push({ h: st.spare[look]!.pop() ?? spawn(() => smokeMesh(false, look, 2)), x: f.x - n[0] * back, y: f.y - n[1] * back - 0.05, z: f.z - n[2] * back, born: st.clock, big: TRAIL.wide * (0.85 + 0.3 * rand(i, 'puff')), turn: i, set: false });
      }
      // Lines of wind: they hang in the air and it goes by them.
      const across: [number, number, number] = [Math.cos(yaw), 0, -Math.sin(yaw)], fast = f.speed / FLIGHT.speed;
      while (st.wind.length < WIND.n) st.wind.push({ h: spawn(windMesh), x: 0, y: -99, z: 0, long: 1 });
      st.wind.forEach((w, i) => {
        const ahead = (w.x - f.x) * n[0] + (w.y - f.y) * n[1] + (w.z - f.z) * n[2];
        if (w.y < -50 || ahead < -4 || ahead > WIND.ahead * 2) {
          const k = Math.floor(st.clock * 60), a = rand(i, k, 'way') * Math.PI * 2, r = 2.2 + 5 * rand(i, k, 'off'), d = (w.y < -50 ? rand(i, 'at') : 0.6 + 0.6 * rand(i, k, 'far')) * WIND.ahead;
          w.x = f.x + n[0] * d + across[0] * Math.cos(a) * r;
          w.y = Math.max(SEA_Y + 0.4, f.y + n[1] * d + Math.sin(a) * r);
          w.z = f.z + n[2] * d + across[2] * Math.cos(a) * r;
          w.long = 2.5 + 3.5 * rand(i, k, 'long');
        }
        const m = fly(w.x, w.y, w.z, yaw, pitch, 0, 1, st.m), thin = 0.045, l = w.long * fast * fast;
        for (let c = 0; c < 3; c++) {
          m[c] = m[c]! * thin;
          m[4 + c] = m[4 + c]! * thin;
          m[8 + c] = m[8 + c]! * l;
        }
        w.h.setMatrix(m);
        w.h.setParams(0.85);
      });
      // Skimming: two fans of spray thrown out, and a white line left on the water.
      if (f.skims && flown > st.wakeAt) {
        st.wakeAt = flown + 1.5;
        for (const s of [1, -1]) {
          const x = f.x - n[0] * 0.9, z = f.z - n[2] * 0.9;
          st.fx.play('missile-spray', sprayMesh, 0.8, (t, m) => {
            const out = s * (0.3 + 2.2 * easeOut(t)), k = 0.55 * Math.min(1, t * 8) * (1 - t);
            place(x + across[0] * out, SEA_Y + 0.1 + 3 * t * (1 - t), z + across[2] * out, s, k, k, k, m);
          });
          st.fx.play('missile-wake', strokeMesh, 2.6, (t, m) => {
            const out = s * (0.12 + 0.7 * easeOut(t));
            place(x + across[0] * out, SEA_Y + 0.03, z + across[2] * out, yaw, 0.34 * (1 - t), 1, 2.6, m);
          });
        }
      }
      // The enemy's shots at it: hot streaks past its nose.
      while (st.tracers.length < o.shots.length) st.tracers.push(spawn(tracerMesh));
      st.tracers.forEach((h, i) => {
        const s = o.shots[i];
        if (!s) return h.setMatrix(HIDDEN);
        h.setMatrix(fly(s.x, s.y, s.z, Math.atan2(s.vx, s.vz), Math.atan2(s.vy, Math.hypot(s.vx, s.vz)), 0, 1.5, st.m));
        h.setParams(1);
      });
      if (o.close > 0.3 && st.close <= 0) {
        st.sound?.whoosh(0);
        st.close = 0.35;
      } else st.close -= dt;
      st.sound?.step({ speed: fast, near: o.near, fuel: left, boost: f.boosting });
    } else if (st.body) {
      for (const h of [st.body, ...st.flames, ...st.tracers, ...st.wind.map((w) => w.h)]) h.setMatrix(HIDDEN);
      for (const w of st.wind) w.y = -99;
      st.sound?.end();
      st.sound = null;
    }
    if (!o && st.of) {
      st.of = null;
      for (const h of st.warm) h.release();
      st.warm = [];
      for (const h of [st.body, ...st.flames, ...st.tracers, ...st.wind.map((w) => w.h)]) h?.release();
      st.tracers = [];
      st.body = null;
      st.flames = [];
      st.wind = [];
    }
    // The trail stays in the sky: each puff opens behind it, hangs, and thins away at the end.
    let kept = 0;
    for (const p of st.trail) {
      const age = st.clock - p.born;
      if (age > TRAIL.life) {
        p.h.setMatrix(HIDDEN);
        st.spare[p.turn % 3]!.push(p.h);
        continue;
      }
      st.trail[kept++] = p;
      if (age > TRAIL.grow && age < TRAIL.life - 7) {
        if (p.set) continue;
        p.set = true;
      }
      const s = p.big * (0.16 + 0.84 * easeOut(Math.max(0, age - 0.05) / TRAIL.grow)) * Math.min(1, (TRAIL.life - age) / 7);
      p.h.setMatrix(place(p.x, p.y, p.z, p.turn * 1.7, s, s * 0.9, s, st.m));
    }
    st.trail.length = kept;
    if (!o && !kept) {
      for (const l of st.spare) for (const h of l.splice(0)) h.release();
    }
  },
  dispose(st) {
    st.sound?.end();
    st.fx.release();
    for (const h of [st.body, ...st.flames, ...st.tracers, ...st.warm, ...st.wind.map((w) => w.h), ...st.trail.map((p) => p.h), ...st.spare.flat(), st.hatch?.lid, st.hatch?.tube]) h?.release();
  },
});
