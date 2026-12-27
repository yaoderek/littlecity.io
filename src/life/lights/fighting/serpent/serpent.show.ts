// The sea serpent as it is seen (Fighting 24), drawn from its rules (./serpent.rules.ts, ./body.ts) and nothing else: what is
// seen is what is hit.
//
//   its body     72 lengths laid from joint to joint along the way its head has come, all in one ink group, so it is one
//                smooth thing: jade scales over a cream belly, a coral crest swept back along it, a broad leaf at its tail's
//                end. It arches in and out of the sea; each place it breaks the water wears a collar of foam, and what lies
//                just under shows as a soft dark shape, so its whole length is always read.
//   its head     looks at her: eyes, then head. Its face says what it means: calm as it circles; its eyes narrowed, its
//                frills spread and its jaw opening as it takes aim; jaws wide as it comes; after a miss, panting, its
//                tongue out, its lids heavy and its head swaying (now!); smug after a hit; wincing at a ball.
//   its signs    drawn on the water, a warm wash filling as the time runs out inside the foe's red strokes (the kraken's):
//                the lunge's lane, the dive's round over its coiled shadow, the tail's fan. The coil's ring, with foam
//                chevrons pointing out through its gap.
//   words        few: its cry as it rises; one line the first time it makes each attack, and the first time its head is up;
//                its hoard; "New: Serpent figurehead". Its health bar (./serpent.bar.ts), and a Missions row.
//   sounds       the bank's (../../sound/hooks.ts): it surfaces, it dives; it warns as every sign begins (what to dodge is heard
//                as well as seen), and strikes; its low call as it first circles, at half its health and at its end. The boss's
//                music while it is up, fuller as it is hurt, its close when it is beaten.
//
// Cheap: per-instance matrices, nothing made a frame but on a hit or a told thing.

import { SEA_Y } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { empireOf } from '@/life/lights/empire';
import { Fx, splashAt, splintersAt } from '@/life/lights/sea/acts/gun.show';
import { seenOnScreen } from '@/life/lights/sea/eye';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { bossAt, soundAt } from '@/life/lights/sound/hooks';
import { addTodos } from '@/life/lights/todo';
import { appView } from '@/life/lights/view';
import { clamp01, easeInOut, easeOut } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { addFoeBar } from '../bar/bar';
import { claimFlesh, type FleshHit } from '../kraken/flesh';
import { strokeMesh } from '../kraken/kraken.meshes';
import { BODY, girth, halfGap, JOINTS } from './body';
import { stagedSerpent, type Face } from './acting';
import { barOfSerpent } from './serpent.bar';
import lines from './serpent.lines';
import { chevronMesh, chipMesh, collarMesh, crestAt, discMesh, dropMesh, eyeMesh, frillMesh, HEAD, headMesh, jawMesh, lengthMesh, lidMesh, shadowMesh, SLICE, sliceMesh, steps, tailMesh, underMesh, washMesh } from './serpent.meshes';
import { music, phaseSounds } from './serpent.sounds';
import serpent, { SERPENT, type Serpent, type SerpentNow, type SerpentTold } from './serpent.rules';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const N = BODY.joints;
const TAU = Math.PI * 2;
const SAY = 4;
/** Most of each: collars of foam, dark strips, strokes, washes, slices, chevrons. */
const CAP = { collars: 14, unders: 36, strokes: 90, washes: 40, slices: 13, chevrons: 3 } as const;
/** Heights over the sea: a dark strip, a wash, a stroke, a chevron, foam. */
const LIFT = { under: 0.02, wash: 0.035, stroke: 0.06, chevron: 0.07, foam: 0.03 } as const;
/** Its head is drawn this much bigger than its body's measure (its face is what is read). */
const HEAD_SIZE = 1.12;

/** Most its back turns round from one joint to the next (radians). */
const TWIST = 0.6;

const wrap = (a: number): number => a - TAU * Math.round(a / TAU);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const toward = (a: number, b: number, rate: number, dt: number): number => a + (b - a) * (1 - Math.exp(-rate * dt));

interface State {
  stage: LifeStage;
  fx: Fx;
  /** The serpent drawn (its count), or 0. */
  n: number;
  lengths: InstanceHandle[];
  tail: InstanceHandle | null;
  head: InstanceHandle | null;
  jaw: InstanceHandle | null;
  eyes: InstanceHandle[];
  lids: InstanceHandle[];
  frills: InstanceHandle[];
  collars: InstanceHandle[];
  unders: InstanceHandle[];
  strokes: InstanceHandle[];
  washes: InstanceHandle[];
  slices: InstanceHandle[];
  chevrons: InstanceHandle[];
  disc: InstanceHandle | null;
  shadow: InstanceHandle | null;
  face: Face;
  /** Its joints as drawn (its hits' shudder laid on), its side at each (unit, level). */
  p: Float64Array;
  side: Float64Array;
  /** Its head's frame. */
  headM: number[];
  m: number[];
  m2: number[];
  m3: number[];
  shown: boolean;
  seenTold: WeakSet<SerpentTold>;
  /** The first time its head was up has been said. */
  headSaid: boolean;
  /** Seconds till its next blink, since the last ring in its wake, and a bubble. */
  blink: number;
  wake: number;
  bubble: number;
  count: number;
  /** Which of its lengths were out of the water a frame ago (a splash where one goes in or comes out). */
  phase: string;
  /** What the boss's music was last told (its hits taken), −1: that it is gone. */
  boss: number;
  untodo: (() => void) | null;
  unbar: (() => void) | null;
  api: Serpent | null;
  later: { in: number; text: string; ui: string; life: number }[];
}

const hash = (a: number, b: number): number => {
  const x = Math.sin(a * 91.7 + b * 47.3) * 43758.5453;
  return x - Math.floor(x);
};

