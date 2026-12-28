// The Drowned Cathedral's fight as it is seen (Wonders 01; Fighting 25), drawn from its rules (./cathedral.rules.ts) and nothing else.
//
//   the bell     great, green bronze, hung out from the spire on an arm of old oak, over the open sea: always there. Hanging still
//                it glows, glints and tolls softly: shoot it. Struck, it swings wide, tolls three times, and rings of sound run
//                out over the water. A ball bursts on it, and never goes through (../../blast/solid.ts).
//   the choir    rises out of the sea under the bell; draws breath (their reach fills on the water, chevrons run to
//                them), sings (arms wide), falls quiet. Hushed, one goes down in a splash and a little light goes up.
//   the boats    a ghost's rowing boat with a lantern, a red ring under it; shot or spent, it goes to mist.
//   the fog      stands about the walls while it is awake and lifts when it is won.
//   the nave     seen into from the helm as into a doll's house, should she sail in: what of it stands between the eye and
//                its water is not drawn (`stage.seeInto`), a low stub of the wall apart.
//   words        few: ./cathedral.lines.ts. The bar is the three rings.

import { SEA_Y } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { Fx, splashAt } from '@/life/lights/sea/acts/gun.show';
import { bankMesh, gleamMesh, lanternMesh } from '@/life/lights/sea/met/kit/beasts.meshes';
import { Cast } from '@/life/lights/sea/met/kit/cast';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { bossAt, soundAt } from '@/life/lights/sound/hooks';
import { addTodos, type TodoLine } from '@/life/lights/todo';
import { easeOut } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { powderSmokeMesh } from '@/parts/lights/battle';
import { addFoeBar, type BarFoe } from '../../bar/bar';
import { hitAt } from '../../blast/hit';
import { standSolid } from '../../blast/solid';
import { claimFlesh, type FleshHit } from '../../kraken/flesh';
import { clamp01, toward } from '../fights';
import { Signs } from '../signs';
import { spray } from '../water';
import cathedral, { CHOIR_FIGHT, OWNER, type Choir, type ChoirNow, type ChoirTold } from './cathedral.rules';
import lines from './cathedral.lines';
import { armMesh, choirBellMesh, ghostBoatMesh, glintMesh, goldMesh, oarMesh, singerMesh } from './choir.meshes';
import { BELL, CHOIR, DOOR, MIDDLE, NAVE, SINGERS } from './place';

const NEAR = 170, SOLID = 'cathedral-bell';
/** The peal's notes (a five-note scale). */
const NOTES = [0.75, 0.84, 0.95, 1.12, 1.27] as const;
/** Seconds between its soft tolls while it waits, and how far off its row is up (columns). */
const CALLS = 5, ROW = 62;
/** Its great shape for a ball: [radius, height] over its lip (choirBellMesh's). */
const LIP = BELL.top - 1.78 * BELL.size;
const SHAPE = [[0.97, 0], [0.7, 0.68], [0.57, 1.28], [0.26, 1.58], [0.1, 1.62]].map(([r, h]) => [r! * BELL.size, h! * BELL.size] as const);
/** Seconds a ring of sound runs, how far, and between one and the next. */
const SOUND = { life: 2.6, far: 30, apart: 0.75, n: 3 } as const;
/** What it draws, made one a frame as she comes, before any is wanted. */
const MADE = [armMesh, choirBellMesh, glintMesh, () => singerMesh(false), () => singerMesh(true), ghostBoatMesh, oarMesh, lanternMesh, gleamMesh, goldMesh, () => bankMesh(0), () => bankMesh(1)] as const;
/** The fog's banks: rings about the church (how far out from its walls, how many, how broad and high, their drift). */
const BANKS = [[36, 13, 25, 11, 0.006], [25, 13, 17, 5.6, -0.009], [15.5, 9, 11, 2.6, 0.012]] as const;

