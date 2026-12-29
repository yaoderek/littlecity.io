// The missile as it is seen and heard (Fighting 36), drawn from its pilot (./pilot.ts) and nothing else. Owner: Sea.
//
//   the breath   the water boils over the boat; every mesh the nuke will want is drawn once, out of sight
//   the launch   a column of water, crowns of spray round it, drops falling back
//   the boom     as it passes its top speed: collars of vapour thrown open round it (./water.ts, ./flight.ts `booms`)
//   the flight   the missile with its flame (as long as its fuel), a trail of the Free game's smoke that stays in the sky,
//                lines of wind, a wake where it skims
//   the hit      the Free game's nuke (src/life/mischief), not drawn here

import { SEA_Y } from '@/core/grid';
import { rotationZ, type Vec3 } from '@/core/mat4';
import { rand } from '@/core/rand';
import { airBurst, readySmall } from '@/life/lights/fighting/blast/small/small.show';
import { soundAt } from '@/life/lights/sound/hooks';
import type { MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import { soonAt } from '@/life/lights/sound/hooks';
import { filmLaid } from '@/life/lights/films/hold';
import { warmHits } from '@/life/lights/fighting/blast/hit';
import { ashMesh, dustMesh, dustWallMesh, emberMesh, fireLobeMesh, firelightMesh, nukeCoreMesh, shockBandMesh, shockRingMesh, smokeMesh, sprayMesh } from '@/life/mischief/meshes';
import { appView } from '@/life/lights/view';
import { easeOut } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { Fx } from '../acts/gun.show';
import { wakeRing } from '../wake.show';
import { crownMesh } from '../life/splash';
import { strokeMesh } from '../meshes';
import { skimMesh, tracerMesh, windMesh } from './art';
import { glintMesh, missileMesh, missileNightMesh } from './body';
import { flameHardMesh, flameHeartMesh, flameTonguesMesh } from './fire';
import { FLIGHT, noseOf } from './flight';
import { missileOn, type Flown } from './pilot';
import { missileSound, type MissileSound } from './sound';
import { LAST } from './timer';
import { curtainMesh, dropsMesh, foamMesh, vapourMesh } from './water';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const SIZE = 1.15;
/** The trail: a puff every `every` columns, this many at most, staying this long (seconds) and growing to this; the first `near` go sooner, off the boat. */
const TRAIL = { every: 0.85, most: 760, life: 24, grow: 1.6, wide: 1.4, near: 22 } as const;
/** Its flame: how wide and long (columns); how much more of each at a boost, and how fast it comes and goes (a second). */
const FLAME = { wide: 0.3, long: 1.15, more: [0.12, 0.5], ease: 9 } as const;
/** Light laid on a thing (./body.ts `faint`). */
const LAID = -2;
/** (Look 11) Toward the sun, as the page is lit (src/render `LIGHT`); how strong its glint is by day, at dusk and by night. */
const SUN = [0.287, 0.82, 0.492] as const, GLINT = { day: 1.5, dusk: 3, night: 0 } as const;
/** Skimming: the sheets it throws up (columns: long, high, wide), and how soon they rise and fall (a second). */
const SKIM = { long: 3, high: 0.5, wide: 1.25, ease: 7 } as const;
const WIND = { n: 30, ahead: 22 } as const;

/** Everything the nuke draws: each once before it is wanted, one a frame, so the bang costs no long frame. */
const NUKE_MESHES: readonly (() => MeshData)[] = [
  sprayMesh, nukeCoreMesh, shockBandMesh, shockRingMesh, firelightMesh, ashMesh, emberMesh,
  ...[0, 1, 2].flatMap((l) => [0, 1, 2, 3].map((t) => () => fireLobeMesh(l, t))),
  ...[0, 1, 2].flatMap((l) => [0, 1, 2].map((s) => () => smokeMesh(false, l, s))),
  ...[0, 1, 2].flatMap((l) => [() => smokeMesh(true, l), () => dustMesh(l), () => dustWallMesh('spray', l), () => dustWallMesh('dust', l), () => dustWallMesh('mist', l)]),
];

/** The launch's water and the boom's vapour, made in the held breath too. */
const WET: readonly ((night: boolean) => [string, () => MeshData])[] = [
  ...([0, 1] as const).map((l) => (night: boolean): [string, () => MeshData] => [`missile-curtain${l}${night}`, () => curtainMesh(l, night)]),
  ...([0, 1, 2] as const).map((l) => (night: boolean): [string, () => MeshData] => [`missile-drops${l}${night}`, () => dropsMesh(l, night)]),
  () => ['missile-foam', foamMesh],
  ...([0, 1] as const).flatMap((l) => [false, true].map((warm) => (): [string, () => MeshData] => [`missile-vapour${l}${warm}`, () => vapourMesh(l, warm)])),
];
/** Its flame's pieces, the sun's glint on its skin, and itself by night, in its own fire's light. */
const FIRE: readonly (() => MeshData)[] = [flameHeartMesh, () => flameTonguesMesh(0), () => flameTonguesMesh(1), flameHardMesh, glintMesh, missileNightMesh];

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
  /** The whole seconds of fuel left (./timer.ts). */
  second: number;
  of: Flown | null;
  body: InstanceHandle | null;
  /** Its fire and the light on it, in the order of FIRE; how hard it burns now (0 to 1). */
  flames: InstanceHandle[];
  hard: number;
  tracers: InstanceHandle[];
  wind: { h: InstanceHandle; x: number; y: number; z: number; long: number }[];
  trail: Puff[];
  spare: InstanceHandle[][];
  puffs: number;
  booms: number;
  gone: number;
  warm: InstanceHandle[];
  clock: number;
  boil: number;
  /** How many of WET are made for this one. */
  wet: number;
  burst: boolean;
  wakeAt: number;
  /** The skim's two sheets, two looks each, and how far up they are (0 to 1). */
  sheets: InstanceHandle[];
  skim: number;
  close: number;
  /** 0 by day to 1 by night. */
  dark: number;
  m: number[];
  m2: number[];
}