/** Its parts, made when it first rises (kept after: hidden while there is none). */
function parts(st: State): void {
  if (st.lengths.length) return;
  const s = st.stage;
  for (let i = 0; i < N; i++) {
    const [taper, crest] = steps(girth((i + 1) / N) / girth(i / N), i < 1 ? 0 : crestAt((i + 0.5) / N));
    st.lengths.push(s.spawnMesh(lengthMesh(taper, crest, i % 2), HIDDEN));
  }
  st.tail = s.spawnMesh(tailMesh(), HIDDEN);
  st.head = s.spawnMesh(headMesh(), HIDDEN);
  st.jaw = s.spawnMesh(jawMesh(), HIDDEN);
  for (const side of [1, -1] as const) {
    st.eyes.push(s.spawnMesh(eyeMesh(), HIDDEN));
    st.lids.push(s.spawnMesh(lidMesh(), HIDDEN));
    st.frills.push(s.spawnMesh(frillMesh(side), HIDDEN));
  }
  for (let i = 0; i < CAP.collars; i++) st.collars.push(s.spawnMesh(collarMesh(i % 3), HIDDEN));
  for (let i = 0; i < CAP.unders; i++) st.unders.push(s.spawnMesh(underMesh(), HIDDEN));
  st.disc = s.spawnMesh(discMesh(), HIDDEN);
  st.shadow = s.spawnMesh(shadowMesh(), HIDDEN);
}
const every = (st: State): InstanceHandle[] => [...st.lengths, ...st.eyes, ...st.lids, ...st.frills, ...st.collars, ...st.unders, ...st.strokes, ...st.washes, ...st.slices, ...st.chevrons, ...[st.tail, st.head, st.jaw, st.disc, st.shadow].filter((h) => h !== null)];

function hideAll(st: State): void {
  if (!st.shown) return;
  st.shown = false;
  for (const h of every(st)) h.setMatrix(HIDDEN);
}

/**
 * Writes the frame of a length of it from joint `j` (its tail end) to joint `i` (its head end): Z along it, X its side,
 * Y its back; `r` its radius.
 */
function lengthFrame(out: number[], p: Float64Array, side: Float64Array, i: number, j: number, r: number): void {
  const a = i * 3, b = j * 3;
  let zx = p[a]! - p[b]!, zy = p[a + 1]! - p[b + 1]!, zz = p[a + 2]! - p[b + 2]!;
  const len = Math.hypot(zx, zy, zz) || 1e-4;
  zx /= len;
  zy /= len;
  zz /= len;
  let xx = side[a]!, xy = side[a + 1]!, xz = side[a + 2]!;
  const dot = xx * zx + xy * zy + xz * zz;
  xx -= dot * zx;
  xy -= dot * zy;
  xz -= dot * zz;
  const xl = Math.hypot(xx, xy, xz) || 1;
  xx /= xl;
  xy /= xl;
  xz /= xl;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  out[0] = xx * r; out[1] = xy * r; out[2] = xz * r; out[3] = 0;
  out[4] = yx * r; out[5] = yy * r; out[6] = yz * r; out[7] = 0;
  out[8] = zx * len; out[9] = zy * len; out[10] = zz * len; out[11] = 0;
  out[12] = p[b]!; out[13] = p[b + 1]!; out[14] = p[b + 2]!; out[15] = 1;
}

/** Its joints in the world (heights over the sea made heights), a ball's shudder run along it, and its side at each. */
function layJoints(st: State, k: Readonly<SerpentNow>): void {
  const p = st.p, q = k.joints, side = st.side;
  const since = k.t - k.hitAt, on = Math.max(0, k.hitOn);
  for (let i = 0; i < JOINTS; i++) {
    const a = i * 3;
    p[a] = q[a]!;
    p[a + 1] = SEA_Y + q[a + 1]!;
    p[a + 2] = q[a + 2]!;
  }
  // Its side: level, square to the way it lies there, its back always up (where it stands upright, the last one's kept;
  // where it doubles back on itself, it turns over a few lengths, never all in one).
  let was = k.yaw;
  for (let i = 0; i < JOINTS; i++) {
    const a = Math.max(0, i - 1) * 3, b = Math.min(JOINTS - 1, i + 1) * 3;
    const dx = p[a]! - p[b]!, dz = p[a + 2]! - p[b + 2]!, d = Math.hypot(dx, dz);
    if (d > 0.12) {
      const off = wrap(Math.atan2(dx, dz) - was) * Math.min(1, d * 1.4);
      was += Math.max(-TWIST, Math.min(TWIST, off));
    }
    side[i * 3] = Math.cos(was);
    side[i * 3 + 1] = 0;
    side[i * 3 + 2] = -Math.sin(was);
  }
  if (since >= 0 && since < 0.9) {
    for (let i = 0; i < JOINTS; i++) {
      // (A shudder that runs out both ways from where it was struck.)
      const far = Math.abs(i - on) * 0.5 * k.size, t = since - far / 16;
      if (t <= 0 || t > 0.55) continue;
      const w = 0.2 * k.size * Math.sin((t / 0.55) * TAU) * (1 - t / 0.55) * Math.exp(-far / 7);
      p[i * 3] = p[i * 3]! + side[i * 3]! * w;
      p[i * 3 + 2] = p[i * 3 + 2]! + side[i * 3 + 2]! * w;
    }
  }
}

