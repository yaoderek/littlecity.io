// The Sirens as they are seen and heard (Sea 55), drawn from ./sirens.rules.ts and nothing else.
//
//   the place   the ring of rocks with other fleets' wrecks on it, in its fog; the three on their ledges (./sirens.draw.ts, ./poses.ts)
//   the call    a braid of light notes, a strand for each voice, drifting past her ship to the rocks; notes going round the masts of a
//               ship that dreams, and the Missions say what wakes her
//   the acts    who acts rears, wings wide, her light about her; what comes of it is drawn as it is (./sound.draw.ts); her shriek's face
//               is there all at once
//   hurt        feathers; cracks in her rock with light in them; the rock bursting under her, and she falls with it
//   the last    off her ledge, on beating wings, that face and no other
//   won         the fog lifts off quiet water
//
// Every mesh is made one a frame while they are still far off. With the sound off nothing here is lost: each thing heard is drawn too.

import { SEA_Y } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { lifeFocus } from '@/life/focus';
import { empireOf } from '@/life/lights/empire';
import { addTodos } from '@/life/lights/todo';
import { clamp01 } from '@/life/motion/ease';
import { fly, place } from '@/life/motion/pose';
import { addFoeBar } from '../../fighting/bar/bar';
import { claimFlesh, type FleshHit } from '../../fighting/kraken/flesh';
import { LAMP } from '../../fighting/town-attack/fogbank';
import { plunge, spray } from '../../fighting/wonder-fights/water';
import { Fx, splashAt, splintersAt } from '../acts/gun.show';
import { Cast, Fresh } from '../met/kit/cast';
import { sayAtSea, seaOf } from '../show';
import { wakeRing } from '../wake.show';
import type { Act, ActKind } from './acts';
import { PERCHES, VOICES } from './place';
import { lost, rearing, shrieking, singing } from './poses';
import { FogDrawing, ledgeAt, RocksDrawing, SirenFigure, type Pose } from './sirens.draw';
import lines from './sirens.lines';
import { armMesh, bodyMesh, featherMesh, hairMesh, headMesh, lumpMesh, mouthMesh, noteMesh, wingMesh } from './sirens.meshes';
import sirens, { SIRENS, type Sirens, type SirensNow, type SirensTold } from './sirens.rules';
import { sing, toldSounds } from './sirens.sounds';
import { SoundDrawing } from './sound.draw';

/** Drawn within so many columns of her ship (or of the view, no one at a helm), and let go past the second. */
const SHOWN = { near: 150, gone: 190 } as const;
const TAU = Math.PI * 2;
const hash = (a: number, b: number): number => {
  const x = Math.sin(a * 91.7 + b * 47.3) * 43758.5453;
  return x - Math.floor(x);
};
const mat = (): number[] => new Array<number>(16).fill(0);

interface Drawn {
  rocks: RocksDrawing;
  fog: FogDrawing;
  figures: SirenFigure[];
  sound: SoundDrawing;
  made: boolean;
}
interface State {
  stage: LifeStage;
  fx: Fx;
  cast: Cast;
  fresh: Fresh<SirensTold>;
  api: Sirens | null;
  drawn: Drawn | null;
  todo: (() => void)[];
  /** How thick the fog is; each one's wings, the way she faces, and since when she cries out. */
  fog: number;
  up: number[];
  yaw: number[];
  cry: number[];
  /** Her ship is shaken till then, and since when. */
  shaken: readonly [number, number];
  said: Set<string>;
  flesh: boolean;
  /** Rings still running out over empty water, their act over; how far on. */
  gone: { act: Act; t: number }[];
  act: Act | null;
  at: number;
  t: number;
  m: number[];
  offs: (() => void)[];
}