interface State {
  stage: LifeStage;
  fx: Fx;
  signs: Signs;
  cast: Cast;
  seen: WeakSet<ChoirTold>;
  /** How far the walls are seen into, how thick the fog, how bright the bell. */
  into: number;
  fog: number;
  glow: number;
  /** When it last tolled by itself. */
  called: number;
  /** How far each singer is up (0 to 1), and how wide it sings. */
  up: number[];
  motes: { x: number; y: number; z: number; t: number }[];
  /** How many of MADE are. */
  made: number;
  boss: number;
  api: Choir | null;
  untodo: (() => void) | null;
  unbar: (() => void) | null;
  m: number[];
  m2: number[];
  m3: number[];
}
const grid = (): number[] => new Array<number>(16).fill(0);
const fighting = (k: Readonly<ChoirNow>): boolean => k.phase !== 'asleep' && k.phase !== 'won' && k.phase !== 'peal';
const choirUp = (k: Readonly<ChoirNow>): boolean => k.phase === 'rise' || k.phase === 'sign' || k.phase === 'sing' || k.phase === 'rest';

/** The bar: the three rings. */
export function barOfChoir(api: Choir | null, name: string): BarFoe | null {
  const k = api?.now;
  if (!api || !k || !(fighting(k) || (k.phase === 'peal' && k.pt < 1.2))) return null;
  const parts = Array.from({ length: CHOIR_FIGHT.rings }, (_, i) => ({ id: `ring-${i}`, left: i < k.rings ? 0 : 1, of: 1, gone: i < k.rings }));
  return { id: 'cathedral', prefix: `${OWNER}-`, name, x: BELL.x, z: BELL.z, parts, last: null, act: null };
}

function drawBell(st: State, k: Readonly<ChoirNow>, won: boolean, t: number, dt: number, her: { x: number; z: number }): void {
  st.cast.put('arm', armMesh, place(BELL.x, BELL.top, BELL.z, 0, 1, 1, 1, st.m));
  const rang = k.t - k.rang, struck = k.t - k.struck, called = t - st.called, peal = k.phase === 'peal' ? Math.min(1, k.pt / 0.6) * clamp01((CHOIR_FIGHT.peal - k.pt) / 2) : 0;
  let swing = 0.03 * Math.sin(t * 0.9);
  if (rang < 12) swing += 0.62 * Math.exp(-rang * 0.36) * Math.sin(rang * 3.1);
  if (struck < 1.2 && struck < rang) swing += 0.05 * (1 - struck / 1.2) * Math.sin(struck * 30);
  if (called < 5) swing += 0.13 * Math.exp(-called * 0.7) * Math.sin(called * 2.8);
  swing += 0.5 * peal * Math.sin(t * 3.1);
  // (It swings along the arm's side, clear of the spire: seen from the way in, from side to side.)
  st.cast.put('bell', choirBellMesh, fly(BELL.x, BELL.top, BELL.z, 0, swing, 0, BELL.size, st.m), 1, 0, 0, 0);
  const waits = !won && k.ready && k.phase !== 'peal', beat = 0.5 + 0.5 * Math.sin(t * 2.4);
  st.glow = toward(st.glow, rang < 1.5 ? 1 : waits ? 0.5 + 0.3 * beat : 0.9 * peal, rang < 1.5 ? 12 : 3, dt);
  const g = st.glow;
  if (g > 0.02) {
    const y = BELL.y - 3.4 * Math.sin(swing) ** 2 * 0.5, z = BELL.z - 3.6 * Math.sin(swing);
    st.cast.put('gold', goldMesh, place(BELL.x, y, z, 0, 5.2 + 1.2 * g, 5 + 1.2 * g, 5.2 + 1.2 * g, st.m), 0.5 * g);
    st.cast.put('gold', goldMesh, place(BELL.x, y, z, 0, 4, 3.9, 4, st.m), 0.4 * g);
  }
  // Glints run over it on the side she sees.
  if (waits || rang < 2) {
    const yaw = Math.atan2(her.x - BELL.x, her.z - BELL.z), sx = Math.cos(yaw), sz = -Math.sin(yaw);
    for (let j = 0; j < 4; j++) {
      const u = (t * 0.55 + j * 0.25) % 1, n = Math.floor(t * 0.55 + j * 0.25), across = [-1.9, 1.3, -0.4, 2.1][(n + j * 3) & 3]!, up = [1.6, -0.9, 0.7, -2.1][(n * 3 + j) & 3]!, size = 2.4 * Math.sin(u * Math.PI) ** 2;
      if (size < 0.05) continue;
      st.cast.put('glint', glintMesh, fly(BELL.x + sx * across + Math.sin(yaw) * 3.5, BELL.y + up, BELL.z + sz * across + Math.cos(yaw) * 3.5, yaw, 0, u * 0.8, size, st.m), 1);
    }
  }
}