/** Its body's lengths, its tail, the foam where it breaks the water, and the dark of it under. */
function drawBody(st: State, k: Readonly<SerpentNow>, t: number): void {
  const p = st.p, z = k.size;
  for (let i = 0; i < N; i++) {
    const r = girth(i / N) * z;
    const y0 = p[i * 3 + 1]!, y1 = p[i * 3 + 4]!;
    if (Math.max(y0, y1) + r * (1 + crestAt(i / N)) < SEA_Y - 0.05) {
      st.lengths[i]!.setMatrix(HIDDEN);
      continue;
    }
    // (It breathes: a slow swelling that runs down it.)
    lengthFrame(st.m, p, st.side, i, i + 1, r * (1 + 0.022 * Math.sin(t * 1.9 - i * 0.22)));
    st.lengths[i]!.setMatrix(st.m);
  }
  const e = N * 3;
  if (p[e + 1]! < SEA_Y - 0.4 * z) st.tail!.setMatrix(HIDDEN);
  else {
    lengthFrame(st.m, p, st.side, N - 1, N, 1);
    // (Its leaf keeps its own size.)
    const l = Math.hypot(st.m[8]!, st.m[9]!, st.m[10]!) || 1, s = z * 1.15;
    for (let q = 0; q < 3; q++) {
      st.m[q] = st.m[q]! * s;
      st.m[4 + q] = st.m[4 + q]! * s;
      st.m[8 + q] = (st.m[8 + q]! / l) * s;
    }
    st.tail!.setMatrix(st.m);
  }
  // Foam: where its middle line goes through the water.
  let c = 0;
  for (let i = 0; i < N && c < CAP.collars; i++) {
    const a = i * 3, y0 = p[a + 1]! - SEA_Y, y1 = p[a + 4]! - SEA_Y;
    if (y0 > 0 === y1 > 0) continue;
    const u = y0 / (y0 - y1), dx = p[a + 3]! - p[a]!, dz = p[a + 5]! - p[a + 2]!, flat = Math.hypot(dx, dz), steep = Math.abs(y1 - y0) / (Math.hypot(flat, y1 - y0) || 1);
    const r = girth((i + u) / N) * z, s = 1 + 0.05 * Math.sin(t * 2.6 + i);
    st.collars[c++]!.setMatrix(place(p[a]! + dx * u, SEA_Y + LIFT.foam, p[a + 2]! + dz * u, Math.atan2(dx, dz), r * 0.95 * s, 1, r * Math.min(2, 0.95 / Math.max(0.42, steep)) * s, st.m));
  }
  for (; c < CAP.collars; c++) st.collars[c]!.setMatrix(HIDDEN);
  // The dark of it under the water, two joints to a strip.
  let n = 0;
  for (let i = 0; i + 2 <= N && n < CAP.unders; i += 2) {
    const a = i * 3, b = a + 6, deep = SEA_Y - (p[a + 1]! + p[b + 1]!) / 2, r = girth((i + 1) / N) * z;
    if (deep < r * 0.35 || deep > 3) continue;
    const dx = p[a]! - p[b]!, dz = p[a + 2]! - p[b + 2]!, d = Math.hypot(dx, dz);
    if (d < 0.05) continue;
    const h = st.unders[n++]!;
    h.setMatrix(place(p[b]!, SEA_Y + LIFT.under, p[b + 2]!, Math.atan2(dx, dz), r * (1.05 - deep * 0.1), 1, d, st.m));
    h.setParams(0.34 * clamp01((deep - r * 0.35) / 0.5) * (1 - deep / 3));
  }
  for (; n < CAP.unders; n++) st.unders[n]!.setMatrix(HIDDEN);
}

/** What its face means now. */
function mood(st: State, k: Readonly<SerpentNow>, t: number): Face {
  const p = k.pt, f: Face = { jaw: 0.06, frill: 0.3, lids: 0.86, turn: 1, nod: 0, tilt: 0, eyeX: 0, eyeY: 0 };
  switch (k.phase) {
    case 'rise':
      f.jaw = p > 0.5 && p < 2 ? 0.85 : 0.1;
      f.frill = p < 2.2 ? 1 : 0.3;
      f.nod = p < 1.6 ? 0.35 : 0;
      break;
    case 'aim': {
      const e = clamp01(p / k.signs);
      f.jaw = 0.1 + 0.4 * e;
      f.frill = easeOut(clamp01(e * 2));
      f.lids = 0.8;
      f.nod = -0.12;
      f.tilt = 0.02 * Math.sin(t * 27) * e;
      break;
    }
    case 'lunge':
      f.jaw = 1;
      f.frill = 0.15;
      f.lids = 0.6;
      f.turn = 0;
      break;
    case 'ring':
    case 'round':
      f.frill = 0.1;
      f.lids = 0.8;
      f.turn = 0.5;
      break;
    case 'draw':
    case 'shut':
      f.jaw = 0.25;
      f.frill = 0.7;
      f.lids = 0.8;
      break;
    case 'hold': {
      const till = (k.coiling?.next ?? 99) - p;
      f.jaw = till < 1 ? 0.6 : 0.2;
      f.frill = till < 1 ? 1 : 0.6;
      f.lids = till < 1 ? 0.55 : 0.85;
      f.tilt = 0.12 * Math.sin(t * 0.9);
      break;
    }
    case 'burst':
      f.jaw = 1;
      f.frill = 1;
      f.nod = 0.5;
      break;
    case 'tail':
    case 'sweep':
      f.jaw = 0.12;
      f.frill = 0.8;
      f.lids = 0.75;
      f.tilt = 0.14;
      break;
    case 'up':
      if (k.struck) {
        // Pleased with itself.
        f.jaw = 0.14;
        f.lids = 0.62;
        f.tilt = 0.16 * k.dir;
        f.nod = 0.12;
      } else {
        // Spent: panting, its lids heavy, its head swaying.
        f.jaw = 0.5 + 0.13 * Math.sin(t * 6.4);
        f.frill = 0.06;
        f.lids = 0.5;
        f.nod = -0.1 + 0.07 * Math.sin(t * 6.4 + 0.6);
        f.tilt = 0.2 * Math.sin(t * 1.7);
      }
      break;
    case 'dying':
      f.jaw = p < 1.4 ? 0.7 : 0.35;
      f.frill = p < 1 ? 0.6 : 0;
      f.lids = p < 0.9 ? 0.7 : 0;
      f.nod = p < 1.2 ? 0.35 : -0.35;
      f.tilt = 0.55 * easeInOut(clamp01((p - 0.7) / 1.6));
      f.turn = 0;
      break;
    case 'leaving':
      f.turn = 0;
      break;
    default:
      break;
  }
  const hurt = k.t - k.hitAt;
  if (hurt >= 0 && hurt < 0.4 && k.phase !== 'dying') {
    f.lids = 0;
    f.jaw = Math.max(f.jaw, 0.45);
    f.tilt += (k.hitOn < 0 ? 0.35 : 0.12) * k.dir;
  }
  if (st.blink < 0.13) f.lids = 0;
  return f;
}