function caption(st: State, text: string): void {
  const sea = seaOf(st.stage), helm = (globalThis as { __lc?: { sea?: { helm?: { announce?(t: string): void } } } }).__lc?.sea?.helm;
  if (sea?.voyage.helm && helm?.announce) helm.announce(text);
  else sayAtSea({ ui: 'sirens', text, x: 0, y: 0, z: 0, life: 4 }, st.stage);
}
type Line = Parameters<typeof lines.line>[0];
const SIGNS: Readonly<Record<ActKind, Line>> = { ring: 'sirens.ring', tide: 'sirens.tide', duet: 'sirens.duet', shriek: 'sirens.shriek', stones: 'sirens.stones', lullaby: 'sirens.lullaby' };

function feathers(st: State, i: number, x: number, y: number, z: number, n: number): void {
  for (let q = 0; q < n; q++) {
    const a = q * 2.4 + st.t, w = 1.4 + 2.2 * hash(q, st.t), long = 2.2 + 1.2 * hash(q, 3), size = 0.7 + 0.5 * hash(q, 5);
    st.fx.play(`siren-feather-${i}`, () => featherMesh(VOICES[i]!), long, (u, m) => {
      const s = u * long;
      fly(x + Math.sin(a) * w * (1 - Math.exp(-2.4 * s)) + 0.4 * Math.sin(s * 3 + q), Math.max(SEA_Y + 0.05, y + 1.8 * (1 - Math.exp(-3 * s)) - 1.9 * s), z + Math.cos(a) * w * (1 - Math.exp(-2.4 * s)), a + s, 1.2 + 0.7 * Math.sin(s * 3.4 + q), 0.8 * Math.sin(s * 2.6 + q), size * Math.min(1, (1 - u) * 6), m);
    });
  }
}
/** Lumps of a rock thrown off it. */
function lumps(st: State, x: number, y: number, z: number, n: number, high: number, wide: number, size: number): void {
  for (let q = 0; q < n; q++) {
    const a = (q / n) * TAU + x + q, w = wide * (0.5 + 0.5 * hash(q, x)), up = high * (0.5 + 0.5 * hash(z, q)), s0 = size * (0.5 + 0.6 * hash(q, 8)), falls = (up + Math.sqrt(up * up + 19.6 * Math.max(0, y - SEA_Y + 0.5))) / 9.8;
    st.fx.play(`siren-lump-${q % 3}`, () => lumpMesh(q % 3), falls, (u, m) => {
      const s = u * falls;
      fly(x + Math.sin(a) * w * s, y + up * s - 4.9 * s * s, z + Math.cos(a) * w * s, a + s * 3, s * 5, s * 4, s0, m);
    });
  }
}