function drawChoir(st: State, k: Readonly<ChoirNow>, t: number, dt: number, her: { x: number; z: number }): void {
  for (const q of SINGERS) {
    const gone = k.singers[q.i]! >= 1, here = choirUp(k) && !gone, i = q.i;
    const want = here ? (k.phase === 'rise' ? easeOut(clamp01((k.pt - 0.22 * Math.abs(i - 2) - 0.2) / 1.7)) : 1) : 0;
    st.up[i] = toward(st.up[i]!, want, here ? 8 : gone ? 2.6 : 3.4, dt);
    if (k.phase === 'peal') st.up[i] = 0;
    const u = st.up[i]!;
    if (u < 0.02) continue;
    const S = 1.42 * q.tall, sings = k.phase === 'sing' && here, breath = k.phase === 'sign' ? clamp01(k.pt / CHOIR_FIGHT.sign) : 0;
    const hit = Math.max(0, 1 - (k.t - k.hitAt[i]!) / 0.45);
    const y = SEA_Y - 4.3 * S * (1 - u) * 0.75 + 0.07 * Math.sin(t * 1.3 + i) + 0.16 * breath, sway = sings ? 0.09 * Math.sin(t * 2.2 + i * 0.5) : 0.03 * Math.sin(t * 0.9 + i);
    const m = fly(q.x, y, q.z, Math.atan2(her.x - q.x, her.z - q.z), (sings ? 0.1 : 0.05 * breath) + 0.2 * hit * Math.sin(k.t * 40), sway + 0.12 * hit, S * (1 + 0.05 * breath), st.m);
    st.cast.put(sings ? 'sings' : 'waits', () => singerMesh(sings), m);
    st.cast.put('pale', gleamMesh, place(q.x, SEA_Y + 2.2 * S, q.z, 0, 1.9, 2.5, 1.9, st.m), (sings ? 0.3 : 0.14) * u);
  }
}

function drawBoats(st: State, k: Readonly<ChoirNow>): void {
  for (const b of k.boats) {
    const out = b.gone ? clamp01((b.t - b.gone) / 1.3) : 0, u = clamp01(b.t / 1.1) * (1 - out);
    if (u < 0.03) continue;
    const stroke = b.t * 3.4, bob = 0.05 * Math.sin(b.t * 2.1), sink = b.how === 'shot' ? 1.3 * out * out : 0, size = b.how === 'shot' ? 1 : 0.4 + 0.6 * easeOut(u);
    const m = fly(b.x, SEA_Y + 0.12 + bob - sink, b.z, b.a, 0.05 * Math.sin(stroke), (b.how === 'shot' ? 0.9 * out : 0) + 0.05 * Math.sin(b.t * 1.7), size, st.m);
    st.cast.put('boat', ghostBoatMesh, m);
    // Its oars: forward in the air, back in the water.
    if (!b.gone) for (const s of [1, -1]) {
      const yaw = (s > 0 ? 0 : Math.PI) + s * 0.5 * Math.cos(stroke), lift = 0.2 * Math.max(0, Math.sin(stroke));
      st.cast.put('oar', oarMesh, mulInto(st.m2, m, fly(0.46 * s, 0.4, 0.3, yaw, 0, lift, 1, st.m3)));
    }
    st.cast.put('lamp', lanternMesh, mulInto(st.m2, m, fly(0, 0.45, 1.05, Math.PI, 0, 0, 1.3, st.m3)), 1, 0, 0, 2);
    st.cast.put('pale', gleamMesh, place(b.x, SEA_Y + 0.9, b.z, 0, 1.7, 1.3, 1.7, st.m), 0.3 * u);
  }
}