function drawHead(st: State, k: Readonly<SerpentNow>, her: { x: number; z: number }, t: number, dt: number, act: Face | null = null): void {
  const f = st.face, p = st.p, z = k.size * HEAD_SIZE;
  st.blink -= dt;
  if (st.blink < 0) st.blink = 2.4 + hash(k.n, Math.floor(t)) * 3.2;
  const w = act ?? mood(st, k, t);
  const quick = k.phase === 'lunge' || k.phase === 'burst' ? 16 : 9;
  f.jaw = toward(f.jaw, w.jaw, quick, dt);
  f.frill = toward(f.frill, w.frill, 7, dt);
  f.lids = toward(f.lids, w.lids, 20, dt);
  f.tilt = toward(f.tilt, w.tilt, 8, dt);
  const parts = [st.head!, st.jaw!, ...st.eyes, ...st.lids, ...st.frills];
  if (p[1]! < SEA_Y - 0.95 * z) {
    for (const h of parts) h.setMatrix(HIDDEN);
    return;
  }
  // The way its neck carries it, over its first joints; its head turned from that toward her as far as a neck goes.
  const dx = p[0]! - p[9]!, dy = p[1]! - p[10]!, dz = p[2]! - p[11]!, flat = Math.hypot(dx, dz);
  const neck = Math.atan2(dy, Math.max(0.2, flat));
  const yaw0 = k.yaw, up = clamp01((p[1]! - SEA_Y) / (1.6 * z));
  const hx = her.x - p[0]!, hz = her.z - p[2]!, away = Math.hypot(hx, hz) || 1;
  const to = wrap(Math.atan2(hx, hz) - yaw0);
  f.turn = toward(f.turn, Math.max(-1.15, Math.min(1.15, to)) * w.turn * (Math.abs(to) > 2.5 ? 0.5 : 1), 5, dt);
  // (High over the water it looks down at her; low, it lies along its neck.)
  const down = -Math.atan2(p[1]! - SEA_Y - 0.9, away) * 0.8;
  const pitch = (act ? 0 : k.phase === 'burst' || (k.phase === 'rise' && k.pt < 1.7) ? 0.75 : lerp(Math.max(-0.75, Math.min(0.6, neck * 0.85)), down, up)) + w.nod;
  f.nod = toward(f.nod, pitch, k.phase === 'burst' ? 14 : 7, dt);
  const yaw = yaw0 + f.turn;
  fly(p[0]!, p[1]!, p[2]!, yaw, f.nod, f.tilt, z, st.headM);
  st.head!.setMatrix(st.headM);
  mulInto(st.m2, st.headM, fly(0, HEAD.jaw.y, HEAD.jaw.z, 0, -0.62 * f.jaw, 0, 1, st.m));
  st.jaw!.setMatrix(st.m2);
  // Its eyes: on her.
  const look = wrap(Math.atan2(hx, hz) - yaw), gaze = k.ending ? 0 : 1;
  f.eyeX = toward(f.eyeX, Math.max(-0.55, Math.min(0.55, look)) * gaze, 10, dt);
  f.eyeY = toward(f.eyeY, Math.max(-0.35, Math.min(0.3, -Math.atan2(p[1]! - SEA_Y - 0.8, away) - f.nod)) * gaze, 10, dt);
  const e = HEAD.eye;
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? 1 : -1;
    fly(s * e.x, e.y, e.z, s * e.out + f.eyeX * 0.75, e.up + f.eyeY, 0, 1, st.m);
    mulInto(st.m2, st.headM, st.m);
    st.eyes[i]!.setMatrix(st.m2);
    // Its lid, turned back over the ball as far as it is open; low toward its snout, it frowns.
    fly(s * e.x, e.y, e.z, s * e.out, e.up + 2.35 * f.lids - 0.1, s * 0.3 * (1 - f.lids), 1, st.m);
    mulInto(st.m2, st.headM, st.m);
    st.lids[i]!.setMatrix(st.m2);
    // Its frill: folded back along its neck, or spread.
    const spread = f.frill, back = 1.32 - 1.08 * spread + 0.05 * Math.sin(t * 2.3 + i);
    place(s * HEAD.frill.x, HEAD.frill.y, HEAD.frill.z, s * back, 0.72 + 0.28 * spread, 0.62 + 0.38 * spread, 1, st.m);
    mulInto(st.m2, st.headM, st.m);
    st.frills[i]!.setMatrix(st.m2);
  }
}

// ── its signs ──

const nth = (st: State, list: InstanceHandle[], i: number, cap: number, mesh: () => ReturnType<typeof strokeMesh>): InstanceHandle | null => (i >= cap ? null : (list[i] ??= st.stage.spawnMesh(mesh(), HIDDEN)));

function stroke(st: State, i: number, x0: number, z0: number, x1: number, z1: number): number {
  const h = nth(st, st.strokes, i, CAP.strokes, strokeMesh);
  if (!h) return i;
  const dx = x1 - x0, dz = z1 - z0;
  h.setMatrix(place((x0 + x1) / 2, SEA_Y + LIFT.stroke, (z0 + z1) / 2, Math.atan2(-dz, dx), Math.hypot(dx, dz), 1, 2, st.m));
  return i + 1;
}
/** An arc of `n` strokes about (x, z) from angle `a` to `b`, `r` out. */
function arc(st: State, i: number, x: number, z: number, r: number, a: number, b: number, n: number, dash = 1.04): number {
  for (let j = 0; j < n; j++) {
    const a0 = a + ((b - a) * j) / n, a1 = a + ((b - a) * (j + dash)) / n;
    i = stroke(st, i, x + Math.sin(a0) * r, z + Math.cos(a0) * r, x + Math.sin(a1) * r, z + Math.cos(a1) * r);
  }
  return i;
}
/** A piece of the warm wash from (x0, z0) to (x1, z1), `wide` across. */
function wash(st: State, i: number, x0: number, z0: number, x1: number, z1: number, wide: number, a: number): number {
  const h = nth(st, st.washes, i, CAP.washes, washMesh);
  if (!h) return i;
  const dx = x1 - x0, dz = z1 - z0;
  h.setMatrix(place(x0, SEA_Y + LIFT.wash, z0, Math.atan2(dx, dz), wide, 1, Math.hypot(dx, dz), st.m));
  h.setParams(a);
  return i + 1;
}
/** How strong the wash is at `u` (0 to 1) of what it covers, `e` (0 to 1) of the sign gone: it fills as the time runs out. */
const fill = (u: number, e: number): number => 0.4 * clamp01(e * 6) + 0.45 * clamp01((e - u) * 7 + 0.5);