function sayTold(st: State, api: Sirens): void {
  const { stage, fx } = st, first = (key: string, text: Line): void => {
    if (api.won > 0 || st.said.has(key)) return;
    st.said.add(key);
    caption(st, lines.line(text));
  };
  const over = (tl: SirensTold, text: Line, life = 2.4): void => void sayAtSea({ ui: `sirens-${tl.what}`, text: lines.line(text), x: tl.x, y: SEA_Y + 4, z: tl.z, life }, stage);
  for (const tl of st.fresh.of(api.told)) {
    toldSounds(stage, tl);
    const by = tl.by ?? 0, q = api.now?.sirens[by], y = SEA_Y + (q?.y ?? 6) + 1;
    switch (tl.what) {
      case 'heard':
        caption(st, lines.line('sirens.heard'));
        break;
      case 'edge':
        caption(st, lines.line('sirens.edge'));
        break;
      case 'rise':
        caption(st, lines.line('sirens.rise'));
        break;
      case 'dream':
        first('dream', 'sirens.dream');
        over(tl, 'sirens.dreams', 3);
        break;
      case 'wake':
        over(tl, 'sirens.awake');
        wakeRing(stage, tl.x, tl.z, 1, 3, 1.4);
        break;
      case 'pull':
        first('pull', 'sirens.pull');
        break;
      case 'begin':
        first('begin', 'sirens.breath');
        break;
      case 'sign':
        if (tl.act) first(tl.act, SIGNS[tl.act]);
        break;
      case 'struck':
        if (tl.act === 'shriek') {
          if (tl.hers) {
            st.shaken = [st.t, st.t + SIRENS.stopped];
            caption(st, lines.line('sirens.stopped'));
          }
        } else splintersAt(fx, tl.x, tl.z, 9, SEA_Y + 1);
        spray(fx, tl.x, tl.z, 12, 5, 3, 1.3);
        wakeRing(stage, tl.x, tl.z, 1.5, 4, 1.6);
        break;
      case 'crash':
        splintersAt(fx, tl.x, tl.z, 14, SEA_Y + 1);
        splashAt(fx, stage, tl.x, tl.z, 1.8);
        over(tl, 'sirens.rocks');
        break;
      case 'scrape':
        splintersAt(fx, tl.x, tl.z, 8, SEA_Y + 0.8);
        splashAt(fx, stage, tl.x, tl.z, 1.2);
        break;
      case 'stone':
        plunge(fx, stage, tl.x, tl.z, 0.85);
        break;
      case 'hit':
        feathers(st, by, tl.x, y + 1.5, tl.z, 2);
        break;
      case 'crack':
        lumps(st, tl.x, y - 2, tl.z, 5, 4, 3, 0.5);
        break;
      case 'choke':
        feathers(st, by, tl.x, y + 2, tl.z, 7);
        caption(st, lines.line('sirens.choke'));
        break;
      case 'down':
        lumps(st, tl.x, y - 1.5, tl.z, 11, 8, 4.5, 1.05);
        feathers(st, by, tl.x, y + 2, tl.z, 9);
        splashAt(fx, stage, tl.x + 1.5, tl.z, 2.6);
        spray(fx, tl.x, tl.z, 14, 7, 3.4, 1.6);
        caption(st, lines.line(`sirens.down-${VOICES[by]!}`));
        break;
      case 'alone':
        caption(st, lines.line('sirens.alone'));
        break;
      case 'won':
        caption(st, lines.line('sirens.won'));
        break;
      case 'left':
        caption(st, lines.line('sirens.left'));
        break;
      default:
        break;
    }
  }
}

/** How the one on perch `i` holds herself now; null: she is not there. */
function poseOf(st: State, k: Readonly<SirensNow> | null, i: number, t: number, dt: number): Pose | null {
  const yaw = st.yaw[i]!;
  if (!k) return singing(t, i, yaw);
  const q = k.sirens[i]!, a = k.act, mine = !!a && a.by.includes(i), alone = k.phase === 'alone' || k.phase === 'hush';
  if (q.down !== null) return k.t - q.down < 2.5 ? lost(t, i, yaw, k.t - q.down) : null;
  // Her wings go up as she draws breath, stay wide while her rings run out, and come down again by themselves.
  const sings = mine && a.kind !== 'shriek' && a.kind !== 'stones' && k.at < a.sign + (a.rings.length > 1 ? 1 + a.rings.at(-1)!.at - a.sign : 1);
  const want = mine && k.at < a.sign ? clamp01(k.at / (a.sign * 0.8)) : sings ? 1 : 0;
  st.up[i] = st.up[i]! + (want - st.up[i]!) * (1 - Math.exp(-(want > st.up[i]! ? 11 : 3.2) * dt));
  const cries = mine && (a.kind === 'shriek' || a.kind === 'stones') && k.at >= a.sign && k.at < a.sign + 1.25;
  if (cries && st.cry[i]! < 0) st.cry[i] = t;
  if (!cries && k.phase !== 'hush') st.cry[i] = -1;
  let p: Pose = cries ? shrieking(t, i, yaw, t - st.cry[i]!) : rearing(t, i, yaw, st.up[i]!);
  if (k.phase === 'hush') {
    // Still, her head down; then it comes up, slowly, and it is that face.
    const up = clamp01((k.pt - SIRENS.alonePause + 0.9) / 0.35);
    p = { ...p, face: up > 0.5 ? 'shriek' : 'calm', mouth: 0, spread: 0.12 + 0.25 * up, back: -0.55 + 0.6 * up, turn: 0, tilt: 0.12 * (1 - up), arms: [0, 0], aura: 0.4 * up, glow: 0.45 + 0.5 * up };
  } else if (alone && !cries) {
    const beat = Math.sin(t * 7.5);
    p = { ...p, face: 'shriek', spread: Math.max(p.spread, 0.92), beat: 0.12 + 0.3 * beat + 0.2 * st.up[i]!, fling: Math.max(p.fling, 0.25), aura: Math.max(p.aura, 0.4), glow: 1, skirt: [p.skirt[0] * 2, 0.16], hair: [p.hair[0] * 2, -0.16] };
  }
  if (alone && k.phase === 'alone') {
    const s = clamp01(k.pt / 1.4);
    p = { ...p, lift: [1.3 * Math.sin(t * 0.7) * s, (1.7 + 0.35 * Math.sin(t * 7.5 - 1.2) + 0.5 * Math.sin(t * 1.1)) * s, 1.1 * Math.cos(t * 0.9) * s] };
  }
  if (q.choked > k.t) p = { ...p, face: 'calm', mouth: 0.1, spread: 0.1, back: -0.45, tilt: 0.25 * Math.sin(t * 9), arms: [0.1, 0.6], fling: 0, aura: 0, sway: Math.sin(t * 11) };
  const hurt = k.t - q.hitAt;
  if (hurt < 0.3) p = { ...p, back: p.back - 0.35 * (1 - hurt / 0.3), sway: p.sway + 2 * Math.sin(hurt * 40), glow: 1, aura: Math.max(p.aura, 0.55 * (1 - hurt / 0.3)) };
  return p;
}

