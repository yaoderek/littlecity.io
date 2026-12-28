// The Angler as it is seen (Fighting 50), drawn from its rules (./angler.rules.ts, ./angler.hold.ts) and nothing else.
//
//   the bait     the very thing (./angler.body.ts `Bait`): the towers' own drawing, lamp, beam and pool of light, on solid rock (a
//                ball bursts on it); its mark on the map, its row in the Missions
//   under        the dark of it on the water, two pale eyes in it that blink
//   up           its body (./angler.body.ts), the sea off it
//   its signs    its own teeth coming through the water in a ring; its one lamp coming over black water, its eyes under it; the
//                lane it will come down; the sea running into its mouth
//   its weight   (./heap.ts) the sea heaped up over it before it breaks the surface, sheets of it pouring off, closing over it as
//                it goes; swells that rock her ships; the view jolted by what it does (../blast/shake.ts)
//   the dark     (../../../../render/gloom.ts)
//   its end      its lamp breaks off and floats
//
// Every piece is made one at a time while she nears the bait: nothing at the turn.

import { SEA_Y } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { claimMark } from '@/life/lights/lighthouses/chart';
import { Fx, splashAt, splintersAt } from '@/life/lights/sea/acts/gun.show';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { addTodos, todosOf } from '@/life/lights/todo';
import { appView, facingCamera } from '@/life/lights/view';
import { soundAt } from '@/life/lights/sound/hooks';
import { clamp01, easeInOut, easeOut } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { firelightMesh } from '@/life/mischief/meshes';
import { lampGlowMesh, towerSize } from '@/parts/lights/lighthouse';
import { douseLamps, setGloom } from '@/render/gloom';
import { Cast, Fresh } from '../../sea/met/kit/cast';
import { shakeView } from '../blast/shake';
import { standSolid, type Outline } from '../blast/solid';
import { Signs } from '../../sea/met/kit/signs';
import { addFoeBar } from '../bar/bar';
import { claimFlesh, type FleshHit } from '../kraken/flesh';
import { dropMesh } from '../serpent/serpent.meshes';
import towers from '../towers/towers.rules';
import { plunge, spray } from '../wonder-fights/water';
import { anglerMade, stagedAngler } from './acting';
import { AnglerBody, Bait, SIZE, type Held } from './angler.body';
import { HOLD, inIntro, type Hold } from './angler.hold';
import lines from './angler.lines';
import { eyeMesh, HEAD, pourMesh, shadeMesh } from './angler.meshes';
import { ISLE, jettyMesh } from './bait.meshes';
import { Heap } from './heap';
import angler, { ANGLER, type Angler, type AnglerNow, type AnglerTold, type Attack, type Lying, type Part } from './angler.rules';
import { heldSounds, music, toldSounds } from './angler.sounds';

const mat = (): number[] => new Array<number>(16).fill(0);
const hash = (a: number, b: number): number => {
  const x = Math.sin(a * 91.7 + b * 47.3) * 43758.5453;
  return x - Math.floor(x);
};
/** The top of its head over its hinge (columns). */
const BROW = HEAD.r * SIZE * 1.05;
/** Its rock and what stands on it, as a ball meets them. */
const ROCK: Outline = [[4, 0], [2.6, ISLE.top], [1.1, ISLE.top + 0.1], [1, ISLE.top + 6.5]];

interface State {
  stage: LifeStage;
  fx: Fx;
  cast: Cast;
  signs: Signs;
  body: AnglerBody | null;
  bait: Bait | null;
  heap: Heap | null;
  /** How far the sea is open down its throat, and the phase and second its sounds are at. */
  drinks: number;
  heard: { phase: string; pt: number };
  /** Its lamp, once it is torn off. */
  loose: { bait: Bait; x: number; z: number; y: number; v: number; t: number; yaw: number } | null;
  fresh: Fresh<AnglerTold>;
  api: Angler | null;
  phase: string;
  blink: number;
  wet: number;
  wasUp: number;
  beat: number;
  /** Where the top of its head was (columns over the sea). */
  top: number;
  tell: number;
  boss: number;
  warned: Set<Attack | Part | 'gag'>;
  gloomy: boolean;
  /** The rows' last bait, for what it is struck through with. */
  last: Lying | null;
  shown: boolean;
  m: number[];
  m2: number[];
  offs: (() => void)[];
  hurt: number;
  sides: number;
  /** Where a ball or her aim meets it. */
  at: (x: number, z: number) => boolean;
  ray: NonNullable<Parameters<typeof claimFlesh>[2]>;
}