function drawSigns(st: State, k: Readonly<SerpentNow>, her: { x: number; z: number }, t: number): void {
  let i = 0, w = 0, s = 0, c = 0, disc = false, shade = false;
  const z = k.size, p = k.pt;
  if ((k.phase === 'aim' || k.phase === 'lunge') && k.lane) {
    const l = k.lane, dx = l.x1 - l.x0, dz = l.z1 - l.z0, d = Math.hypot(dx, dz) || 1, wide = SERPENT.width * z;
    const sx = (dz / d) * wide, sz = (-dx / d) * wide;
    const e = k.phase === 'lunge' ? 1 : clamp01(p / k.signs), drawn = easeOut(clamp01(e * 2.6));
    const gone = k.phase === 'lunge' ? clamp01((SERPENT.lungeAt * p) / d) : 0;
    const n = 16;
    for (let j = 0; j < n; j++) {
      const u0 = j / n, u1 = (j + 1) / n;
      if (u0 >= drawn || u1 < gone) continue;
      w = wash(st, w, l.x0 + dx * u0, l.z0 + dz * u0, l.x0 + dx * u1, l.z0 + dz * u1, wide * 2, fill(u0, e));
      for (const side of [-1, 1]) i = stroke(st, i, l.x0 + dx * u0 + sx * side, l.z0 + dz * u0 + sz * side, l.x0 + dx * (u0 + 0.045) + sx * side, l.z0 + dz * (u0 + 0.045) + sz * side);
    }
    if (drawn >= 1) i = arc(st, i, l.x1, l.z1, wide, Math.atan2(dx, dz) - Math.PI / 2, Math.atan2(dx, dz) + Math.PI / 2, 9);
  } else if ((k.phase === 'ring' || k.phase === 'round' || k.phase === 'draw') && k.coiling) {
    const q = k.coiling, r = k.coil?.r ?? q.r0, half = Math.max(0, halfGap(BODY.long * z, r));
    const e = k.phase === 'ring' ? easeOut(clamp01((p / k.signs) * 1.8)) : 1;
    // The ring it will lie on, from the gap's edge round, the way it swims; what its body lies on already is not drawn.
    const from = q.gap + q.dir * half, all = (TAU - 2 * half) * q.dir;
    const laid = k.phase === 'round' ? clamp01(k.pt / (SERPENT.round * 1.0)) : k.phase === 'draw' ? 1 : 0;
    const n = 40;
    for (let j = 0; j < n; j++) {
      const u = j / n;
      if (u > e || u < laid) continue;
      const a0 = from + all * u, a1 = from + (all * (j + 1)) / n;
      const x0 = q.x + Math.sin(a0) * r, z0 = q.z + Math.cos(a0) * r, x1 = q.x + Math.sin(a1) * r, z1 = q.z + Math.cos(a1) * r;
      w = wash(st, w, x0, z0, x1, z1, 1.3 * z, 0.78);
      for (const o of [-0.65, 0.65]) i = arc(st, i, q.x, q.z, r + o * z, a0, lerp(a0, a1, 0.62), 1, 1);
    }
    // The way out: foam chevrons through the gap, setting out one after another.
    const room = half * r;
    if (room > 1.1 && e > 0.3) {
      const gx = Math.sin(q.gap), gz = Math.cos(q.gap), big = Math.min(1.15, room * 0.42);
      for (let j = 0; j < CAP.chevrons; j++) {
        const h = nth(st, st.chevrons, c, CAP.chevrons, chevronMesh);
        if (!h) break;
        const on = (t * 0.7 + j / CAP.chevrons) % 1, out = r - 2.6 + on * 5.2, s0 = big * Math.sin(on * Math.PI) ** 0.5;
        h.setMatrix(place(q.x + gx * out, SEA_Y + LIFT.chevron, q.z + gz * out, q.gap, s0, 1, s0, st.m));
        c++;
      }
    }
  } else if ((k.phase === 'shadow' || k.phase === 'mark' || (k.phase === 'dive' && p > 0.6)) && k.shade) {
    const sh = k.shade, e = k.phase === 'mark' ? clamp01(p / k.signs) : 0;
    const come = k.phase === 'dive' ? clamp01((p - 0.6) / 0.5) * 0.4 : k.phase === 'shadow' ? 0.4 + 0.6 * clamp01(p / 0.8) : 1;
    // Its shadow, coiled, growing as it comes up.
    const big = (k.phase === 'mark' ? 2.3 - 0.4 * e : 2.3) * z * (0.75 + 0.25 * come);
    st.shadow!.setMatrix(place(sh.x, SEA_Y + LIFT.under + 0.004, sh.z, -t * (1.1 + 2.2 * e), big, 1, big, st.m));
    st.shadow!.setParams(0.62 * come + 0.22 * e);
    shade = true;
    if (k.phase === 'mark') {
      const r = SERPENT.burstR * z;
      st.disc!.setMatrix(place(sh.x, SEA_Y + LIFT.wash, sh.z, 0, r * easeOut(clamp01(e * 4)), 1, r * easeOut(clamp01(e * 4)), st.m));
      st.disc!.setParams(0.3 + 0.45 * e);
      disc = true;
      i = arc(st, i, sh.x, sh.z, r, 0, TAU * easeOut(clamp01(e * 3)), 24);
      // Two rings draw in on it from wide of her hull, the second as the first arrives: when the last one closes, up it comes.
      for (let j = 0; j < 2; j++) {
        const on = clamp01(e * 2 - j);
        if (on <= 0 || on >= 1) continue;
        i = arc(st, i, sh.x, sh.z, lerp(4.6 * z, r, on), t * 0.25, t * 0.25 + TAU, 24, 0.55);
      }
    }
  } else if ((k.phase === 'tail' || k.phase === 'sweep') && k.sweeping) {
    const q = k.sweeping, reach = SERPENT.tailReach * z, e = k.phase === 'sweep' ? 1 : clamp01(p / k.signs);
    const drawn = easeOut(clamp01(e * 2.2)), span = q.to - q.from, n = Math.max(1, Math.round(Math.abs(span) / SLICE));
    for (let j = 0; j < n && j < CAP.slices; j++) {
      const u = j / n;
      if (u > drawn) break;
      const h = nth(st, st.slices, s, CAP.slices, sliceMesh);
      if (!h) break;
      const wide = Math.abs(span) / n / SLICE;
      const m = place(q.x, SEA_Y + LIFT.wash, q.z, q.from + (span * (j + 0.5)) / n, reach * wide, 1, reach, st.m);
      h.setMatrix(m);
      h.setParams(fill(u, e));
      s++;
    }
    i = arc(st, i, q.x, q.z, reach, q.from, q.from + span * drawn, 22);
    i = stroke(st, i, q.x + Math.sin(q.from) * 0.9, q.z + Math.cos(q.from) * 0.9, q.x + Math.sin(q.from) * reach, q.z + Math.cos(q.from) * reach);
    if (drawn >= 0.99) i = stroke(st, i, q.x + Math.sin(q.to) * 0.9, q.z + Math.cos(q.to) * 0.9, q.x + Math.sin(q.to) * reach, q.z + Math.cos(q.to) * reach);
  }
  void her;
  for (; i < st.strokes.length; i++) st.strokes[i]!.setMatrix(HIDDEN);
  for (; w < st.washes.length; w++) st.washes[w]!.setMatrix(HIDDEN);
  for (; s < st.slices.length; s++) st.slices[s]!.setMatrix(HIDDEN);
  for (; c < st.chevrons.length; c++) st.chevrons[c]!.setMatrix(HIDDEN);
  if (!disc) st.disc!.setMatrix(HIDDEN);
  if (!shade) st.shadow!.setMatrix(HIDDEN);
}