/** The song as light on its way: a braid of notes past her ship to the rocks; about whoever dreams; from one who lulls to her sleeper. */
function drawNotes(st: State, k: Readonly<SirensNow> | null, at: { x: number; z: number }, her: { x: number; z: number }, t: number): void {
  const note = (i: number, x: number, y: number, z: number, yaw: number, size: number, light: number): void => {
    if (light > 0.02) st.cast.put(`siren-note-${i}`, () => noteMesh(VOICES[i]!), place(x, y, z, yaw, size, size, size, st.m), 0.95 * light, 0, LAMP);
  };
  const dx = at.x - her.x, dz = at.z - her.z, far = Math.hypot(dx, dz) || 1, ux = dx / far, uz = dz / far;
  if (!k || k.phase === 'call') {
    const from = Math.min(16, far * 0.2), long = far - 9 + from, yaw = Math.atan2(ux, uz);
    for (const i of [0, 1, 2]) for (let j = 0; j < 9; j++) {
      const u = (j / 9 + (t * 2.6) / long + i * 0.037) % 1, s = u * long - from, w = Math.sin(s * 0.17 + (i * TAU) / 3 - t * 0.5) * (1.3 + 2.2 * (1 - u));
      note(i, her.x + ux * s + uz * w, SEA_Y + 1.7 + 4.5 * u * u + 0.7 * Math.sin(s * 0.3 + i * 2 + t), her.z + uz * s - ux * w, yaw + 0.25 * Math.cos(s * 0.17 + (i * TAU) / 3), 0.95, Math.min(1, u * 7, (1 - u) * 7) * (0.55 + 0.35 * Math.sin(t * 1.7 + j * 2)));
    }
  } else for (const i of [0, 1, 2]) {
    if (k.sirens[i]!.down !== null || k.phase === 'won') continue;
    const l = ledgeAt(i, at.x, at.z, st.api!.turn);
    for (let j = 0; j < 4; j++) {
      const u = (j / 4 + t * 0.13 + i * 0.3) % 1, a = t * 0.6 + j * 1.7 + i, r = 1.6 + 3.4 * u;
      note(i, l[0] + Math.sin(a) * r, l[1] + 4.5 + 5 * u, l[2] + Math.cos(a) * r, a + Math.PI / 2, 0.7, Math.sin(Math.PI * u) * 0.8);
    }
  }
  for (const [n, d] of (k?.dreams ?? []).entries()) for (let j = 0; j < 5; j++) {
    const a = t * 1.1 + (j / 5) * TAU, on = clamp01((k!.t - d.since) * 1.5);
    note((j + n) % 3, d.x + Math.sin(a) * 2, SEA_Y + 3.6 + 0.6 * Math.sin(t * 1.3 + j * 2), d.z + Math.cos(a) * 2, a + Math.PI / 2, 0.75, on);
  }
  const a = k?.act;
  if (k && a?.kind === 'lullaby') {
    const o = k.to ?? her, l = ledgeAt(a.by[0]!, at.x, at.z, st.api!.turn), y = l[1] + 6;
    for (let j = 0; j < 8; j++) {
      const u = (j / 8 + t * 0.55) % 1, lx = o.x - l[0], lz = o.z - l[2];
      note(a.by[0]!, l[0] + lx * u + 0.8 * Math.sin(u * 14 + t * 3), y + (SEA_Y + 3 - y) * u + 2.5 * Math.sin(Math.PI * u), l[2] + lz * u, Math.atan2(lx, lz), 1, Math.min(1, u * 6, (1 - u) * 6) * clamp01(k.at));
    }
  }
}