function caption(st: State, text: string, steer = false): void {
  const sea = seaOf(st.stage);
  if (steer && !sea?.voyage.helm) return;
  const helm = (globalThis as { __lc?: { sea?: { helm?: { announce?(t: string): void } } } }).__lc?.sea?.helm;
  if (sea?.voyage.helm && helm?.announce) helm.announce(text);
  else sayAtSea({ ui: 'angler', text, x: 0, y: 0, z: 0, life: 4 }, st.stage);
}

function sayTold(st: State, api: Angler): void {
  const { stage, fx } = st;
  for (const tl of st.fresh.of(api.told)) {
    toldSounds(stage, tl);
    // (Each thing said the first time ever, not once a fight.)
    const first = (k: Attack | Part | 'gag', text: Parameters<typeof lines.line>[0]): void => {
      if (api.won > 0 || st.warned.has(k)) return;
      st.warned.add(k);
      caption(st, lines.line(text), true);
    };
    switch (tl.what) {
      case 'turn':
        st.warned.clear();
        break;
      case 'sign':
        if (tl.attack) first(tl.attack, `angler.${tl.attack}`);
        break;
      case 'miss':
        first('eye', 'angler.up');
        break;
      case 'snap':
        plunge(fx, stage, tl.x, tl.z, 2.6);
        st.heap?.swell(tl.x, tl.z, 1.7);
        shakeView(stage, 1.7);
        for (let i = 0; i < 4; i++) splashAt(fx, stage, tl.x + 9 * Math.sin(i * 1.6), tl.z + 9 * Math.cos(i * 1.6), 2);
        break;
      case 'bite':
        splintersAt(fx, tl.x, tl.z, 22, SEA_Y + 1.2);
        splintersAt(fx, tl.x, tl.z, 10, SEA_Y + 4);
        shakeView(stage, 2.6);
        break;
      case 'spat':
        plunge(fx, stage, tl.x, tl.z, 1.5);
        break;
      case 'found':
        plunge(fx, stage, tl.x, tl.z, 2);
        first('gag', 'angler.stunned');
        break;
      case 'charge':
        st.heap?.swell(tl.x, tl.z, 1.2);
        shakeView(stage, 0.8);
        break;
      case 'gag':
        plunge(fx, stage, tl.x, tl.z, 2);
        shakeView(stage, 1.4);
        first('gag', 'angler.gag');
        break;
      case 'half':
        caption(st, lines.line('angler.half'), true);
        plunge(fx, stage, tl.x, tl.z, 2.4);
        break;
      case 'hit': {
        const y = tl.part === 'lamp' ? Math.max(1, (api.now?.lure.y ?? 0) + 3) : tl.part === 'hide' ? 5 : 7;
        if (tl.part !== 'hide') st.hurt = 0.35;
        for (let i = 0; i < 5; i++) {
          const a = i * 2.4 + tl.x, up = 3 + 2 * hash(i, tl.z);
          fx.play('angler-drop', dropMesh, 0.8, (u, m) => {
            const s = u * 0.8, r = 0.16;
            place(tl.x + Math.cos(a) * 3 * s, SEA_Y + y + up * s - 4.9 * s * s, tl.z + Math.sin(a) * 3 * s, 0, r, r, r, m);
          });
        }
        break;
      }
      case 'won':
        caption(st, lines.line('angler.won'));
        plunge(fx, stage, tl.x, tl.z, 1.8);
        break;
      case 'fled':
        sayAtSea({ ui: 'angler', text: lines.line('angler.fled'), x: 0, y: 0, z: 0, life: 4 }, stage);
        break;
      default:
        break;
    }
  }
}