// ── the water, and what flies ──

/** Drops of the sea thrown up and out from (x, z), falling back in. */
function spray(st: State, x: number, z: number, n: number, high: number, wide: number, chips = 0, y = SEA_Y): void {
  for (let i = 0; i < n + chips; i++) {
    const a = (i / (n + chips)) * TAU + x * 3 + i, sp = wide * (0.55 + 0.45 * hash(i, x)), up = high * (0.6 + 0.4 * hash(z, i)), chip = i >= n;
    const r = chip ? 0.13 + 0.05 * hash(i, 5) : 0.045 + 0.075 * hash(i, 2), life = (2 * up) / 9.8 + Math.sqrt(Math.max(0, (2 * (y - SEA_Y)) / 9.8));
    st.fx.play(chip ? 'serpent-chip' : 'serpent-drop', chip ? chipMesh : dropMesh, Math.max(0.4, life), (u, m) => {
      const s = u * Math.max(0.4, life);
      place(x + Math.cos(a) * sp * s, Math.max(SEA_Y - 0.2, y + up * s - 4.9 * s * s), z + Math.sin(a) * sp * s, chip ? s * 9 + i : 0, r, chip ? r : r * 1.15, r, m);
    });
  }
}

function drawWater(st: State, k: Readonly<SerpentNow>, dt: number): void {
  const p = st.p, moving = k.v > 1.5 && k.sunk < 0.3;
  st.wake += dt * (0.5 + k.v * 0.22);
  if (moving && st.wake > 0.55) {
    st.wake = 0;
    wakeRing(st.stage, k.x - Math.sin(k.yaw) * 0.6, k.z - Math.cos(k.yaw) * 0.6, 0.6 * k.size, 2.9, 1.5);
  }
  // Bubbles over its shadow, thicker as it comes up.
  const sh = k.shade;
  if (sh && (k.phase === 'shadow' || k.phase === 'mark')) {
    st.bubble += dt;
    const gap = k.phase === 'mark' ? 0.05 : 0.16;
    while (st.bubble > gap) {
      st.bubble -= gap;
      const n = st.count++, a = n * 2.39996, r = 1.5 * k.size * Math.sqrt((n * 0.618034) % 1), x = sh.x + Math.cos(a) * r, z = sh.z + Math.sin(a) * r, size = 0.07 + (n % 4) * 0.03;
      st.fx.play('serpent-drop', dropMesh, 0.7, (u, m) => {
        const s = u < 0.7 ? easeOut(u / 0.7) : 1 - (u - 0.7) / 0.3;
        place(x, SEA_Y + u * 0.14, z, 0, size * s, size * s * 0.8, size * s, m);
      });
    }
  } else st.bubble = 0;
  // Along its lunge the sea is thrown up both sides of it.
  if (k.phase === 'lunge' || (k.phase === 'sweep' && k.tail)) {
    const was = Math.floor((k.pt - dt) * 16), is = Math.floor(k.pt * 16);
    if (was !== is) {
      if (k.phase === 'lunge') spray(st, k.x, k.z, 5, 3.2, 1.5);
      else spray(st, p[N * 3 - 9]!, p[N * 3 - 7]!, 4, 2.6, 1.2);
    }
  }
}

/** The helm's caption (the top line), else the sea's said line. `steer`: a word to the hand at the helm: with nobody there (her crew fight on by themselves, Fighting 32) nothing is said. */
function caption(st: State, text: string, steer = false): void {
  if (steer && !seaOf(st.stage)?.voyage.helm) return;
  const helm = (globalThis as { __lc?: { sea?: { helm?: { announce?(t: string): void } } } }).__lc?.sea?.helm;
  if (seaOf(st.stage)?.voyage.helm && helm?.announce) helm.announce(text);
  else sayAtSea({ ui: 'serpent', text, x: 0, y: 0, z: 0, life: SAY }, st.stage);
}