/** Dark enough for the fire to light the water. */
const NIGHT = 0.6;
/** How far a splash of water is lit by itself: by day not at all, by night pale, the brighter the nearer the fire still is. */
const lit = (dark: number, t: number): number => dark * (0.42 + 0.34 * (1 - t) ** 2);

/** Drops flung from (x, y, z), `far` out this way and `up`, falling back. */
function drops(st: State, i: number, x: number, y: number, z: number, a: number, far: number, up: number, big: number, life: number, wait: number): void {
  const look = (i % 3) as 0 | 1 | 2, night = st.dark > NIGHT, dark = st.dark;
  st.fx.play(`missile-drops${look}${night}`, () => dropsMesh(look, night), life, (t, m) => {
    // (They fly apart as they thin.)
    const s = big * (0.55 + 0.75 * easeOut(t)) * Math.min(1, t * 9, (1 - t) * 3.2), px = x + Math.cos(a) * far * t, py = Math.max(SEA_Y - 0.1, y + up * 4 * t * (1 - t) - (y - SEA_Y) * t * t), pz = z + Math.sin(a) * far * t;
    // (None is blown up large as the eye goes up through them.)
    const eye = (appView()?.getEyeCamera?.() as { eye: Vec3 } | null | undefined)?.eye, near = eye ? Math.min(1, Math.max(0, Math.hypot(px - eye[0], py - eye[1], pz - eye[2]) - 1) / 4) : 1;
    place(px, py, pz, a + t, s * near, s * near, s * near, m);
  }, wait, (t) => lit(dark, t));
}