/** Its body where its rules hold it. */
function drawBody(st: State, k: Readonly<Hold>, shape: Lying['shape'], her: { x: number; z: number }, night: number, t: number, dt: number, eye: Vec3 | null): void {
  const body = st.body!, up = k.up;
  // (The sea runs off it as it comes up, and it is long about it.)
  st.wet = Math.max(0, Math.min(1, st.wet + Math.max(0, up - st.wasUp) * 0.11 - dt * 0.13));
  st.wasUp = up;
  st.hurt = Math.max(0, st.hurt - dt);
  const seen = (k.phase === 'loom' && k.pt >= HOLD.lifts) || up > -HEAD.r * SIZE * 1.25 || (k.pitch > 0.8 && up > -24);
  if (!seen) body.hide();
  const dying = k.phase === 'dying', torn = dying && k.pt > 1.2;
  if (torn && !st.loose) {
    const l = k.lure;
    st.loose = { bait: new Bait(st.stage), x: l.x, z: l.z, y: l.y, v: 3, t: 0, yaw: l.yaw };
  }
  const lure: Held['lure'] = torn ? null : { ...k.lure, y: SEA_Y + k.lure.y, shape, jetty: k.phase === 'out' || (k.phase === 'loom' && k.pt < HOLD.snaps) };
  if (!seen) {
    // (Its lamp alone, over the water it swims under.)
    body.bait.pose(lure, night, t, eye);
    if (k.phase === 'dark' && k.lure.lit > 0.05) lampAlone(st, k, t);
    return;
  }
  // (Its fins and tail go as such great things go: one time for all it does, so they never leap.)
  const quick = 1.1;
  st.drinks += ((k.phase === 'suck' ? 1 : 0) - st.drinks) * (1 - Math.exp(-(k.phase === 'suck' ? 3 : 1.1) * dt));
  body.pose({
    x: k.x, y: SEA_Y + up, z: k.z, yaw: k.yaw, pitch: k.pitch, roll: 0.022 * Math.sin(k.t * 0.8) + (k.phase === 'gag' ? 0.08 * Math.sin(k.pt * 2.6) * clamp01(3 - k.pt / 3) : 0) + (dying ? 0.45 * easeInOut(clamp01((k.pt - 2) / 5)) : 0),
    jaw: k.jaw, drinks: st.drinks, fin: 0.7 * Math.sin(k.t * quick), tail: 0.35 * Math.sin(k.t * quick * 0.8 + 1), look: [her.x, SEA_Y + 1.5, her.z], lids: st.hurt > 0 ? 0.05 : st.blink < 0.14 ? 0 : k.lids, angry: k.angry,
    foam: clamp01(1.4 - Math.abs(up) / 14), wet: st.wet, lure,
  }, night, t, eye);
}

/** In its dark, the one light there is: a great soft glow at its lamp, and the light of it on the black water. */
function lampAlone(st: State, k: Readonly<Hold>, t: number): void {
  const l = k.lure, on = Math.min(1, l.lit) * k.gloom * (1 + 0.04 * Math.sin(t * 2.3)), y = SEA_Y + l.y + ISLE.top + towerSize('harbour').lamp;
  st.cast.put('angler-lamp-glow', lampGlowMesh, facingCamera(l.x, y, l.z, 7.5, st.m), 0.75 * on, 0, -2);
  for (const [r, a] of [[17, 0.13], [9, 0.16]] as const) st.cast.put('angler-lamp-pool', firelightMesh, place(l.x, SEA_Y + 0.5, l.z, 0, r, r * 0.5, r, st.m), a * on);
}