function sayTold(st: State, api: Serpent, k: Readonly<SerpentNow> | null): void {
  for (const tl of api.told) {
    if (st.seenTold.has(tl)) continue;
    st.seenTold.add(tl);
    const big = k?.size ?? 1;
    switch (tl.what) {
      case 'up':
        soundAt(st.stage, 'serpent-up', tl);
        caption(st, lines.line('serpent.up'));
        splashAt(st.fx, st.stage, tl.x, tl.z, 2);
        spray(st, tl.x, tl.z, 14, 6, 1.7);
        wakeRing(st.stage, tl.x, tl.z, 1.4, 4, 2.4);
        break;
      case 'sign':
        if (tl.first && tl.attack) caption(st, lines.line(`serpent.${tl.attack}`), true);
        break;
      case 'miss':
        if (!st.headSaid && api.won === 0) {
          st.headSaid = true;
          caption(st, lines.line('serpent.head'), true);
        }
        wakeRing(st.stage, tl.x, tl.z, 1, 3.4, 2);
        break;
      case 'bite':
        splintersAt(st.fx, tl.x, tl.z, 9, SEA_Y + 0.6);
        splashAt(st.fx, st.stage, tl.x, tl.z, 1.3);
        wakeRing(st.stage, tl.x, tl.z, 1.2, 3.4, 2.4);
        break;
      case 'caught':
        caption(st, lines.line('serpent.caught'), true);
        break;
      case 'half':
        soundAt(st.stage, 'serpent-call', tl);
        break;
      case 'squeeze':
        soundAt(st.stage, 'serpent-strike', tl, { gain: 0.7 });
        splintersAt(st.fx, tl.x, tl.z, 7, SEA_Y + 0.7);
        break;
      case 'loose':
        spray(st, tl.x, tl.z, 8, 3.4, 1.8);
        break;
      case 'burst':
        splashAt(st.fx, st.stage, tl.x, tl.z, 2.2);
        spray(st, tl.x, tl.z, 18, 7.2, 2);
        wakeRing(st.stage, tl.x, tl.z, 1.4 * big, 3.6, 2.4);
        break;
      case 'swept':
        wakeRing(st.stage, tl.x, tl.z, 2.4, 3, 2);
        break;
      case 'hit': {
        const j = k && k.hitOn > 0 ? k.hitOn * 3 : 0;
        const y = k ? SEA_Y + Math.max(0.3, k.joints[j + 1]! + 0.3) : SEA_Y + 0.6;
        spray(st, tl.x, tl.z, tl.head ? 8 : 5, 3.1, 1.7, tl.head ? 7 : 4, y);
        break;
      }
      case 'won':
        // (Its last call, low; then the sea closes over it.)
        soundAt(st.stage, 'serpent-call', tl, { rate: 0.78 });
        soundAt(st.stage, 'serpent-dive', tl, { wait: 1.7 });
        caption(st, lines.line('serpent.won'));
        spray(st, tl.x, tl.z, 10, 4.2, 2, 8, SEA_Y + 2);
        break;
      case 'scale':
        st.later.push({ in: 2.2, text: lines.line('serpent.scale'), ui: 'serpent-scale', life: 7 });
        break;
      case 'fled':
        sayAtSea({ ui: 'serpent', text: lines.line('serpent.fled'), x: 0, y: 0, z: 0, life: SAY }, st.stage);
        break;
      default:
        break;
    }
  }
}

/** Splashes where it goes under for good, or slaps down. */
function onPhase(st: State, k: Readonly<SerpentNow>): void {
  if (k.phase === st.phase) return;
  const was = st.phase;
  st.phase = k.phase;
  phaseSounds(st.stage, k, was);
  if (k.phase === 'dive' || k.phase === 'leaving') spray(st, k.x, k.z, 8, 3.4, 1.4);
  if (was === 'aim' && k.phase === 'lunge') spray(st, k.x, k.z, 10, 4, 1.8);
  if (k.phase === 'tail' && k.sweeping) {
    splashAt(st.fx, st.stage, k.sweeping.x, k.sweeping.z, 1.2);
    wakeRing(st.stage, k.sweeping.x, k.sweeping.z, 0.8, 3.2, 1.8);
  }
}

/** A new one: its face at rest. */
function rest(st: State, k: Readonly<SerpentNow>): void {
  st.n = k.n;
  st.phase = '';
  Object.assign(st.face, { jaw: 0, frill: 0.3, lids: 1, turn: 0, nod: 0, tilt: 0, eyeX: 0, eyeY: 0 });
}

