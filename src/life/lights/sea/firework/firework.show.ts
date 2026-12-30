// The firework rocket as it is seen and heard (Fighting 41), drawn from its pilot (../missile/pilot.ts, `kind` 'firework')
// and what the helm tells of its burst (./told.ts). Owner: Fighting.
//
//   the fuse     it stands at her rail and spits; everything its shell will want is made ready then
//   the flight   the paper rocket with a tail of falling sparks and a thread of smoke, its light on what it passes
//   the shell    a white star at its heart, rays, a great round of turning stars with a smaller one in it, glitter strewn
//                along their ways and sinking to the water, a crackle after them; its colour on hulls and walls (src/render/blasts.ts `fire`). The colours are the next each time
//   people       near it on land they look up, wave and cheer
//
// One shell's things are a fixed number of each, made once by colour and kept while any is wanted. (Fighting 44) The Firecracker's
// come one on another: SHELL.up of them are open at once at most, each in colours of its own.

import { SEA_Y } from '@/core/grid';
import { rand } from '@/core/rand';
import type { MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { crowdOf } from '@/life/doors/table';
import { hitAt, splashAt, warmHits } from '@/life/lights/fighting/blast/hit';
import { inSolid } from '@/life/lights/fighting/blast/solid';
import { loopAt, soonAt, soundAt } from '@/life/lights/sound/hooks';
import { mischiefOf } from '@/life/mischief/director';
import { smokeMesh } from '@/life/mischief/meshes';
import { fly, place } from '@/life/motion/pose';
import { fewer } from '@/life/quality';
import { blastPicture, setBlast, type BlastPicture } from '@/render/blasts';
import { rgb } from '@/style/damage';
import { Fx } from '../acts/gun.show';
import { noseOf } from '../missile/flight';
import { flownOn, type Flown } from '../missile/pilot';
import { petalMesh, rocketMesh, starletMesh, starMesh } from './art';
import { FIREWORK } from './firework.rules';
import { takeBursts, takeWanted, type Burst } from './told';
import { RIDE, SHELLS, TUBE, TUBED } from './tune';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** The shell: how many stars, rays, of the crackle; how far each goes (columns); how long it all takes (seconds). */
const SHELL = { petals: 72, heart: 46, crackle: 84, r: 9.2, life: 5.4, embers: 2.6, up: 4, kept: 4 } as const;
/** Its tail: sparks alive at most, how many a second, how long each lives; puffs of smoke. */
const TAIL = { most: 150, rate: 210, life: 0.7, puffs: 40, every: 1.1, stay: 2.2 } as const;
/** How far its light reaches, at the burst and in flight (columns). */
const LIT = { burst: 36, flight: 11 } as const;
/** People this near a burst look up (columns). */
const SEEN = 30;
const SIZE = 0.95;

interface Spark { x: number; y: number; z: number; vx: number; vy: number; vz: number; born: number; size: number }
interface Puff { h: InstanceHandle; x: number; y: number; z: number; born: number; turn: number }
interface Shell { b: Burst; look: number; t: number; y: number; rings: number; size: number }
interface State {
  stage: LifeStage;
  fx: Fx;
  of: Flown | null;
  body: InstanceHandle | null;
  sparks: { h: InstanceHandle; s: Spark | null }[];
  nextSpark: number;
  owed: number;
  puffs: Puff[];
  puffed: number;
  /** By shell look: its stars, its rays, its crackle and its glitter. */
  made: Map<number, InstanceHandle[][]>;
  making: { look: number; todo: [number, () => MeshData][] }[];
  /** Open now, the newest last. */
  shells: Shell[];
  /** (Fighting 44) Seconds what is made is kept for one that is on its way up. */
  waits: number;
  picture: BlastPicture;
  up: boolean;
  clock: number;
  m: number[];
}

const lessMotion = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const few = (n: number): number => (fewer() ? Math.ceil(n * 0.6) : n);
const spread = (i: number, n: number): [number, number, number] => {
  const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.399963;
  return [Math.cos(a) * r, y, Math.sin(a) * r];
};
const lookOf = (n: number): number => (((n - 1) % SHELLS.length) + SHELLS.length) % SHELLS.length;

/** What a shell of this look wants, to be made a few a frame. */
function wants(st: State, look: number): void {
  if (st.made.has(look)) return;
  const row = (n: number, k: number, mesh: () => MeshData): [number, () => MeshData][] => Array.from({ length: few(n) }, () => [k, mesh]);
  st.made.set(look, [[], [], [], []]);
  let turn = 0; // (Half its stars are of its own colour, the rest of the other two.)
  st.making.push({ look, todo: [...row(SHELL.petals, 0, () => starMesh(look, [0, 1, 0, 2][turn++ % 4]!)), ...row(SHELL.heart, 1, () => petalMesh(look, 1)), ...row(SHELL.crackle, 2, () => starletMesh(look, 2)), ...row(SHELL.petals, 3, () => starletMesh(look, 1))] });
}
function make(st: State, most: number, look?: number): void {
  for (let i = 0; i < most; ) {
    const w = look === undefined ? st.making[0] : st.making.find((q) => q.look === look);
    if (!w) return;
    const rows = st.made.get(w.look)!;
    for (; i < most && w.todo.length; i++) {
      const [k, mesh] = w.todo.pop()!;
      rows[k]!.push(st.stage.spawnMesh(mesh(), HIDDEN));
    }
    if (!w.todo.length) st.making.splice(st.making.indexOf(w), 1);
  }
}
const shut = (st: State, s: Shell): void => {
  for (const row of st.made.get(s.look) ?? []) for (const h of row) h.setMatrix(HIDDEN);
  st.shells.splice(st.shells.indexOf(s), 1);
};
/** The colours the n-th opens in: its own, if no shell is open in them; else others there are, or the oldest gives its up. */
function freeLook(st: State, n: number): number {
  const own = lookOf(n), open = (l: number): boolean => st.shells.some((s) => s.look === l);
  if (!open(own) && (st.made.has(own) || st.made.size < SHELL.kept)) return own;
  for (const l of st.made.keys()) if (!open(l)) return l;
  if (st.shells.length >= SHELL.up) {
    const look = st.shells[0]!.look;
    shut(st, st.shells[0]!);
    return look;
  }
  for (let k = 1; k < SHELLS.length; k++) if (!open(lookOf(n + k))) return lookOf(n + k);
  return own;
}

/** Everyone near looks up at it: some wave, some clap, some cheer. */
function admired(st: State, b: Burst): void {
  let n = 0;
  for (const p of crowdOf(st.stage)?.people ?? []) {
    if (!p.visible || (p.mode !== 'walk' && p.mode !== 'linger') || p.seat >= 0) continue;
    const dx = b.x - p.x, dz = b.z - p.z;
    if (Math.hypot(dx, dz) > SEEN) continue;
    p.startled = Math.max(p.startled, 2.6 + 1.2 * rand(p.seed, 'firework'));
    p.startledFace = Math.atan2(dx, dz);
    p.admire = (['cheer', 'look', 'clap', 'wave'] as const)[p.seed & 3]!;
    n++;
  }
  if (n >= 3 && !b.breaks) soundAt(st.stage, 'cheer', { x: b.x, z: b.z }, { wait: 0.7, gain: 0.8 });
}

function bursts(st: State, b: Burst): void {
  const look = freeLook(st, b.n), size = b.size ?? 1;
  wants(st, look);
  make(st, 999, look);
  // (Low over the water or on a wall it opens a little clear of it: a flower, not half of one.)
  const shell: Shell = { b, look, t: 0, y: Math.max(b.y, SEA_Y + 1.2), rings: 0, size };
  st.shells.push(shell);
  soundAt(st.stage, 'firework-burst', { x: b.x, y: b.y, z: b.z }, { gain: 0.5 + 0.5 * size });
  soundAt(st.stage, 'firework-crackle', { x: b.x, y: b.y, z: b.z }, { wait: 0.95, gain: 0.5 + 0.5 * size });
  if (b.struck === 'sea') splashAt(st.fx, st.stage, b.x, b.z, 0.8);
  else if (b.struck === 'hull' || b.foe) hitAt(st.fx, st.stage, b.x, Math.max(b.y, SEA_Y + 0.6), b.z);
  if (b.at) mischiefOf(st.stage).blastNow([b.at.x, b.at.y, b.at.z], b.at.power);
  else if (b.breaks && !inSolid(b.x + b.dir[0] * 0.4, b.y, b.z + b.dir[1] * 0.4) && !inSolid(b.x, b.y, b.z)) mischiefOf(st.stage).blastNow([b.x + b.dir[0] * 0.3, b.y, b.z + b.dir[1] * 0.3], b.power ?? FIREWORK.power);
  // The star at its heart: there at once, wide, and gone.
  st.fx.play('firework-heart', () => starMesh(1, 2), 0.42, (t, m) => void fly(b.x, shell.y, b.z, b.n, 0, b.n + t * 1.4, Math.max(0.01, 7.5 * size * Math.sin(Math.PI * Math.sqrt(t)) * (1 - 0.3 * t)), m), 0, () => 1);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4, late = 0.5 + i * 0.05;
    st.fx.play(`firework-mist${i % 3}`, () => smokeMesh(true, i % 3), 3, (t, m) => {
      const s = (0.9 + 1.7 * Math.sqrt(t)) * Math.min(1, t * 8) * Math.min(1, (1 - t) * 1.8);
      place(b.x + Math.cos(a) * 1.3 * Math.sqrt(t), b.y + 0.5 + t * 0.9 + (i % 3) * 0.4, b.z + Math.sin(a) * 1.3 * Math.sqrt(t), a, s, s * 0.8, s, m);
    }, late);
  }
  admired(st, b);
}