function drawFog(st: State, t: number, her: { x: number; z: number } | null): void {
  if (st.fog < 0.01) return;
  BANKS.forEach(([out, n, wide, high, drift], ring) => {
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2 + ring * 0.9 + t * drift, s = Math.sin(j * 1.9 + t * 0.12);
      const x = MIDDLE.x - 4 + Math.sin(a) * out * 1.15, z = NAVE.z + Math.cos(a) * out;
      // (None over the way in, and none over her.)
      const door = clamp01((Math.hypot(x - DOOR.x - 6, z - DOOR.z) - 13) / 9), near = her ? clamp01((Math.hypot(x - her.x, z - her.z) - 13) / 9) : 1;
      const thick = st.fog * door * near;
      if (thick < 0.03) continue;
      const look = (j & 1) as 0 | 1;
      st.cast.put(`bank${ring}${look}`, () => bankMesh(look), place(x, SEA_Y, z, her ? Math.atan2(her.x - x, her.z - z) : a + Math.PI, wide * (1 + 0.06 * s), high * (1 + 0.1 * s) * (0.5 + 0.5 * thick), wide, st.m), 0.85 * thick, 0, -2);
    }
  });
}

function drawSigns(st: State, k: Readonly<ChoirNow>, her: { x: number; z: number } | null, t: number): void {
  const g = st.signs;
  g.begin();
  // The rings of sound, out over the water from under the bell.
  const rang = k.t - k.rang;
  for (let j = 0; j < SOUND.n; j++) {
    const u = (rang - j * SOUND.apart) / SOUND.life;
    if (u > 0 && u < 1) g.arc(BELL.x, BELL.z, 3 + (SOUND.far - 3) * easeOut(u), j * 0.4, j * 0.4 + Math.PI * 2, 40, 0.75 * Math.min(1, (1 - u) * 2.5));
  }
  if (her && (k.phase === 'sign' || k.phase === 'sing')) {
    const e = k.phase === 'sing' ? 1 : clamp01(k.pt / CHOIR_FIGHT.sign), R = CHOIR_FIGHT.reach;
    // Their reach fills from them out to its edge; and the song's way: chevrons running to them past her.
    g.round(CHOIR.x, CHOIR.z, R, e * 0.99);
    const dx = her.x - CHOIR.x, dz = her.z - CHOIR.z, d = Math.hypot(dx, dz) || 1, yaw = Math.atan2(-dx, -dz), far = Math.min(d + 5, CHOIR_FIGHT.hears);
    if (d < CHOIR_FIGHT.hears + 2) for (let j = 0; j < 9; j++) {
      const lane = (j % 3) - 1, u = (t * (k.phase === 'sing' ? 0.55 : 0.3) + j / 9 + lane * 0.11 + 1) % 1, r = far - (far - R) * u;
      g.chevron(CHOIR.x + (dx / d) * r - (dz / d) * lane * 3.4, CHOIR.z + (dz / d) * r + (dx / d) * lane * 3.4, yaw, (k.phase === 'sing' ? 1.25 : 0.8 * e) * Math.sin(u * Math.PI) ** 0.5);
    }
  }
  for (const b of k.boats) if (!b.gone && b.t > 0.3) g.arc(b.x, b.z, 1.75, b.t * 0.6, b.t * 0.6 + Math.PI * 2, 12, 0.6);
  g.end();
}

function drawMotes(st: State, dt: number): void {
  st.motes = st.motes.filter((q) => (q.t += dt) < 5);
  for (const q of st.motes) {
    const u = q.t / 5, s = 0.36 * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.08)) ** 0.7;
    st.cast.put('pale', gleamMesh, place(q.x + 0.5 * Math.sin(q.t * 1.6 + q.z), q.y + 3 * q.t, q.z + 0.5 * Math.cos(q.t * 1.3), 0, s, s, s, st.m), 0.9 * (1 - u));
    st.cast.put('gold', goldMesh, place(q.x + 0.5 * Math.sin(q.t * 1.6 + q.z), q.y + 3 * q.t, q.z + 0.5 * Math.cos(q.t * 1.3), 0, s * 0.45, s * 0.45, s * 0.45, st.m), 1 - u);
  }
}