/** The rock lifted: the sea falls from under it, stones with it, and its landing breaks off. */
function drawLift(st: State, k: Readonly<Hold>, t: number, dt: number): void {
  if (k.phase !== 'loom' || k.pt < HOLD.lifts) return;
  const { lure: l, pt: p } = k, y = SEA_Y + l.y - 0.4, thin = clamp01((HOLD.loom + 1 - p) / 6), on = clamp01((p - HOLD.lifts) / 0.5);
  // (Sheets and streaks of it, each falling: quicker and longer as it falls, gone at the sea.)
  const high = Math.max(0.1, l.y - 0.4), falls = Math.sqrt(high / 5);
  for (let i = 0; i < 66; i++) {
    const u = (t / (falls + 0.25) + hash(i, 5)) % 1, n = Math.floor(t / (falls + 0.25) + hash(i, 5)), a = (i % 11) * 0.571 + 0.5 * hash(i, n), r = ISLE.r * (0.62 + 0.36 * hash(i, 7)), fell = u * (falls + 0.25), top = Math.min(high, 5 * fell * fell), long = Math.min(high - top, 0.5 + 3.4 * fell), w = (1.1 + 1.7 * hash(i, 8)) * thin * on * (1 - 0.45 * u);
    if (w > 0.1 && long > 0.08) st.cast.put(`angler-pour-${i % 3}`, () => pourMesh(i % 3), place(l.x + Math.sin(a) * r, y - top, l.z + Math.cos(a) * r, i, w, long, w, st.m));
  }
  if (Math.floor(p * 5) !== Math.floor((p - dt) * 5)) {
    const a = p * 7;
    spray(st.fx, l.x + Math.sin(a) * 3.4, l.z + Math.cos(a) * 3.4, 4, 2.6 * thin + 0.4, 1.4, 1.8);
    if (Math.floor(p * 5) % 3 === 0) wakeRing(st.stage, l.x, l.z, 4, 5, 2.6);
  }
  if (p >= HOLD.snaps && p - dt < HOLD.snaps) {
    // (It hangs a moment by one pile, and turns over as it falls.)
    const y0 = SEA_Y + l.y, { x, z, yaw } = l;
    soundAt(st.stage, 'ship-break', l, { rate: 0.8, gain: 1.2 });
    splintersAt(st.fx, x + Math.sin(yaw) * 4.5, z + Math.cos(yaw) * 4.5, 10, y0 + 0.6);
    st.fx.play('angler-jetty', jettyMesh, 1.9, (u, m) => {
      const s = u * 1.9, dy = -0.4 * s - 2.4 * s * s;
      mulInto(m, fly(x, Math.max(SEA_Y - 0.5 - 0.5 * s, y0 + dy), z, yaw, 0, 0, 1, st.m2), mulInto(st.m, fly(0, 0, 4, 0, 1.1 * Math.min(1, s), 0.4 * s, 1, mat()), fly(0, 0, -4, 0, 0, 0, 1, mat())));
    });
  }
}

/** What is seen of it while it is under: the dark, and in it two eyes. */
function drawUnder(st: State, k: Readonly<Hold>, t: number): void {
  const p = k.pt;
  let r = 0, dark = 0, eyes = 0;
  if (k.phase === 'loom') [r, dark] = [8 + 16 * easeOut(clamp01(p / 3)), 0.8 * clamp01(p / 2) * clamp01((6.5 - p) / 2)];
  else if (k.phase === 'dark') [r, dark, eyes] = [17, 0.8 * clamp01((p - ANGLER.lit) / 1.2), 0.85 * clamp01((p - ANGLER.lit) / 1.2)];
  else if (k.phase === 'prowl') [r, dark] = [17, 0.75 * clamp01(p / 0.8)];
  else if (k.phase === 'hunt') [r, dark, eyes] = [15 + 5 * clamp01(p / 1.5), 0.5 + 0.4 * clamp01(p), clamp01((p - 0.5) / 0.4)];
  else if (k.phase === 'bite') [r, dark] = [20 - 3 * clamp01(p / k.signs), 0.95];
  else if (k.phase === 'sink' || k.phase === 'dying' || k.phase === 'leaving') [r, dark] = [17, 0.75 * clamp01(k.up / -14) * (k.phase === 'dying' ? clamp01(HOLD.dying - p) : 1)];
  // (Twice, the lesser over the greater: it is blackest at its middle.)
  if (dark > 0.02) for (const q of [1, 0.72]) st.cast.put('angler-under', shadeMesh, place(k.x, SEA_Y + 0.1, k.z, k.yaw + 0.05 * Math.sin(t), r * q, 1, r * 0.9 * q, st.m), dark);
  if (eyes > 0.02) {
    const ahead = 2, open = st.blink < 0.14 ? 0.06 : 1, s = Math.sin(k.yaw), c = Math.cos(k.yaw);
    for (const q of [1, -1]) {
      const x = k.x + c * 6.6 * q + s * ahead, z = k.z - s * 6.6 * q + c * ahead;
      // (An eye laid flat, looking up; narrowed, and turned in toward the other: it glares.)
      mulInto(st.m2, place(x, SEA_Y + 0.13, z, k.yaw - 0.3 * q, 3.1 * eyes, 0.03, 1.35 * eyes * open, st.m), fly(0, 0, 0, 0, Math.PI / 2, 0, 1, mat()));
      st.cast.put('angler-eye-red', () => eyeMesh(true), st.m2, k.phase === 'dark' ? 0.45 : 1);
    }
  }
}