/** Stretches a streak: `wide` across and `long` along its flight. */
const drawn = (m: number[], wide: number, long: number): number[] => {
  for (let c = 0; c < 3; c++) {
    m[c]! *= wide;
    m[4 + c]! *= wide;
    m[8 + c]! *= long;
  }
  return m;
};

function stepShell(st: State, s: Shell, dt: number): void {
  s.t += Math.min(dt, 0.05);
  const [petals, heart, crackle, embers] = st.made.get(s.look)! as [InstanceHandle[], InstanceHandle[], InstanceHandle[], InstanceHandle[]];
  const { x, z } = s.b, y = s.y, t = s.t;
  if (t > SHELL.life) return shut(st, s);
  // (A smaller one has fewer petals, and thinner.)
  const size = s.size, thin = 0.55 + 0.45 * size, bare = (i: number): boolean => size < 0.8 && i % 5 > 2;
  /** Where a petal is `at` seconds after the burst: thrown out hard, held by the air, then sinking. */
  const at = (w: readonly [number, number, number], far: number, q: number): [number, number, number] => {
    const out = far * (1 - Math.exp(-q * 2.7)), fall = 0.55 * q * q;
    return [x + w[0] * out, y + w[1] * out - fall, z + w[2] * out];
  };
  const streaks = (hs: InstanceHandle[], far: number, until: number, wide: number, lag: number, seed: string): void => hs.forEach((h, i) => {
    if (t > until || t < 0.02 || bare(i)) return h.setMatrix(HIDDEN);
    const w = spread(i, hs.length), own = size * far * (0.9 + 0.16 * rand(i, seed)), a = at(w, own, t), b = at(w, own, Math.max(0, t - lag * (1 - 0.3 * Math.min(1, t))));
    if (a[1] < SEA_Y + 0.05) return h.setMatrix(HIDDEN);
    const dies = Math.min(1, (until - t) / 0.8);
    // (Slowing, its tail hangs down from it.)
    const dx = a[0] - b[0], droop = 1.9 * size, hangs = Math.min(1, Math.max(0, (t - 0.35) * 1.4)), dy = a[1] - b[1] - droop * hangs, dz = a[2] - b[2], long = Math.hypot(dx, dy, dz) * (0.35 + 0.65 * dies);
    // (Near its end each winks, not all at once.)
    const wink = dies < 1 && (i * 7 + Math.floor(t * 18)) % 4 === 0 ? 0.35 : 1;
    fly(a[0], a[1], a[2], Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz)), 0, 1, st.m);
    h.setMatrix(drawn(st.m, wide * thin * (0.72 + 0.28 * Math.min(1, t * 2)) * (1 - 0.4 * hangs) * (0.45 + 0.55 * dies) * wink, Math.max(wide, long)));
    h.setParams(1);
  });
  // The burst's rays: gone almost at once, before they can hang.
  streaks(heart, SHELL.r * 0.8, 0.55, 0.36, 0.22, 'heart');
  // The stars: thrown out in a round, big and turning, held by the air; then each winks and is gone.
  petals.forEach((h, i) => {
    const until = 2.1 + 0.8 * rand(i, 'ends');
    if (t > until || t < 0.02 || bare(i)) return h.setMatrix(HIDDEN);
    // (One in three stops half way: a second, smaller round within the first.)
    const near = i % 3 === 0, w = spread(i, petals.length), p = at(w, size * SHELL.r * (near ? 0.52 : 1) * (0.94 + 0.12 * rand(i, 'petal')), t);
    if (p[1] < SEA_Y + 0.2) return h.setMatrix(HIDDEN);
    const grows = Math.min(1, t / 0.22), dies = Math.min(1, (until - t) / 0.45), beat = 1 + 0.14 * Math.sin(t * 13 + i * 2.1);
    const k = thin * (near ? 0.75 : 1) * (0.85 + 0.6 * rand(i, 'big')) * (0.35 + 0.65 * grows) * dies * beat;
    h.setMatrix(fly(p[0], p[1], p[2], i * 1.3 + t * (0.7 + rand(i, 'turn')), 0.5 * Math.sin(i + t * 1.7), i + t * (i % 2 ? 2.6 : -2.6), Math.max(0.01, k), st.m));
    h.setParams(1);
  });
  // The crackle: little stars that snap open all through the round, one after another.
  crackle.forEach((h, i) => {
    const q = (t - 1.1 - 1.3 * rand(i, 'when')) / 0.26;
    if (q < 0 || q > 1) return h.setMatrix(HIDDEN);
    const w = spread(i, crackle.length), p = at(w, size * SHELL.r * (0.55 + 0.6 * rand(i, 'far')), 1.6), k = 1.5 * thin * Math.sin(Math.PI * Math.sqrt(q));
    if (p[1] < SEA_Y + 0.2) return h.setMatrix(HIDDEN);
    h.setMatrix(fly(p[0], p[1], p[2], i, i * 0.7, 0, k, st.m));
    h.setParams(1);
  });
  // The glitter: little stars strewn along each star's way, sinking slowly after it, winking, out by the water.
  embers.forEach((h, i) => {
    const born = 0.12 + 0.75 * rand(i, 'born'), q = t - born, ends = SHELL.embers * (0.55 + 0.6 * rand(i, 'ember'));
    if (q < 0 || q > ends || bare(i)) return h.setMatrix(HIDDEN);
    const p = at(spread(i, embers.length), size * SHELL.r * (i % 3 === 0 ? 0.52 : 1) * (0.94 + 0.12 * rand(i, 'petal')), born), down = p[1] - 0.5 * q - 0.42 * q * q;
    if (down < SEA_Y + 0.03) {
      h.setMatrix(HIDDEN);
      if (s.rings < 7 && down > SEA_Y - 0.12 && i % 4 === 0) {
        s.rings++;
        wakeRing(st.stage, p[0], p[2], 0.08, 0.7, 0.9);
      }
      return;
    }
    const k = 0.42 * thin * Math.min(1, q * 8) * Math.min(1, (ends - q) * 1.6) * (0.65 + 0.35 * Math.sin(st.clock * 17 + i * 3));
    h.setMatrix(fly(p[0] + 0.16 * Math.sin(q * 3 + i), down, p[2] + 0.16 * Math.cos(q * 2.6 + i), i + q * 2, i * 0.7, 0, Math.max(0.01, k), st.m));
    h.setParams(1);
  });
}