/** `steer`: a word to the hand at the helm: with nobody there (her crew fight on by themselves, Fighting 32) nothing is said. */
function caption(st: State, text: string, steer = false): void {
  if (steer && !seaOf(st.stage)?.voyage.helm) return;
  const helm = (globalThis as { __lc?: { sea?: { helm?: { announce?(t: string): void } } } }).__lc?.sea?.helm;
  if (seaOf(st.stage)?.voyage.helm && helm?.announce) helm.announce(text);
  else sayAtSea({ ui: 'cathedral', text, x: 0, y: 0, z: 0, life: 4 }, st.stage);
}
function puff(st: State, x: number, y: number, z: number, size: number, life: number, look = 1): void {
  st.fx.play(`smoke${look}`, () => powderSmokeMesh(look), life, (u, m) => {
    const s = size * easeOut(Math.min(1, u * 2.4)) * (1 - clamp01((u - 0.5) / 0.5));
    place(x, y + u * 1.4, z, x + u, Math.max(0.01, s), Math.max(0.01, s * 0.85), Math.max(0.01, s), m);
  });
}

function sayTold(st: State, api: Choir): void {
  const stage = st.stage, k = api.now, b = seaOf(stage)?.voyage.boat;
  // (A great bell is heard from far: from her own side of the way to it.)
  const d = b ? Math.hypot(BELL.x - b.x, BELL.z - b.z) || 1 : 1, near = b ? Math.min(1, 8 / d) : 1;
  const church = b ? { x: b.x + (BELL.x - b.x) * near, z: b.z + (BELL.z - b.z) * near } : { x: BELL.x, z: BELL.z };
  for (const tl of api.told) {
    if (st.seen.has(tl)) continue;
    st.seen.add(tl);
    switch (tl.what) {
      case 'wake':
        caption(st, lines.line('cathedral.wake'));
        for (let i = 0; i < 3; i++) soundAt(stage, 'bell', church, { rate: 0.6, wait: i * 1.1, gain: 1.2 });
        break;
      case 'ring':
        [1, 0.8, 0.6].forEach((gain, i) => soundAt(stage, 'bell', church, { rate: 0.5, wait: i * SOUND.apart, gain: 1.7 * gain }));
        soundAt(stage, 'bell', church, { rate: 0.75, gain: 0.7, wait: 0.04 });
        soundAt(stage, 'hit-stone', church, { rate: 0.6, gain: 1 });
        for (let i = 0; i < 16; i++) st.motes.push({ x: BELL.x + 3.4 * Math.sin(i * 2.4), y: BELL.y - 2 + (i % 5), z: BELL.z + 3.4 * Math.cos(i * 2.4), t: -0.06 * i });
        if (!api.won) caption(st, lines.line(k.rings === 1 ? 'cathedral.two' : 'cathedral.one'));
        break;
      case 'sounds':
        soundAt(stage, 'bell', church, { rate: 0.62, gain: 0.7 });
        break;
      case 'boats':
        if (tl.first) caption(st, lines.line('cathedral.boats'), true);
        soundAt(stage, 'creak', tl, { rate: 0.8, gain: 1.1 });
        break;
      case 'sunk':
        splashAt(st.fx, stage, tl.x, tl.z, 0.9);
        for (let i = 0; i < 3; i++) puff(st, tl.x + 0.5 * Math.sin(i * 2), SEA_Y + 0.7, tl.z + 0.5 * Math.cos(i * 2), 1, 1.2, i);
        soundAt(stage, 'hit-wood', tl);
        st.motes.push({ x: tl.x, y: SEA_Y + 0.8, z: tl.z, t: 0 });
        break;
      case 'rise':
        if (tl.first) caption(st, lines.line('cathedral.choir'), true);
        for (const q of SINGERS) if (k.singers[q.i]! < 1) spray(st.fx, q.x, q.z, 5, 3.5, 1.2, 1.1);
        soundAt(stage, 'splash-big', tl, { rate: 0.8 });
        soundAt(stage, 'whale', tl, { rate: 0.8, gain: 1, wait: 0.4 });
        break;
      case 'sign':
        if (tl.first) caption(st, lines.line('cathedral.song'), true);
        soundAt(stage, 'whale', tl, { rate: 1.35, gain: 0.8 });
        break;
      case 'sing':
        [1, 1.26, 1.5].forEach((rate, i) => soundAt(stage, 'whale', tl, { rate: rate * 1.1, gain: 1.1, wait: i * 0.35 }));
        break;
      case 'bite':
        hitAt(st.fx, stage, tl.x, SEA_Y + 0.6, tl.z);
        spray(st.fx, tl.x, tl.z, 8, 4, 1.4);
        break;
      case 'hit':
        puff(st, tl.x + 0.6, SEA_Y + 2.4, tl.z, 1.1, 0.9);
        spray(st.fx, tl.x + 0.8, tl.z, 4, 3, 0.9);
        soundAt(stage, 'splash', tl, { rate: 0.9 });
        break;
      case 'hushed':
        splashAt(st.fx, stage, tl.x, tl.z, 1.3);
        st.motes.push({ x: tl.x, y: SEA_Y + 2.6, z: tl.z, t: 0 });
        soundAt(stage, 'whale', tl, { rate: 0.7, gain: 0.9 });
        break;
      case 'won':
        caption(st, lines.line('cathedral.won'));
        for (let i = 0; i < 12; i++) soundAt(stage, 'bell', church, { rate: NOTES[(i * 2) % 5], wait: 1.4 + i * 0.42, gain: 1 });
        for (let i = 0; i < 9; i++) st.motes.push({ x: CHOIR.x - 6 + i * 2, y: SEA_Y + 0.4, z: CHOIR.z + 5 * Math.sin(i * 2.4), t: -0.3 * i });
        break;
      default:
        break;
    }
  }
}