/** The sea as it breaks the surface and as it goes under: heaped, thrown, and swells of it running out. */
function weigh(st: State, k: Readonly<Hold>, dt: number): void {
  const top = k.up + BROW * Math.cos(Math.min(1, Math.abs(k.pitch) * 0.4)), was = st.top, v = k.phase === 'bite' || k.phase === 'dark' ? 0 : k.v.up;
  st.top = top;
  st.heap?.draw({ x: k.x, z: k.z, top, v, wide: 19 }, dt);
  const through = (y: number): 1 | -1 | 0 => (was < y && top >= y ? 1 : was > y && top <= y ? -1 : 0);
  if (through(0) && Math.abs(top - was) < 6) {
    // (Its brow comes through, or goes: the sea thrown up all round it.)
    plunge(st.fx, st.stage, k.x, k.z, 2.2);
    for (let i = 0; i < 7; i++) splashAt(st.fx, st.stage, k.x + 11 * Math.sin(i * 0.9), k.z + 11 * Math.cos(i * 0.9), 1.6);
    st.heap?.swell(k.x, k.z, 1.5);
    shakeView(st.stage, 0.6);
  }
  if (through(9) === 1 || through(18) === 1) st.heap?.swell(k.x, k.z, 1.25, 12);
  if (through(8) === -1) st.heap?.swell(k.x, k.z, 1, 12);
  // White water boiling along its sides as long as it goes up or down through the surface.
  if (Math.abs(v) > 0.8 && top > 0.5 && k.up < HOLD.tall) {
    const n = Math.floor(k.t / 0.1) - Math.floor((k.t - dt) / 0.1);
    for (let i = 0; i < n; i++) {
      const a = st.beat++ * 2.4, r = 14 * Math.sqrt(Math.max(0.15, 1 - (k.up / 15) ** 2));
      spray(st.fx, k.x + Math.sin(a) * r, k.z + Math.cos(a) * r, 3, 3.6, 1.8, 2);
      if (st.beat % 6 === 0) wakeRing(st.stage, k.x + Math.sin(a) * r, k.z + Math.cos(a) * r, 2.5, 4, 2.4);
    }
  }
  if (k.phase === 'roar' && k.jaw > 0.3) {
    // (Its breath over the water before it.)
    const n = Math.floor(k.t / 0.07) - Math.floor((k.t - dt) / 0.07);
    for (let i = 0; i < n; i++) {
      const j = st.beat++, a = k.yaw + (hash(j, 1) - 0.5) * 1.5, r = 13 + 16 * hash(j, 2);
      spray(st.fx, k.x + Math.sin(a) * r, k.z + Math.cos(a) * r, 2, 2.4, 2.2, 1.4);
      if (j % 7 === 0) wakeRing(st.stage, k.x + Math.sin(a) * r, k.z + Math.cos(a) * r, 2, 5, 1.6);
    }
  }
}

function drawSigns(st: State, k: Readonly<AnglerNow>, t: number, dt: number): void {
  const { signs, fx } = st, p = k.pt;
  if (k.phase === 'bite' && k.ring) signs.ring(k.ring.x, k.ring.z, k.ring.yaw, k.ring.a, k.ring.b, clamp01(p / k.signs));
  else if ((k.phase === 'aimc' || k.phase === 'charge') && k.lane) {
    const l = k.lane, long = Math.hypot(l.x1 - l.x0, l.z1 - l.z0);
    signs.lane(l.x0, l.z0, l.x1, l.z1, ANGLER.wide, k.phase === 'aimc' ? clamp01(p / k.signs) : 1, k.phase === 'charge' ? clamp01((p * ANGLER.charge) / long) : 0, 12);
  }
  const every = (gap: number): number => Math.floor(k.t / gap) - Math.floor((k.t - dt) / gap);
  if (k.phase === 'suck' || (k.phase === 'rear' && p > HOLD.rear - 1.6)) {
    // The sea running in: streaks of foam from all before it, faster as they near.
    for (let i = every(0.11); i > 0; i--) {
      const n = st.beat++, a = k.yaw + (hash(n, 1) - 0.5) * 2 * ANGLER.cone * 0.85, r0 = 20 + 22 * hash(n, 2);
      fx.play('angler-streak', dropMesh, 1.3, (u, m) => {
        const r = r0 - (r0 - 19) * u * u, w = 0.7 + 1.1 * u;
        place(k.x + Math.sin(a) * r, SEA_Y + 0.06, k.z + Math.cos(a) * r, a, 0.09 * Math.sin(Math.PI * Math.min(1, u * 1.15)) + 0.01, 0.04, w, m);
      });
    }
  }
  if (k.phase === 'bite' || k.phase === 'hunt') for (let i = every(k.phase === 'bite' ? 0.06 : 0.2); i > 0; i--) {
    const n = st.beat++, a = n * 2.4, r = 9 * Math.sqrt(hash(n, 3)), x = k.x + Math.sin(a) * r, z = k.z + Math.cos(a) * r, big = 0.2 + 0.35 * hash(n, 4);
    fx.play('angler-streak', dropMesh, 0.7, (u, m) => {
      const s = big * (u < 0.7 ? easeOut(u / 0.7) : 1 - (u - 0.7) / 0.3) + 0.001;
      place(x, SEA_Y + 0.15 * u, z, 0, s, s * 0.7, s, m);
    });
  }
  if (k.phase === 'charge') for (let i = every(0.09); i > 0; i--) {
    const s = Math.sin(k.yaw), c = Math.cos(k.yaw);
    for (const q of [1, -1]) spray(fx, k.x + s * 9 + c * 11 * q, k.z + c * 9 - s * 11 * q, 3, 6, 2.6, 2.4);
  }
  if ((k.phase === 'swim' || k.phase === 'prowl' || k.phase === 'charge') && every(0.7) > 0) wakeRing(st.stage, k.x - Math.sin(k.yaw) * 8, k.z - Math.cos(k.yaw) * 8, 5, 5, 2.4);
  void t;
}