export default defineSystem<State>({
  id: 'lights.fighting.serpent',
  order: 46,
  create: (ctx) => {
    const st: State = {
      stage: ctx.stage, fx: new Fx(ctx.stage), n: 0,
      lengths: [], tail: null, head: null, jaw: null, eyes: [], lids: [], frills: [], collars: [], unders: [], strokes: [], washes: [], slices: [], chevrons: [], disc: null, shadow: null,
      face: { jaw: 0, frill: 0, lids: 1, turn: 0, nod: 0, tilt: 0, eyeX: 0, eyeY: 0 },
      p: new Float64Array(JOINTS * 3), side: new Float64Array(JOINTS * 3),
      headM: new Array<number>(16).fill(0), m: new Array<number>(16).fill(0), m2: new Array<number>(16).fill(0), m3: new Array<number>(16).fill(0),
      shown: false, seenTold: new WeakSet(), headSaid: false, blink: 2, wake: 0, bubble: 0, count: 0, phase: '', boss: -1,
      untodo: null, unbar: null, api: null, later: [],
    };
    st.unbar = addFoeBar(ctx.stage, () => barOfSerpent(st.api?.now ?? null, lines.line('serpent.name')));
    return st;
  },
  update(st, dt, signals) {
    const empire = empireOf(st.stage);
    const api = empire ? contentOf(empire, serpent) : null;
    st.api = api;
    st.fx.step(dt);
    if (st.later.length) {
      for (const l of st.later) l.in -= dt;
      for (const l of st.later) if (l.in <= 0) sayAtSea({ ui: l.ui, text: l.text, x: 0, y: 0, z: 0, life: l.life }, st.stage);
      st.later = st.later.filter((x) => x.in > 0);
    }
    if (!api) return hideAll(st);
    // (The page handle, for scripts and tests: `window.__lc.serpent`, its rules' api.)
    const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
    if (lc && lc.serpent !== api) lc.serpent = api;
    st.untodo ??= addTodos(st.stage, () => (st.api?.now && st.api.now.ending === null ? [{ id: 'serpent', text: lines.line('serpent.mission'), picture: 'cannon', at: { x: st.api.now.x, z: st.api.now.z }, hint: lines.line('serpent.hint') }] : []));
    // (Slice 06) Its film shows it: the serpent it is told of, and nothing said till that is over.
    const film = stagedSerpent(st.stage);
    if (film) {
      st.boss = music(st.stage, api.now, st.boss);
      parts(st);
      if (st.n !== film.k.n) rest(st, film.k);
      st.shown = true;
      layJoints(st, film.k);
      drawBody(st, film.k, signals.time.seconds);
      drawHead(st, film.k, film.her, signals.time.seconds, film.dt, film.face);
      drawSigns(st, film.k, film.her, 0);
      claimFlesh(st.stage, null, null, 'serpent');
      return;
    }
    const k = api.now;
    sayTold(st, api, k);
    st.boss = music(st.stage, k, st.boss);
    const voyage = seaOf(st.stage)?.voyage;
    if (!k || !voyage) {
      hideAll(st);
      claimFlesh(st.stage, null, null, 'serpent');
      return;
    }
    const t = signals.time.seconds;
    parts(st);
    if (st.n !== k.n) rest(st, k);
    st.shown = true;
    layJoints(st, k);
    drawBody(st, k, t);
    drawHead(st, k, voyage.boat, t, dt);
    drawSigns(st, k, voyage.boat, t);
    drawWater(st, k, dt);
    onPhase(st, k);
    claimFlesh(st.stage, fleshAt(st), fleshRay(st), 'serpent');
    // Whether she sees its head: it never lunges at her from off her screen.
    const view = appView();
    if (view?.worldToScreen && view.canvas) {
      const at = seenOnScreen(view as Parameters<typeof seenOnScreen>[0], [st.p[0]!, st.p[1]! + 0.4, st.p[2]!]);
      const c = view.canvas, pad = 12;
      api.seen(at[0] > pad && at[1] > pad && at[0] < c.clientWidth - pad && at[1] < c.clientHeight - pad);
    }
  },
  dispose(st) {
    for (const h of every(st)) h.release();
    st.fx.release();
    if (st.boss >= 0) bossAt(st.stage, 'serpent', null);
    st.unbar?.();
    st.untodo?.();
    claimFlesh(st.stage, null, null, 'serpent');
  },
});

// ── where a ball or her aim meets it ──

const fleshFns = new WeakMap<State, (x: number, z: number) => boolean>();
/** A ball falling at (x, z) strikes it: near its head, or any length of it out of the water. (Made once a drawing.) */
function fleshAt(st: State): (x: number, z: number) => boolean {
  let f = fleshFns.get(st);
  if (!f) {
    f = (x, z) => {
      const k = st.api?.now;
      if (!k) return false;
      const p = st.p;
      if (p[1]! > SEA_Y - 0.4 && Math.hypot(x - p[0]!, z - p[2]!) < 1.9 * k.size) return true;
      for (let i = 3; i < JOINTS; i++) if (p[i * 3 + 1]! + girth(i / N) * k.size > SEA_Y + 0.1 && Math.hypot(x - p[i * 3]!, z - p[i * 3 + 2]!) < girth(i / N) * k.size + 0.7) return true;
      return false;
    };
    fleshFns.set(st, f);
  }
  return f;
}

const rayFns = new WeakMap<State, NonNullable<Parameters<typeof claimFlesh>[2]>>();
/** Where a ray from the eye first meets it as drawn: a round at each joint, a bigger one at its head. (Made once a drawing.) */
function fleshRay(st: State): NonNullable<Parameters<typeof claimFlesh>[2]> {
  let f = rayFns.get(st);
  if (!f) {
    f = (ox, oy, oz, dx, dy, dz, far, out: FleshHit) => {
      const k = st.api?.now;
      if (!k || k.ending) return false;
      const p = st.p, a = dx * dx + dy * dy + dz * dz;
      let best = far, found = false;
      for (let i = 0; i < JOINTS; i++) {
        const head = i === 0;
        const r = head ? 1.15 * k.size : girth(i / N) * k.size * 1.15 + 0.05;
        const cx = head ? p[0]! + Math.sin(k.yaw + st.face.turn) * 1.1 * k.size : p[i * 3]!, cy = p[i * 3 + 1]! + (head ? 0.15 : 0), cz = head ? p[2]! + Math.cos(k.yaw + st.face.turn) * 1.1 * k.size : p[i * 3 + 2]!;
        if (cy + r < SEA_Y + 0.1) continue;
        const wx = ox - cx, wy = oy - cy, wz = oz - cz, b = 2 * (wx * dx + wy * dy + wz * dz), c = wx * wx + wy * wy + wz * wz - r * r, disc = b * b - 4 * a * c;
        if (disc < 0) continue;
        const tt = (-b - Math.sqrt(disc)) / (2 * a);
        if (tt <= 0 || tt >= best) continue;
        best = tt;
        found = true;
        // (Aimed at its middle there, under where the ray met it.)
        [out.x, out.y, out.z, out.t] = [lerp(cx, ox + dx * tt, 0.35), oy + dy * tt, lerp(cz, oz + dz * tt, 0.35), tt];
      }
      return found;
    };
    rayFns.set(st, f);
  }
  return f;
}