/** The Missions' row: up from where she first has it before her, till it is won. */
function rowOf(st: State): TodoLine[] {
  const api = st.api, b = seaOf(st.stage)?.voyage.boat;
  if (!api || api.won || !b || Math.hypot(b.x - BELL.x, b.z - BELL.z) > ROW) return [];
  return [{ id: 'cathedral', text: lines.line('cathedral.mission'), picture: 'cannon', at: { x: BELL.x, z: BELL.z }, hint: lines.line('cathedral.hint'), lead: true }];
}

export default defineSystem<State>({
  id: 'lights.fighting.cathedral',
  order: 46,
  create: (ctx) => {
    const stage = ctx.stage;
    const st: State = {
      stage, fx: new Fx(stage), signs: new Signs(stage), cast: new Cast(stage), seen: new WeakSet(), into: 0, fog: 0, glow: 0, called: -99, up: SINGERS.map(() => 0),
      motes: [], made: 0, boss: -1, api: null, untodo: null, unbar: null, m: grid(), m2: grid(), m3: grid(),
    };
    st.unbar = addFoeBar(stage, () => barOfChoir(st.api, lines.line('cathedral.name')));
    return st;
  },
  update(st, dt, signals) {
    const empire = empireOf(st.stage), api = empire ? contentOf(empire, cathedral) : null;
    st.api = api;
    st.fx.step(dt);
    const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
    if (api && lc && lc.choir !== api) lc.choir = api;
    const k = api?.now, sea = seaOf(st.stage), her = sea?.voyage.boat ?? null;
    if (!api || !k || !her || !api.there || Math.hypot(her.x - MIDDLE.x, her.z - MIDDLE.z) > NEAR) {
      if (st.into > 0) st.stage.seeInto?.(null);
      st.into = st.fog = 0;
      standSolid(SOLID, null);
      st.cast.clear();
      st.signs.begin();
      st.signs.end();
      claimFlesh(st.stage, null, null, 'cathedral');
      return;
    }
    if (st.made < MADE.length) {
      MADE[st.made++]!();
      return;
    }
    standSolid(SOLID, { x: BELL.x, z: BELL.z, foot: LIP, outline: SHAPE });
    st.untodo ??= addTodos(st.stage, () => rowOf(st));
    sayTold(st, api);
    if (fighting(k)) {
      const done = k.rings / CHOIR_FIGHT.rings;
      if (st.boss !== done) bossAt(st.stage, 'cathedral', { nearly: done });
      st.boss = done;
    } else if (st.boss >= 0) {
      bossAt(st.stage, 'cathedral', null, api.won);
      st.boss = -1;
    }
    const t = signals.time.seconds;
    // Into the nave from the helm: the near wall goes as she comes in, and is back as she leaves.
    const inside = !!sea?.voyage.helm && her.x > NAVE.x0 - 1 && her.x < NAVE.x1 + 2 && her.z > NAVE.z0 - 1 && her.z < NAVE.z1 + 1;
    const was = st.into;
    st.into = inside ? Math.min(1, st.into + dt / 0.7) : Math.max(0, st.into - dt / 0.5);
    if (st.into > 0) st.stage.seeInto?.({ x0: NAVE.x0 + 0.2, z0: NAVE.z0 + 0.2, x1: NAVE.x1, z1: NAVE.z1 - 0.2, around: 14, stub: 1.3, moving: 6, much: st.into });
    else if (was > 0) st.stage.seeInto?.(null);
    st.fog = toward(st.fog, fighting(k) ? 1 : 0, 0.7, dt);
    st.cast.begin();
    if (!api.won && k.ready && t - st.called > CALLS) {
      st.called = t;
      const d = Math.hypot(BELL.x - her.x, BELL.z - her.z), u = Math.min(1, 9 / (d || 1));
      if (d < ROW) soundAt(st.stage, 'bell', { x: her.x + (BELL.x - her.x) * u, z: her.z + (BELL.z - her.z) * u }, { rate: 0.5, gain: 0.55 });
    }
    drawBell(st, k, api.won, t, dt, her);
    drawChoir(st, k, t, dt, her);
    drawBoats(st, k);
    drawFog(st, t, her);
    drawMotes(st, dt);
    st.cast.end();
    drawSigns(st, k, sea?.voyage.helm ? her : null, t);
    claimFlesh(st.stage, fighting(k) ? atOf(st) : null, fighting(k) ? rayOf(st) : null, 'cathedral');
  },
  dispose(st) {
    st.stage.seeInto?.(null);
    standSolid(SOLID, null);
    st.cast.release();
    st.signs.release();
    st.fx.release();
    if (st.boss >= 0) bossAt(st.stage, 'cathedral', null);
    st.unbar?.();
    st.untodo?.();
    claimFlesh(st.stage, null, null, 'cathedral');
  },
});