/** Where a ball or her aim meets them: each a tall round of wings and rock. */
function flesh(st: State): [(x: number, z: number) => boolean, NonNullable<Parameters<typeof claimFlesh>[2]>] {
  const balls = (): (readonly [number, number, number, number])[] => {
    const api = st.api, k = api?.now, at = api?.at;
    if (!k || !at || k.phase === 'won') return [];
    return k.sirens.flatMap((q, i) => {
      if (q.down !== null) return [];
      const l = ledgeAt(i, at.x, at.z, api.turn), up = k.phase === 'alone' ? 1.6 : 0;
      return [[l[0], l[1] + 3.6 + up, l[2], 3.6], [q.x, SEA_Y + PERCHES[i]!.h * 0.45, q.z, 3.1]] as const;
    });
  };
  return [
    (x, z) => balls().some((b) => Math.hypot(x - b[0], z - b[2]) < b[3]),
    (ox, oy, oz, dx, dy, dz, far, out: FleshHit) => {
      const a = dx * dx + dy * dy + dz * dz;
      let best = far, found = false;
      for (const [cx, cy, cz, r] of balls()) {
        const wx = ox - cx, wy = oy - cy, wz = oz - cz, b = 2 * (wx * dx + wy * dy + wz * dz), c = wx * wx + wy * wy + wz * wz - r * r, disc = b * b - 4 * a * c;
        if (disc < 0) continue;
        const t = (-b - Math.sqrt(disc)) / (2 * a), y = oy + dy * t;
        if (t <= 0 || t >= best || y < SEA_Y) continue;
        [best, found] = [t, true];
        [out.x, out.y, out.z, out.t] = [ox + dx * t, y, oz + dz * t, t];
      }
      return found;
    },
  ];
}

function letGo(st: State): void {
  const d = st.drawn;
  if (!d) return;
  d.rocks.release();
  d.fog.release();
  d.sound.release();
  for (const f of d.figures) f.release();
  st.drawn = null;
  st.cast.clear();
  if (st.flesh) claimFlesh(st.stage, null, null, 'sirens');
  st.flesh = false;
}