/** Its light: on her deck while the fuse spits, on what it flies past, and the burst's colour on hulls and walls. */
function shine(st: State, o: Flown | null, dark: number): void {
  const s = st.shells.at(-1), p = st.picture;
  const f = o && o.phase !== 'blast' ? o.f : null;
  if (!s && !f) {
    if (st.up) setBlast(null);
    st.up = false;
    return;
  }
  const day = 0.28 + 0.72 * dark;
  if (s) {
    const t = s.t, [r, g, b] = rgb(SHELLS[s.look]![t > 1.15 && t < 2.4 ? 2 : 0]!);
    // (It swells, burns, sinks; the crackle flutters.)
    const k = t < 0.1 ? t / 0.1 : t < 1.05 ? 1 - 0.45 * ((t - 0.1) / 0.95) : t < 2.3 ? 0.5 + (lessMotion() ? 0 : 0.16 * Math.sin(t * 41) * Math.sin(t * 17)) : Math.max(0, 0.45 * (1 - (t - 2.3) / 1.6));
    Object.assign(p.fire, { x: s.b.x, y: s.y, z: s.b.z, k: k * day * 1.5 * s.size, reach: LIT.burst * (0.4 + 0.6 * s.size) });
    p.fire.tint = [0.25 + (0.75 * r) / 255, 0.25 + (0.75 * g) / 255, 0.25 + (0.75 * b) / 255];
    // (A star of light as it opens; where less is to move, none.)
    const q = t / 0.26, star = lessMotion() || q >= 1 ? 0 : 5.2 * s.size * Math.sin(Math.PI * Math.sqrt(q));
    Object.assign(p.flash, { x: s.b.x, y: s.y, z: s.b.z, star, turn: s.b.n * 0.7 });
  } else if (f) {
    Object.assign(p.fire, { x: f.x, y: f.y, z: f.z, k: day * (0.62 + 0.1 * Math.sin(st.clock * 37) + 0.07 * Math.sin(st.clock * 71)), reach: LIT.flight });
    p.fire.tint = [1, 0.72, 0.36];
    p.flash.star = 0;
  }
  p.clock = st.clock;
  if (!st.up) setBlast(p);
  st.up = true;
}