/** Its lamp, torn off: it falls on the sea, bobs and dies out, and goes under with its rock. */
function drawLoose(st: State, night: number, t: number, dt: number, eye: Vec3 | null): void {
  const o = st.loose;
  if (!o) return;
  o.t += dt;
  if (o.y > -0.4 || o.v > 0) {
    o.v -= 9 * dt;
    o.y += o.v * dt;
    if (o.y <= -0.4 && o.v < -2) {
      plunge(st.fx, st.stage, o.x, o.z, 1.1);
      o.v = 0;
      o.y = -0.4;
    }
  }
  const down = clamp01((o.t - 3.6) / 2.4);
  if (down >= 1) {
    o.bait.remove();
    st.loose = null;
    return;
  }
  o.bait.pose({ x: o.x, y: SEA_Y + o.y - 9 * down * down + 0.15 * Math.sin(t * 2), z: o.z, yaw: o.yaw + o.t * 0.2, tilt: 0.3 + 0.12 * Math.sin(t * 1.7) + 0.5 * down, roll: 0.2 * Math.sin(t * 1.3), lit: Math.max(0, 0.9 - 0.12 * o.t + 0.2 * Math.sin(t * 23) * (o.t > 2 ? 1 : 0)) * (1 - down) }, night, t, eye);
}

function drawBait(st: State, q: Readonly<Lying>, night: number, t: number, eye: Vec3 | null): void {
  const b = (st.bait ??= new Bait(st.stage));
  b.pose({ x: q.x, y: SEA_Y, z: q.z, yaw: q.yaw, tilt: 0, roll: 0, lit: 1, shape: q.shape, jetty: true }, night, t, eye, true);
  b.rest(q.x, SEA_Y, q.z, q.yaw);
}

/** Whether a ball falling at a point strikes it, and where a ray from the eye first meets it: its head's ball, its back, its lamp. */
function flesh(now: () => Readonly<AnglerNow> | null): [State['at'], State['ray']] {
  const balls = (): readonly (readonly [number, number, number, number])[] => {
    const k = now();
    if (!k || k.ending || inIntro(k)) return [];
    const s = Math.sin(k.yaw), c = Math.cos(k.yaw), y = SEA_Y + k.up, out: [number, number, number, number][] = [];
    if (k.up > -9) out.push([k.x + s * 1.5, y + 1, k.z + c * 1.5, 12.6], [k.x - s * 15, y, k.z - c * 15, 9.5]);
    if (k.lure.lit > 0.3) out.push([k.lure.x, SEA_Y + k.lure.y + 3.6, k.lure.z, 3.4]);
    return out;
  };
  return [
    (x, z) => balls().some((b) => b[1] + b[3] > SEA_Y && Math.hypot(x - b[0], z - b[2]) < b[3]),
    (ox, oy, oz, dx, dy, dz, far, out: FleshHit) => {
      const a = dx * dx + dy * dy + dz * dz;
      let best = far, found = false;
      for (const [cx, cy, cz, r] of balls()) {
        const wx = ox - cx, wy = oy - cy, wz = oz - cz, b = 2 * (wx * dx + wy * dy + wz * dz), c = wx * wx + wy * wy + wz * wz - r * r, disc = b * b - 4 * a * c;
        if (disc < 0) continue;
        const tt = (-b - Math.sqrt(disc)) / (2 * a), y = oy + dy * tt;
        if (tt <= 0 || tt >= best || y < SEA_Y) continue;
        [best, found] = [tt, true];
        [out.x, out.y, out.z, out.t] = [ox + dx * tt, y, oz + dz * tt, tt];
      }
      return found;
    },
  ];
}