// ── where her aim meets it ──

/** What may be shot now: a round each and the place on the water a ball for it falls. */
function targets(st: State): { x: number; y: number; z: number; r: number }[] {
  const k = st.api?.now, out: { x: number; y: number; z: number; r: number }[] = [];
  if (!k) return out;
  if (choirUp(k)) for (const q of SINGERS) if (k.singers[q.i]! < 1) for (const y of [0.9, 2.2, 3.4]) out.push({ x: q.x, y: SEA_Y + y * q.tall, z: q.z, r: 1.1 });
  for (const b of k.boats) if (!b.gone) out.push({ x: b.x, y: SEA_Y + 0.7, z: b.z, r: 1.35 });
  return out;
}
const ats = new WeakMap<State, (x: number, z: number) => boolean>();
function atOf(st: State): (x: number, z: number) => boolean {
  let f = ats.get(st);
  if (!f) ats.set(st, (f = (x, z) => targets(st).some((q) => Math.hypot(x - q.x, z - q.z) < 1.5)));
  return f;
}
const rays = new WeakMap<State, NonNullable<Parameters<typeof claimFlesh>[2]>>();
function rayOf(st: State): NonNullable<Parameters<typeof claimFlesh>[2]> {
  let f = rays.get(st);
  if (!f) {
    f = (ox, oy, oz, dx, dy, dz, far, out: FleshHit) => {
      const a = dx * dx + dy * dy + dz * dz;
      let best = far, found = false;
      for (const q of targets(st)) {
        const wx = ox - q.x, wy = oy - q.y, wz = oz - q.z, b = 2 * (wx * dx + wy * dy + wz * dz), c = wx * wx + wy * wy + wz * wz - q.r * q.r, disc = b * b - 4 * a * c;
        if (disc < 0) continue;
        const tt = (-b - Math.sqrt(disc)) / (2 * a);
        if (tt <= 0 || tt >= best) continue;
        [best, found] = [tt, true];
        [out.x, out.y, out.z, out.t] = [q.x, SEA_Y + 0.8, q.z, tt];
      }
      return found;
    };
    rays.set(st, f);
  }
  return f;
}