export default defineSystem<State>({
  id: 'lights.sea.sirens',
  order: 47,
  create: ({ stage }) => {
    const st: State = { stage, fx: new Fx(stage), cast: new Cast(stage), fresh: new Fresh(), api: null, drawn: null, todo: [], fog: 1, up: [0, 0, 0], yaw: [0, 0, 0], cry: [-1, -1, -1], shaken: [0, -1], said: new Set(), flesh: false, gone: [], act: null, at: 0, t: 0, m: mat(), offs: [] };
    st.offs.push(
      addFoeBar(stage, () => {
        const k = st.api?.now;
        if (!k || k.phase === 'call' || (k.phase === 'won' && k.pt > 1.1)) return null;
        const at = st.api!.at!, l = k.phase === 'alone' ? k.sirens.find((q) => q.down === null) : null;
        return {
          id: 'sirens', prefix: `sirens-${k.n}-`, name: lines.line('sirens.name'), x: at.x, z: at.z,
          parts: k.sirens.map((q, i) => ({ id: `sirens-${k.n}-${VOICES[i]}`, left: Math.max(0, q.of - q.taken), of: q.of, gone: q.down !== null })),
          last: l ? { name: lines.line('sirens.last-name'), left: Math.max(0, l.of - l.taken), of: l.of } : null, act: null,
        };
      }),
      addTodos(stage, () => {
        const api = st.api, k = api?.now, at = api?.at;
        if (!api || !at) return [];
        const p = { x: at.x, z: at.z };
        if (k && k.phase !== 'won') {
          const d = k.dreams[0];
          return [
            ...(d ? [{ id: 'sirens-dream', text: lines.line('sirens.wake'), picture: 'cannon', at: { x: d.x, z: d.z }, hint: lines.line('sirens.wake-hint'), lead: true, first: true, ends: () => lines.line('sirens.awake') }] : []),
            k.phase === 'call' ? { id: 'sirens', text: lines.line('sirens.follow'), picture: 'sail', at: p, hint: lines.line('sirens.follow-hint'), lead: true, first: !d } : { id: 'sirens', text: lines.line('sirens.mission'), picture: 'cannon', at: p, hint: lines.line('sirens.hint'), lead: true, first: !d },
          ];
        }
        return api.known && !k ? [{ id: 'sirens', text: lines.line('sirens.follow'), picture: 'sail', at: p, hint: lines.line('sirens.follow-hint'), waits: true }] : [];
      }),
    );
    return st;
  },
  update(st, dt, signals) {
    const { stage } = st, empire = empireOf(stage), api = empire ? contentOf(empire, sirens) : null;
    st.api = api;
    st.fx.step(dt);
    const at = api?.at ?? null, voyage = seaOf(stage)?.voyage ?? null, her = voyage?.helm ? voyage.boat : lifeFocus(), far = at && her ? Math.hypot(at.x - her.x, at.z - her.z) : Infinity;
    if (!api || !at || !her || far > (st.drawn ? SHOWN.gone : SHOWN.near)) {
      letGo(st);
      sing(stage, null, null);
      if (api) for (const _ of st.fresh.of(api.told)) void _;
      return;
    }
    const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
    if (lc && lc.sirens !== api) lc.sirens = api;
    const t = (st.t = signals.time.seconds), k = api.now;
    if (!st.drawn) {
      const d: Drawn = (st.drawn = { rocks: new RocksDrawing(stage), fog: new FogDrawing(stage), figures: VOICES.map((v) => new SirenFigure(stage, v)), sound: new SoundDrawing(stage), made: false });
      st.todo = VOICES.flatMap((v, i) => [() => bodyMesh(v), () => bodyMesh(v, true), () => headMesh(v, 'calm'), () => headMesh(v, 'shriek'), () => hairMesh(v, false), () => hairMesh(v, true), () => [mouthMesh(v), armMesh(v)], () => wingMesh(v, false), () => wingMesh(v, true), () => [noteMesh(v), st.fx.warm(`siren-feather-${i}`, () => featherMesh(v))]].map((f) => () => void f()));
      for (const i of [0, 1, 2]) st.todo.push(() => st.fx.warm(`siren-lump-${i}`, () => lumpMesh(i)));
      st.fog = api.rock(0) === 3 && !k ? 0 : 1;
      st.yaw = PERCHES.map((_, i) => {
        const l = ledgeAt(i, at.x, at.z, api.turn);
        return Math.atan2(her.x - l[0], her.z - l[2]);
      });
      void d;
    }
    const d = st.drawn;
    if (!d.made) {
      // (One thing a frame: the rocks, then the three, then their sound.)
      if (!d.rocks.make()) return;
      const next = st.todo.pop();
      if (next) return next();
      d.made = d.sound.make();
      if (!d.made) return;
    }
    sayTold(st, api);
    st.cast.begin();
    d.sound.begin();
    d.rocks.draw(at.x, at.z, 9 * api.sunk ** 1.6, [0, 1, 2].map((i) => api.rock(i)), api.turn);
    if (api.sunk > 0 && api.sunk < 0.98 && Math.floor(t * 4) !== Math.floor((t - dt) * 4)) {
      const p = PERCHES[Math.floor(t * 4) % 3]!, a = t * 7;
      spray(st.fx, at.x + p.x + Math.sin(a) * 3, at.z + p.z + Math.cos(a) * 3, 6, 5, 2, 1.4);
    }
    // The fog lies till they are beaten, thins as she comes among them (what is sung must be seen), and then it lifts.
    const quiet = !k && api.rock(0) === 3, thick = quiet || k?.phase === 'won' ? 0 : k && k.phase !== 'call' ? 0.55 : 1;
    st.fog += Math.sign(thick - st.fog) * Math.min(Math.abs(thick - st.fog), dt * (thick ? 0.25 : 0.2));
    d.fog.draw(at.x, at.z, t, st.fog);
    const there = !quiet && (api.sings || !!k) && api.sunk < 0.35;
    for (const i of [0, 1, 2]) {
      const l = ledgeAt(i, at.x, at.z, api.turn), a = k?.act, mine = !!a && a.by.includes(i), o = (mine && k!.to) || her;
      // (A shriek goes where she looks: once she has her breath she no longer turns.)
      const want = mine && a.cone ? a.cone.yaw : Math.atan2(o.x - l[0], o.z - l[2]);
      let off = want - st.yaw[i]!;
      off -= TAU * Math.round(off / TAU);
      st.yaw[i] = st.yaw[i]! + off * (1 - Math.exp(-(mine ? 8 : 2.2) * dt));
      const p = there ? poseOf(st, k, i, t, dt) : null;
      if (p) d.figures[i]!.draw(l, p);
      else d.figures[i]!.hide();
    }
    if (there) drawNotes(st, k, at, her, t);
    if (k?.act) d.sound.act(k.act, k.at, t, her);
    // (Choked off, nothing of it is seen again; its rings on their way run on.)
    if (st.act && st.act !== k?.act && st.act.rings.length && st.at >= st.act.sign) st.gone.push({ act: st.act, t: st.at });
    [st.act, st.at] = [k?.act ?? null, k?.at ?? 0];
    st.gone = st.gone.filter((g) => {
      g.t += dt;
      for (const r of g.act.rings) if (g.t >= r.at) d.sound.ring(r, g.t, g.act.sign, t, null);
      return g.t < g.act.lasts;
    });
    if (st.shaken[1] > t && voyage?.helm) {
      // Her guns and sails are stilled: a shiver of strokes round her that goes out as it passes off.
      const left = (st.shaken[1] - t) / (st.shaken[1] - st.shaken[0]), n = 14;
      for (let j = 0; j < Math.ceil(n * left); j++) {
        const a = (j / n) * TAU, r = 3.6 + 0.22 * Math.sin(t * 34 + j * 2.3), b = a + (TAU / n) * 0.6;
        d.sound.pen('mid', her.x + Math.sin(a) * r, her.z + Math.cos(a) * r, her.x + Math.sin(b) * (r + 0.3), her.z + Math.cos(b) * (r + 0.3), 1.4);
      }
    }
    if (k && k.phase !== 'won') {
      if (!st.flesh) claimFlesh(stage, ...flesh(st), 'sirens');
      st.flesh = true;
    } else if (st.flesh) {
      claimFlesh(stage, null, null, 'sirens');
      st.flesh = false;
    }
    sing(stage, api, there ? far : null);
    d.sound.end();
    st.cast.end();
  },
  dispose(st) {
    for (const f of st.offs) f();
    sing(st.stage, null, null);
    letGo(st);
    st.cast.release();
    st.fx.release();
  },
});