/** The water it bursts out of: sleeves of it thrown open, one tall and thin, two wider and lower, breaking into drops; foam torn over the sea round its foot. */
function launchSpray(st: State, x: number, z: number, way: readonly [number, number]): void {
  const night = st.dark > NIGHT, dark = st.dark;
  for (const [i, [wide, tall, life, wait]] of ([[1.25, 5, 0.9, 0], [2.2, 3.1, 1.1, 0.05], [3.8, 1.5, 1.25, 0.11]] as const).entries()) {
    const look = (i % 2) as 0 | 1;
    st.fx.play(`missile-curtain${look}${night}`, () => curtainMesh(look, night), life, (t, m) => {
      const w = wide * (0.6 + 0.9 * easeOut(t)) * Math.min(1, (1 - t) * 5);
      place(x, SEA_Y - 0.06, z, i * 0.9, w, Math.max(0.02, tall * (t < 0.2 ? easeOut(t / 0.2) : Math.max(0, 1 - (t - 0.2) / 0.62) ** 1.7)), w, m);
    }, wait, (t) => lit(dark, t));
  }
  wakeRing(st.stage, x, z, 0.6, 7, 2);
  for (const [i, [far, life]] of ([[4.2, 1.9], [7.4, 2.6]] as const).entries())
    st.fx.play('missile-foam', foamMesh, life, (t, m) => {
      const r = 0.6 + far * easeOut(t);
      place(x, SEA_Y + 0.03 + 0.02 * i, z, i * 1.9, r, 1, r, m);
    }, 0.05 + 0.12 * i, (t) => 2.6 * Math.min(1, t * 8) * (1 - t) ** 1.3 * (1 - 0.35 * dark));
  // Torn off the tall sleeve all the way up it, leaning after the missile; then off the wide ones.
  for (let i = 0; i < 26; i++) {
    const u = i / 25, a = i * 2.4, lean = 2.4 * u * u;
    drops(st, i, x + way[0] * lean + Math.cos(a) * 0.7, SEA_Y + 0.6 + 6 * u, z + way[1] * lean + Math.sin(a) * 0.7, a, 1.2 + 2.2 * u, 0.5 + 0.8 * rand(i, 'up'), 1.1 + 0.9 * rand(i, 'plume'), 0.95 + 0.45 * u, 0.05 + 0.17 * u);
  }
  for (let i = 0; i < 24; i++) drops(st, i, x, SEA_Y + 0.2, z, i * 2.399, 2 + 4.4 * rand(i, 'spray'), 1.2 + 2.6 * rand(i, 'high'), 0.9 + 0.9 * rand(i, 'big'), 1.25, 0.02 + i * 0.012);
}

/**
 * (Look 11) Its flame, and the light on it. As long as its fuel lasts, and the last three seconds it coughs; burning harder
 * it is longer and a little wider, and beaded. The sun's glint keeps to the side the sun is on, so its paint
 * turns under it as it rolls; by night its own fire lights its tail and the roots of its fins.
 */
function burn(st: State, f: Flown['f'], yaw: number, pitch: number, big: number, dt: number, time: Signals['time']): void {
  const [heart, tongue0, tongue1, hard, glint, night] = st.flames as [InstanceHandle, InstanceHandle, InstanceHandle, InstanceHandle, InstanceHandle, InstanceHandle];
  st.hard += ((f.boosting && f.fuel > 0 ? 1 : 0) - st.hard) * Math.min(1, dt * FLAME.ease);
  const left = f.fuel / FLIGHT.fuel, cough = f.fuel <= 0 ? 0 : f.fuel < 3 && Math.sin(st.clock * 23) * Math.sin(st.clock * 7.3) > 0.25 ? 0.35 : 1, n = noseOf(f), back = 0.76 * SIZE * big, dark = 1 - time.light;
  const lick = 1 + 0.1 * Math.sin(st.clock * 61) + 0.07 * Math.sin(st.clock * 97 + 1), wide = FLAME.wide * (0.6 + 0.4 * cough) * (1 + FLAME.more[0] * st.hard) * (2 - lick), far = FLAME.long * (0.45 + 0.55 * left) * cough * (1 + FLAME.more[1] * st.hard) * lick;
  const lay = (h: InstanceHandle, w: number, l: number, turn: number): void => {
    if (w < 0.01 || l < 0.01) return h.setMatrix(HIDDEN);
    const m = fly(f.x - n[0] * back, f.y - n[1] * back, f.z - n[2] * back, yaw, pitch, turn, big, st.m);
    for (let c = 0; c < 3; c++) {
      m[c] = m[c]! * w;
      m[4 + c] = m[4 + c]! * w;
      m[8 + c] = m[8 + c]! * l;
    }
    h.setMatrix(m);
    h.setParams(1, 0.95); // (Fire at any hour: by day it is not greyed as a lamp is.)
  };
  const look = Math.floor(st.clock * 15) % 2, whirl = st.clock * 2.6;
  const beaded = st.hard > 0.4;
  lay(heart, beaded ? 0 : wide, far, 0);
  lay(hard, beaded ? wide : 0, far, 0);
  lay(tongue0, look ? 0 : wide, far * (0.94 + 0.12 * Math.sin(st.clock * 43)), whirl);
  lay(tongue1, look ? wide : 0, far * (0.94 + 0.12 * Math.sin(st.clock * 37)), -whirl);
  // On its skin: the glint where the sun is as it stands now, its own fire's light in the dark.
  const low = 1 - Math.abs(time.light * 2 - 1), m = fly(f.x, f.y, f.z, yaw, pitch, 0, SIZE * big, st.m), x = m[0]! * SUN[0] + m[1]! * SUN[1] + m[2]! * SUN[2], y = m[4]! * SUN[0] + m[5]! * SUN[1] + m[6]! * SUN[2];
  glint.setMatrix(mulInto(st.m2, m, rotationZ(Math.atan2(y, x) - Math.PI / 2)));
  glint.setParams(GLINT.night + (GLINT.day - GLINT.night) * time.light + (GLINT.dusk - (GLINT.day + GLINT.night) / 2) * low, 0, LAID);
  // (By night its own fire lights it: another skin, as bright as the fire burns.)
  const lit = dark > 0.6 && f.fuel > 0, skin = fly(f.x, f.y, f.z, yaw, pitch, f.bank, SIZE * big, st.m);
  st.body!.setMatrix(lit ? HIDDEN : skin);
  night.setMatrix(lit ? skin : HIDDEN);
  night.setParams(Math.min(0.96, (0.72 + 0.2 * lick) * (0.5 + 0.5 * cough) + 0.08 * st.hard));
}