export default defineSystem<State>({
  id: 'lights.sea.firework',
  order: 49,
  create: (ctx) => {
    // (Its light's shaders are built behind the loader: its first burst costs no long frame.)
    const picture = blastPicture(0, 0, 0);
    setBlast(picture);
    return { stage: ctx.stage, fx: new Fx(ctx.stage), of: null, body: null, sparks: [], nextSpark: 0, owed: 0, puffs: [], puffed: 0, made: new Map(), making: [], shells: [], waits: 0, picture, up: false, clock: 0, m: [...HIDDEN] };
  },
  update(st, dt, signals) {
    const flown = flownOn(st.stage), o = flown?.kind === 'firework' ? flown : null;
    for (const b of takeBursts(st.stage)) bursts(st, b);
    for (const n of takeWanted(st.stage)) {
      st.waits = 4;
      if (st.made.size < SHELL.kept) wants(st, lookOf(n));
    }
    if (!o && !st.of && !st.shells.length && st.waits <= 0 && !st.puffs.length && !st.fx.count && !st.up) return;
    st.clock += dt;
    st.waits -= dt;
    st.fx.step(dt);
    const f = o && o.phase !== 'blast' ? o.f : null;
    if (o && o !== st.of) {
      st.of = o;
      st.puffed = 0;
      st.owed = 0;
      warmHits(st.fx);
      wants(st, lookOf(o.n));
      for (const g of ['firework', 'crew'] as const) soonAt(st.stage, g);
      if (!o.tube) soundAt(st.stage, 'firework-fuse', { x: o.f.x, y: o.f.y, z: o.f.z });
    }
    if (o || st.making.length) make(st, 14);
    if (o?.phase === 'flight' && o.t - dt <= 0) soundAt(st.stage, 'firework-up');
    // The rocket: stood on its stick at the rail, nose up, shaking as it spits; then flown.
    if (f && o) {
      const n = noseOf(f), waits = o.phase === 'breath', yaw = (f.heading * Math.PI) / 180 + Math.PI, shake = waits && !o.tube && !lessMotion() ? 0.03 * Math.min(1, o.t / RIDE.breath) : 0;
      st.body ??= st.stage.spawnMesh(rocketMesh(), HIDDEN);
      st.body.setMatrix(fly(f.x + shake * Math.sin(st.clock * 67), f.y, f.z + shake * Math.sin(st.clock * 59), yaw, (f.pitch * Math.PI) / 180, waits ? 0 : f.bank + 0.5 * Math.sin(f.age * 9), waits && o.tube ? TUBED + (SIZE - TUBED) * Math.min(1, o.t / TUBE.breath) : SIZE * (o.big ?? 1), st.m));
      // Its sparks: spat out behind, falling, a few flying wide.
      st.owed += dt * few(TAIL.rate) * (waits ? 0.35 : f.boosting ? 1.4 : 1);
      while (st.owed >= 1) {
        st.owed--;
        const i = st.nextSpark++, slot = i % few(TAIL.most), wide = waits ? 1.5 : 1.1, along = rand(i, 'along') * f.speed * dt;
        const s = (st.sparks[slot] ??= { h: st.stage.spawnMesh(starletMesh(0, -1), HIDDEN), s: null });
        const back = 0.42 + along;
        s.s = { x: f.x - n[0] * back, y: f.y - n[1] * back, z: f.z - n[2] * back, vx: -n[0] * 3 + (rand(i, 'x') - 0.5) * 2 * wide, vy: -n[1] * (waits ? 1.2 : 3) + (rand(i, 'y') - 0.35) * 2 * wide, vz: -n[2] * 3 + (rand(i, 'z') - 0.5) * 2 * wide, born: st.clock, size: 0.06 + 0.13 * rand(i, 'big') ** 2 };
      }
      if (!waits) {
        while (st.puffed * TAIL.every < f.way) {
          const back = f.way - st.puffed * TAIL.every + 0.9, i = st.puffed++;
          const p = st.puffs.length >= TAIL.puffs ? st.puffs.shift()! : { h: st.stage.spawnMesh(smokeMesh(true, i % 3), HIDDEN), x: 0, y: 0, z: 0, born: 0, turn: 0 };
          Object.assign(p, { x: f.x - n[0] * back, y: f.y - n[1] * back, z: f.z - n[2] * back, born: st.clock, turn: i });
          st.puffs.push(p);
        }
        loopAt(st.stage, 'rocket', f.boosting ? 0.34 : 0.24, 0.1, { rate: 1.55 + 0.15 * Math.sin(f.age * 7), top: 6500 });
      }
    } else if (st.body) {
      st.body.setMatrix(HIDDEN);
      loopAt(st.stage, 'rocket', 0, 0.05);
    }
    const eyeWay = f && o?.phase === 'flight' ? noseOf(f) : [0, 0, 0];
    let alive = false;
    for (const q of st.sparks) {
      const s = q?.s;
      if (!s) continue;
      const age = st.clock - s.born;
      s.vy -= 5.5 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      if (age > TAIL.life || s.y < SEA_Y) {
        q.s = null;
        q.h.setMatrix(HIDDEN);
        continue;
      }
      alive = true;
      // (Not in the eye that follows close behind.)
      const past = f ? (s.x - f.x) * eyeWay[0] + (s.y - f.y) * eyeWay[1] + (s.z - f.z) * eyeWay[2] : 0;
      if (past < -1.3 && past > -4) {
        q.h.setMatrix(HIDDEN);
        continue;
      }
      q.h.setMatrix(fly(s.x, s.y, s.z, age * 9 + s.size * 50, age * 7, 0, s.size * (1 - (age / TAIL.life) ** 2), st.m));
      q.h.setParams(1);
    }
    let kept = 0;
    for (const p of st.puffs) {
      const age = (st.clock - p.born) / TAIL.stay;
      if (age >= 1) {
        p.h.release();
        continue;
      }
      st.puffs[kept++] = p;
      const s = 0.42 * (0.3 + 0.9 * Math.sqrt(age)) * Math.min(1, (1 - age) * 1.7);
      p.h.setMatrix(place(p.x, p.y + age * 0.35, p.z, p.turn * 1.7, s, s, s, st.m));
    }
    st.puffs.length = kept;
    for (const s of [...st.shells]) stepShell(st, s, dt);
    shine(st, o, 1 - signals.time.light);
    // The view home and the last ember out: all of it is let go but her own next.
    if (!o && !st.shells.length && st.waits <= 0 && !alive && !kept) {
      st.of = null;
      release(st);
    }
  },
  dispose(st) {
    loopAt(st.stage, 'rocket', 0, 0.05);
    if (st.up) setBlast(null);
    st.fx.release();
    release(st);
    for (const p of st.puffs) p.h.release();
  },
});

function release(st: State): void {
  for (const rows of st.made.values()) for (const row of rows) for (const h of row) h.release();
  st.made.clear();
  st.making = [];
  for (const q of st.sparks) q?.h.release();
  st.sparks = [];
  st.body?.release();
  st.body = null;
}