function hideAll(st: State): void {
  if (!st.shown) return;
  st.shown = false;
  st.body?.hide();
  st.heap?.draw(null, 1);
  st.wet = 0;
  st.wasUp = -40;
}

export default defineSystem<State>({
  id: 'lights.fighting.angler',
  order: 46,
  create: (ctx) => {
    const { stage } = ctx;
    const st: State = {
      stage, fx: new Fx(stage), cast: new Cast(stage), signs: new Signs(stage, { strokes: 84, washes: 14, discs: 1 }), body: null, bait: null, heap: null, drinks: 0, heard: { phase: '', pt: 0 }, loose: null, fresh: new Fresh(), api: null, phase: '',
      blink: 3, wet: 0, wasUp: -40, beat: 0, top: -40, tell: 0, boss: -1, warned: new Set(), gloomy: false, last: null, shown: false, m: mat(), m2: mat(), offs: [], hurt: 0, sides: 0, at: () => false, ray: () => false,
    };
    [st.at, st.ray] = flesh(() => st.api?.now ?? null);
    st.offs.push(
      addFoeBar(stage, () => {
        const k = st.api?.now;
        if (!k || inIntro(k) || k.ending === 'fled' || (k.ending === 'won' && k.t - k.endAt > 1.1)) return null;
        return { id: 'angler', prefix: `angler-${k.n}-`, name: lines.line('angler.name'), x: k.x, z: k.z, parts: [{ id: 'angler', left: Math.max(0, k.of - k.taken), of: k.of, gone: false }], last: null, act: null };
      }),
      addTodos(stage, () => {
        const q = st.api?.bait, k = st.api?.now;
        if (q) st.last = q;
        // (It stands till the film has given her back the helm: struck through where she sees it.)
        const turned = st.api?.was === 'turned', held = turned && (!!q || (!!k && (inIntro(k) || (k.phase === 'stand' && k.pt < 4)))), l = st.last;
        if (l?.seen && (held || (q && !turned))) return [{ id: 'angler-bait', text: lines.line(`angler.bait-${l.shape}`), picture: l.shape === 'light' ? 'lighthouse' : l.shape === 'chest' ? 'chest' : 'sail', at: { x: l.x, z: l.z }, ends: () => (st.api?.was === 'turned' ? lines.line(`angler.no-${l.shape}`) : null) }];
        return k && !k.ending && !inIntro(k) ? [{ id: 'angler', text: lines.line('angler.mission'), picture: 'cannon', at: { x: k.x, z: k.z }, hint: lines.line('angler.hint'), lead: true }] : [];
      }),
      claimMark('angler', () => {
        const q = st.api?.bait;
        return q?.seen && q.shape === 'light' && st.api?.was !== 'turned' ? { id: 'angler-bait', x: q.x, z: q.z, lit: true, goal: false, great: false, name: lines.line('angler.at-light') } : null;
      }),
    );
    return st;
  },
  update(st, dt, signals) {
    const { stage } = st, empire = empireOf(stage), api = empire ? contentOf(empire, angler) : null;
    st.api = api;
    st.fx.step(dt);
    if (!empire || !api) return hideAll(st);
    const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
    if (lc && lc.angler !== api) lc.angler = api;
    const film = stagedAngler(stage), k = api.now, q = api.bait, voyage = seaOf(stage)?.voyage, night = 1 - signals.time.light, t = signals.time.seconds, view = appView(), cam = view?.getEyeCamera?.() as { eye: Vec3 } | null | undefined, eye = cam?.eye ?? null;
    if ((st.tell -= dt) <= 0) {
      st.tell = 1;
      api.tell(signals.time.light, [
        ...todosOf(stage).flatMap((r) => (r.at && !r.id.startsWith('angler') ? [r.at] : [])),
        ...(contentOf(empire, towers)?.all().map((p) => ({ x: p.x, z: p.z })) ?? []),
      ]);
    }
    if (!k && !q && !film && !st.loose && st.fx.count === 0 && st.boss === -1) {
      if (st.shown || st.bait) {
        hideAll(st);
        st.bait?.remove();
        st.bait = null;
        standSolid('angler-bait', null);
        st.cast.clear();
        st.signs.begin();
        st.signs.end();
      }
      if (st.gloomy) {
        setGloom(0, 'angler');
        douseLamps(0);
      }
      st.gloomy = false;
      claimFlesh(stage, null, null, 'angler');
      return;
    }
    st.cast.begin();
    st.signs.begin();
    if ((st.blink -= dt) < 0) st.blink = 2.2 + 3 * hash(Math.floor(t), 3);
    sayTold(st, api);
    st.boss = music(stage, k, api.was === 'turned' && !!q, st.boss);
    const her = voyage?.boat ?? { x: 0, z: 0 };
    // Its pieces, one a frame, long before they are wanted.
    if (!st.body && (k || film || (q && Math.hypot(q.x - her.x, q.z - her.z) < 95))) st.body = new AnglerBody(stage);
    if (st.body && !st.body.whole) {
      st.sides++;
      if (st.sides % 3 === 0 || k || film) st.body.make(!!film && !k);
      if (st.body.whole) {
        anglerMade(stage, true);
        for (const [key, mesh] of [['angler-drop', dropMesh], ['angler-streak', dropMesh], ['angler-jetty', jettyMesh]] as const) st.fx.warm(key, mesh);
        st.heap ??= new Heap(stage);
      }
    }
    if (q) {
      drawBait(st, q, night, t, eye);
      standSolid('angler-bait', { x: q.x, z: q.z, foot: SEA_Y, outline: ROCK });
    }
    else if (st.bait) {
      st.bait.remove();
      st.bait = null;
      standSolid('angler-bait', null);
    }
    const h: Readonly<Hold> | null = film?.k ?? k;
    // (By its own dark, as by night, its lamps are the bright things.)
    const black = Math.max(night, h ? clamp01(h.gloom * 1.15) : 0);
    if (h && st.body?.whole) {
      st.shown = true;
      drawBody(st, h, film?.shape ?? k?.shape ?? 'light', her, black, t, film?.dt ?? dt, eye);
      drawUnder(st, h, t);
      drawLift(st, h, t, film?.dt ?? dt);
      // (Out, but not yet lifted: the rock lies as it lay.)
      if (h.phase === 'out') st.body.bait.rest(h.lure.x, SEA_Y, h.lure.z, h.lure.yaw);
      heldSounds(stage, h, st.heard);
      if (h.phase !== st.phase) {
        st.phase = h.phase;
        if (h.phase === 'roar') {
          st.heap?.swell(h.x, h.z, 1.9, 12);
          shakeView(stage, 1.5);
        }
      }
      weigh(st, h, film?.dt ?? dt);
    } else hideAll(st);
    if (k && !film) {
      drawSigns(st, k, t, dt);
      claimFlesh(stage, st.at, st.ray, 'angler');
    } else {
      claimFlesh(stage, null, null, 'angler');
    }
    drawLoose(st, night, t, dt, eye);
    const dark = h ? h.gloom : 0;
    if (dark > 0 || st.gloomy) {
      setGloom(dark, 'angler', true, 0);
      // (Her lamps with it: they gutter, and are out.)
      douseLamps(clamp01((dark - 0.2) * 2.2 + (dark > 0.2 && dark < 0.6 ? 0.25 * Math.sin(t * 31) : 0)));
    }
    st.gloomy = dark > 0;
    st.signs.end();
    st.cast.end();
  },
  dispose(st) {
    for (const f of st.offs) f();
    st.body?.remove();
    st.bait?.remove();
    st.loose?.bait.remove();
    st.heap?.release();
    standSolid('angler-bait', null);
    st.cast.release();
    st.signs.release();
    st.fx.release();
    setGloom(0, 'angler');
    douseLamps(0);
    if (st.boss >= 0) music(st.stage, null, false, st.boss);
    claimFlesh(st.stage, null, null, 'angler');
  },
});