/** The sonic boom: thin torn rings of vapour that open round it as they slip back past the eye, and are gone in the third of a second. */
function boom(st: State, o: Flown): void {
  const dark = st.dark;
  for (const [i, [wide, life, wait]] of ([[7.5, 0.36, 0], [4.6, 0.4, 0.05], [9.5, 0.42, 0.1]] as const).entries())
    for (const warm of [false, true]) {
      const look = (i % 2) as 0 | 1;
      st.fx.play(`missile-vapour${look}${warm}`, () => vapourMesh(look, warm), life, (t, m) => {
        if (o.phase !== 'flight') return void place(0, -60, 0, 0, 0, 0, 0, m);
        const f = o.f, n = noseOf(f), d = 2.4 - i * 0.5 - 3.4 * t, s = 0.25 + wide * t ** 1.3;
        fly(f.x + n[0] * d, f.y + n[1] * d, f.z + n[2] * d, (f.heading * Math.PI) / 180 + Math.PI, (f.pitch * Math.PI) / 180, i * 2.1 + t * 0.25, s, m);
      }, wait, (t) => Math.min(1, t * 7) * (1 - t) ** 1.2 * (warm ? 0.8 + 1.7 * dark : 1.6 + 0.9 * dark));
    }
}

export default defineSystem<State>({
  id: 'lights.sea.missile',
  order: 47,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), sound: null, second: 0, of: null, body: null, flames: [], hard: 0, tracers: [], wind: [], trail: [], spare: [[], [], []], puffs: 0, booms: 0, gone: 0, warm: [], clock: 0, boil: 0, wet: 0, burst: false, wakeAt: 0, sheets: [], skim: 0, close: 0, dark: 0, m: [...HIDDEN], m2: [...HIDDEN] }),
  update(st, dt, signals) {
    const o = missileOn(st.stage);
    if (!o && !st.of && !st.trail.length && !st.fx.count) return;
    st.clock += dt;
    st.dark = 1 - signals.time.light;
    st.fx.step(dt);
    const spawn = (mesh: () => MeshData): InstanceHandle => st.stage.spawnMesh(mesh(), HIDDEN);
    if (o && o !== st.of) {
      st.of = o;
      st.burst = false;
      st.puffs = 0;
      st.booms = 0;
      st.wakeAt = 0;
      st.skim = 0;
      st.close = 0;
      warmHits(st.fx);
      st.boil = 0;
      st.wet = 0;
      // (Its sounds, and the blast's, are fetched while the breath is held, if they were not before.)
      for (const g of ['missile', 'blast', 'fall'] as const) soonAt(st.stage, g);
    }
    // (The water boils over her as long as the breath is held.)
    if (o?.phase === 'breath' && (st.boil -= dt) <= 0) {
      st.boil = 0.4;
      for (let i = 0; i < 9; i++) {
        const a = i * 2.2 + st.clock, r = 0.25 + 0.5 * rand(i, 'boil');
        st.fx.play('life-crown', () => crownMesh(6), 0.4, (t, m) => {
          const w = 0.3 + 0.7 * t;
          place(o.from.x + Math.cos(a) * r, SEA_Y - 0.04, o.from.z + Math.sin(a) * r, a, w, Math.max(0.01, 0.7 * w * Math.sin(Math.PI * t)), w, m);
        }, 0.08 + i * 0.045);
      }
    }
    if (o && st.wet < WET.length) st.fx.warm(...WET[st.wet++]!(st.dark > NIGHT));
    if (o && st.warm.length < NUKE_MESHES.length) st.warm.push(spawn(NUKE_MESHES[st.warm.length]!));
    // (Its body and its fire are worked out in the held breath too, one a frame.)
    if (o && !st.body) st.body = spawn(missileMesh);
    else if (o && st.flames.length < FIRE.length) st.flames.push(spawn(FIRE[st.flames.length]!));
    const f = o?.phase === 'flight' ? o.f : null;
    if (f && o) {
      if (!st.burst) {
        st.burst = true;
        {
          const [nx, , nz] = noseOf({ heading: f.heading, pitch: 0 });
          launchSpray(st, o.from.x, o.from.z, [nx, nz]);
        }
        st.sound = missileSound(st.stage);
      }
      const n = noseOf(f), yaw = (f.heading * Math.PI) / 180 + Math.PI, pitch = (f.pitch * Math.PI) / 180;
      if (f.booms > st.booms) {
        st.booms = f.booms;
        boom(st, o);
        st.sound?.boom();
      }
      const left = f.fuel / FLIGHT.fuel;
      while (st.flames.length < FIRE.length) st.flames.push(spawn(FIRE[st.flames.length]!));
      burn(st, f, yaw, pitch, o.big ?? 1, dt, signals.time);
      // The trail, a puff every so far along the way flown (behind the eye: it is seen on a turn, and from where the blast is watched).
      const flown = f.way;
      while (st.puffs * TRAIL.every < flown && f.fuel > 0) {
        const back = flown - st.puffs * TRAIL.every + 4.2, i = st.puffs++, look = i % 3;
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
          const k = Math.floor(st.clock * 60), a = rand(i, k, 'way') * Math.PI * 2, r = 1.5 + 3.8 * rand(i, k, 'off') ** 1.5, d = (w.y < -50 ? rand(i, 'at') : 0.4 + 0.8 * rand(i, k, 'far')) * WIND.ahead;
          w.x = f.x + n[0] * d + across[0] * Math.cos(a) * r;
          w.y = Math.max(SEA_Y + 0.4, f.y + n[1] * d + Math.sin(a) * r);
          w.z = f.z + n[2] * d + across[2] * Math.cos(a) * r;
          w.long = 2.5 + 3.5 * rand(i, k, 'long');
        }
        const m = fly(w.x, w.y, w.z, yaw, pitch, 0, 1, st.m), thin = 0.06, l = w.long * fast * fast;
        for (let c = 0; c < 3; c++) {
          m[c] = m[c]! * thin;
          m[4 + c] = m[4 + c]! * thin;
          m[8 + c] = m[8 + c]! * l;
        }
        w.h.setMatrix(m);
        w.h.setParams(1);
      });
      // Skimming: a sheet of water thrown up on either side, running; drops off it, and a white line left on the water.
      st.skim += ((f.skims ? 1 : 0) - st.skim) * Math.min(1, dt * SKIM.ease);
      if (!st.sheets.length) st.sheets = [spawn(() => skimMesh(1, 0)), spawn(() => skimMesh(-1, 0)), spawn(() => skimMesh(1, 1)), spawn(() => skimMesh(-1, 1))];
      const look = Math.floor(st.clock * 16) % 2;
      st.sheets.forEach((h, i) => {
        if (st.skim < 0.04 || i >> 1 !== look) return h.setMatrix(HIDDEN);
        const rise = st.skim * (1 + 0.14 * Math.sin(st.clock * 31 + i * 2));
        h.setMatrix(place(f.x + n[0] * 0.3, SEA_Y + 0.01, f.z + n[2] * 0.3, yaw, SKIM.wide * st.skim, SKIM.high * rise, SKIM.long * st.skim, st.m));
        h.setParams(1);
      });
      if (f.skims && flown > st.wakeAt) {
        st.wakeAt = flown + 2.6;
        const k0 = Math.floor(flown);
        for (const s of [1, -1]) {
          const x = f.x - n[0] * 0.7, z = f.z - n[2] * 0.7, big = 0.07 + 0.07 * rand(k0, s, 'fan'), high = 2.6 + 2.4 * rand(k0, s, 'up');
          for (const late of [0, 0.03]) st.fx.play(`missile-drops${s > 0 ? 0 : 1}${st.dark > NIGHT}`, () => dropsMesh(s > 0 ? 0 : 1, st.dark > NIGHT), 0.6, (t, m) => {
            const out = s * (0.35 + (1.9 - late * 20) * easeOut(t)), k = 6 * big * Math.min(1, 0.4 + t * 6) * (1 - t);
            place(x + across[0] * out + n[0] * late * 40, SEA_Y + 0.05 + high * t * (1 - t), z + across[2] * out + n[2] * late * 40, s, k, k, k, m);
          }, late, (t) => lit(st.dark, t));
          st.fx.play('missile-wake', strokeMesh, 1, (t, m) => {
            const out = s * (0.16 + 0.9 * easeOut(t));
            place(x + across[0] * out, SEA_Y + 0.03, z + across[2] * out, yaw - s * 0.12, 0.05 * (1 - t), 1, 3.1, m);
          });
        }
      }
      // The enemy's shots at it: hot streaks past its nose.
      if (o.shots.length && !st.tracers.length) readySmall(st.stage);
      while (st.tracers.length < o.shots.length) st.tracers.push(spawn(tracerMesh));
      st.tracers.forEach((h, i) => {
        const s = o.shots[i];
        if (!s) return h.setMatrix(HIDDEN);
        h.setMatrix(fly(s.x, s.y, s.z, Math.atan2(s.vx, s.vz), Math.atan2(s.vy, Math.hypot(s.vx, s.vz)), 0, 1.5, st.m));
        h.setParams(1);
      });
      // (Fighting 52) A flak tower's burst ahead of it.
      for (const b of o.flak ?? []) {
        if (b.seen) continue;
        b.seen = true;
        airBurst(st.stage, b.x, b.y, b.z, 1.1);
        soundAt(st.stage, 'blast', b, { gain: 0.6, rate: 1.5 + 0.25 * rand(b.x, 'flak') });
      }
      if (o.close > 0.3 && st.close <= 0 && f.age > 1) {
        st.sound?.whoosh();
        st.close = 0.35;
      } else st.close -= dt;
      const second = Math.ceil(f.fuel);
      if (second < st.second && second <= LAST) st.sound?.beep(second <= 1);
      st.second = second;
      st.sound?.step({ speed: fast, near: o.near, fuel: left, boost: f.boosting });
    } else if (st.body) {
      for (const h of [st.body, ...st.flames, ...st.sheets, ...st.tracers, ...st.wind.map((w) => w.h)]) h.setMatrix(HIDDEN);
      for (const w of st.wind) w.y = -99;
      st.sound?.end();
      st.sound = null;
    }
    if (!o && st.of) {
      st.of = null;
      for (const h of st.warm) h.release();
      st.warm = [];
      for (const h of [st.body, ...st.flames, ...st.sheets, ...st.tracers, ...st.wind.map((w) => w.h)]) h?.release();
      st.sheets = [];
      st.tracers = [];
      st.body = null;
      st.flames = [];
      st.hard = 0;
      st.wind = [];
    }
    // The trail stays in the sky: each puff opens behind it, hangs, and thins away at the end.
    // (Platform 37) A film has no place for it: hers by the serpent's head was half hidden behind it.
    let kept = 0;
    const film = filmLaid(), eye = o?.phase === 'flight' ? o.eye : undefined;
    for (const p of st.trail) {
      const age = film ? Infinity : st.clock - p.born, life = p.turn < TRAIL.near ? 5 : TRAIL.life, thins = p.turn < TRAIL.near ? 3 : 7;
      if (age > life) {
        p.h.setMatrix(HIDDEN);
        st.spare[p.turn % 3]!.push(p.h);
        continue;
      }
      st.trail[kept++] = p;
      if (age > TRAIL.grow && age < life - thins) {
        if (p.set) continue;
        p.set = !eye;
      }
      // (Gathering speed it leaves the eye behind, and a puff would open between them: none hides it.)
      const by = eye ? Math.max(0, Math.min(1, (Math.hypot(p.x - eye[0], p.y - eye[1], p.z - eye[2]) - 6) / 7)) : 1;
      const s = p.big * by * (0.16 + 0.84 * easeOut(Math.max(0, age - 0.05) / TRAIL.grow)) * Math.min(1, (life - age) / thins);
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
    for (const h of [st.body, ...st.flames, ...st.sheets, ...st.tracers, ...st.warm, ...st.wind.map((w) => w.h), ...st.trail.map((p) => p.h), ...st.spare.flat()]) h?.release();
  },
});
