// The kraken as it is seen (Fighting, orders 14 and 18), drawn from its rules (./kraken.rules.ts) and nothing else.
//
// Derek, 2026-12-16, of the first one: "it looks really obviously static … it shouldn't just be four static
// tentacles standing up. It should be writhing, roiling." So:
//
//   its arms     long tapering chains of joints (./arm.ts), coral skin over a pale underside, a double row of cream
//                suckers, one ink line round each. Never still: two waves run up each out of step with the others, its
//                tip coils and uncoils, it rises and sinks, and now and then it slaps the water near itself. Each
//                attack is drawn from the arm's own pose: rearing back trembling over the red ring and whipping down
//                (a slam); coiling back low and sweeping across the water over the red arc (a sweep); reaching out
//                tall over the ring of red hooks and lashing round a ship, coiled over her deck and squeezing (a grab).
//   its head     a great body low in the water, a heavy frowning brow, glowing gold eyes that follow her, a hooked beak
//                that opens; its mantle breathes, it lurches, it dives and comes up on another side of her. It rears
//                back swelling to spit its ink; it sinks low over a red lane and surges along it, beak wide (a lunge).
//   damage       every hit: a spray, a puff of its ink, a flinch, and a wound left where it struck; hurt, an arm's skin
//                darkens and blotches, its suckers tear, it moves slower and droops; its head too. A severed arm
//                topples, slaps the water and slips under in a swirl of ink, its stump curling down after it.
//   the water    churning foam rings and bubbles round it, swells pushed out from its head, spray, ink clouds that
//                spread and fade.
//   words        the helm's caption "Kraken!" as it rises; the first time, Free build's tutorial hand over the arm
//                nearest her until her first hit; a ship held; its ink; its head up; driven off; "New: Kraken hide";
//                given up. Its health bar at the helm (./kraken.bar.ts), and a Missions row while it is up.
//
//   (F 23)       home waters: "It won't follow you into the harbour" as it gives up at the line, its arms sinking and its
//                head turning away from her before it goes under; "Open sea", "Safe waters" and, once, "Bigger fleets draw
//                krakens in open water" at the helm. The kraken spear: said by her own bar ("F Kraken spear (2)"); thrown, a
//                harpoon flies from her bow on its line in a low arc to its head (or where its head lies under), strikes
//                with a burst of spray and ink, and the kraken goes down at once, the line taut after it, then let go.
//                The first kraken with none aboard: "A kraken spear from the Shop drives one off at once".
//
// The balls her guns and her fleet fire at it are theirs to draw; a hit on it is drawn here (./flesh.ts keeps their
// splinters off flesh, and tells her aim where a ray meets it). Cheap: per-instance matrices, nothing made a frame
// but on a hit or a told thing; at most six arms of 16 pieces, their wounds, one head of six parts, 64 strokes of
// warning, twelve puffs of ink, and the passing splashes and bubbles (the shared Fx's cap).

import { SEA_Y } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf, drawnHullOf } from '@/empire/voyage/sailing';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { wakeRing } from '@/life/boats/afloat';
import { empireOf } from '@/life/lights/empire';
import { Fx, splashAt, splintersAt } from '@/life/lights/sea/acts/gun.show';
import { seenOnScreen } from '@/life/lights/sea/eye';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { addTodos } from '@/life/lights/todo';
import { appView } from '@/life/lights/view';
import { clamp01, easeIn, easeInOut, easeOut } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { ARM, blend, copyWrithe, floor, mixWrithe, rayOnSpine, spine, wrap, writhe, writheOf, type Spine, type Writhe } from './arm';
import { addFoeBar } from '../bar/bar';
import { barOfKraken, krakenBar } from './kraken.bar';
import { claimFlesh, type FleshHit } from './flesh';
import lines from './kraken.lines';
import { bubbleMesh, dropMesh, EYES, eyeMesh, headMesh, inkMesh, JAW, jawMesh, lidMesh, MANTLE, mantleMesh, pieceMesh, spearMesh, strokeMesh, TAPER, woundMesh } from './kraken.meshes';
import { ropeMesh } from '../duel/duel.show';
import kraken, { armStands, footOf, headUp, KRAKEN, type Arm, type Head, type Kraken, type KrakenNow, type KrakenTold } from './kraken.rules';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const N = ARM.joints;
/** (Fighting 23) The key a spear is thrown with at the helm. */
const SPEAR_KEY = 'F';
/** Seconds: a flinch; the caption; strokes of warning at most; puffs of ink at most; wounds an arm or its head shows at most. */
const FLINCH = 0.55;
const SAY = 4;
const STROKES = 64;
const INKS = 12;
const WOUNDS = 5;
/** Its head's size (its mesh is about 3.3 across at 1). */
const HEAD = 1.55;
/** The ring a slam falls in (radius as it rears, at the blow), and a grab's ring of hooks. */
const RING = { wide: 2.4, tight: 0.8, hooks: 1.7, held: 1.1, lift: 0.05 } as const;

// ── state ──

interface Wound {
  h: InstanceHandle;
  /** On an arm: its piece, where along it (0 to 1), round it (radians from its side). */
  piece: number;
  v: number;
  ang: number;
  size: number;
}

interface ArmView {
  pieces: InstanceHandle[];
  /** The hurt its pieces are drawn at now. */
  level: number;
  s: Spine;
  a: Spine;
  b: Spine;
  /** Severed: its length above the cut as it was cut, and the joint it was cut at. */
  cut: Spine;
  at: number;
  w: Writhe;
  w0: Writhe;
  w1: Writhe;
  /** Its own clock (seconds: slower when hurt). */
  clock: number;
  phase: string;
  taken: number;
  foam: number;
  /** A slap of the water of its own: when the next comes (signal seconds), and how far through one it is (-1: none). */
  slapAt: number;
  slap: number;
  wounds: Wound[];
  /** Its length, and its radius at its foot. */
  len: number;
  r: number;
}

interface HeadView {
  head: InstanceHandle;
  mantle: InstanceHandle;
  jaw: InstanceHandle;
  eyes: InstanceHandle[];
  lids: InstanceHandle[];
  level: number;
  wounds: { h: InstanceHandle; local: number[] }[];
  /** Where it was drawn (its frame's origin), and its frame. */
  x: number;
  y: number;
  z: number;
  m: number[];
  /** Its size as drawn. */
  scale: number;
  shown: boolean;
  /** Seconds till its next lurch, and how far through one. */
  lurchIn: number;
  lurch: number;
  foam: number;
  swell: number;
  phase: string;
  taken: number;
}

interface State {
  stage: LifeStage;
  fx: Fx;
  m: number[];
  m2: number[];
  m3: number[];
  /** The kraken drawn (its count), or 0. */
  n: number;
  arms: ArmView[];
  head: HeadView | null;
  strokes: InstanceHandle[];
  /** The churn's middle (between her and its head). */
  middle: { x: number; z: number; set: boolean };
  seenTold: WeakSet<KrakenTold>;
  bubble: number;
  bubbles: number;
  /** Seconds since a puff of ink last rose by itself. */
  inkIn: number;
  hand: { root: HTMLElement; hand: HTMLElement; say: HTMLElement } | null;
  hit: boolean;
  untodo: (() => void) | null;
  later: { in: number; text: string; ui: string; life: number }[];
  inks: { h: InstanceHandle; x: number; z: number; r: number; life: number; age: number; drift: number }[];
  idleInks: InstanceHandle[];
  /** The one health bar's source, taken back. */
  unbar: (() => void) | null;
  /** The helm's aim circle (hidden under its ink). */
  aimEl: HTMLElement | null;
  inked: boolean;
  kr: Kraken | null;
  /** An arm is slapping the water of its own (one at a time). */
  slapping: boolean;
  /** Everything put away (nothing to draw till it is up again). */
  hidden: boolean;
  /** Scratch: a foot's footprint, a ray's hit. */
  foot: { dir: number; long: number };
  ray: FleshHit;
  /** (Fighting 23) The spear thrown and its line (made at the first throw), where it struck and when (signal seconds). */
  spear: SpearView | null;
}

interface SpearView {
  h: InstanceHandle;
  rope: InstanceHandle[];
  /** Where it was last drawn, the way it flew (for where it sticks), whether it struck, and seconds since. */
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  struck: boolean;
  since: number;
  /** Where it sticks in its head (its offset from the head's frame origin), and the head's last place. */
  off: { x: number; y: number; z: number };
  shown: boolean;
}

const armInk = (n: number, i: number): string => `arm${(n * 7 + i) % 12}`;
const hash = (a: number, b: number): number => {
  const x = Math.sin(a * 91.7 + b * 47.3) * 43758.5453;
  return x - Math.floor(x);
};
/** How hurt a part is drawn: 0 whole, 1, 2 (near its end). */
const levelOf = (taken: number, of: number): number => (taken <= 0 ? 0 : Math.min(2, 1 + Math.floor((2 * (taken - 1)) / Math.max(1, of - 1))));

function hideAll(st: State): void {
  if (st.hidden) return;
  st.hidden = true;
  for (const a of st.arms) {
    for (const h of a.pieces) h.setMatrix(HIDDEN);
    for (const w of a.wounds) w.h.setMatrix(HIDDEN);
  }
  const hv = st.head;
  if (hv) {
    for (const h of [hv.head, hv.mantle, hv.jaw, ...hv.eyes, ...hv.lids, ...hv.wounds.map((w) => w.h)]) h.setMatrix(HIDDEN);
    hv.shown = false;
  }
  for (const h of st.strokes) h.setMatrix(HIDDEN);
  st.middle.set = false;
}

function releaseArm(v: ArmView): void {
  for (const h of v.pieces) h.release();
  for (const w of v.wounds) w.h.release();
  v.pieces.length = 0;
  v.wounds.length = 0;
}

/** The arms' views for kraken `n` (each its own ink, so two arms crossing keep their lines). */
function armsFor(st: State, k: KrakenNow, t: number): void {
  if (st.n === k.n && st.arms.length >= k.arms.length) return;
  for (const a of st.arms) releaseArm(a);
  if (st.head) {
    for (const w of st.head.wounds) w.h.release();
    st.head.wounds.length = 0;
    st.head.taken = 0;
  }
  st.arms = k.arms.map((a) => ({
    pieces: Array.from({ length: N }, (_, i) => st.stage.spawnMesh(pieceMesh(armInk(k.n, a.i), i === N - 1, 0, i % 2), HIDDEN)),
    level: 0,
    s: spine(),
    a: spine(),
    b: spine(),
    cut: spine(),
    at: N,
    w: writheOf(),
    w0: writheOf(),
    w1: writheOf(),
    clock: a.i * 3.1,
    phase: '',
    taken: 0,
    foam: 0,
    slapAt: t + 5 + hash(a.i, k.n) * 5,
    slap: -1,
    wounds: [],
    len: ARM.length * k.size * (0.9 + ((a.i * 37) % 10) / 45),
    r: ARM.r * k.size * (0.95 + (a.i % 3) * 0.05),
  }));
  st.n = k.n;
}

/** Its pieces drawn at a new hurt. */
function relevel(st: State, v: ArmView, k: KrakenNow, a: Arm, level: number): void {
  if (v.level === level) return;
  v.level = level;
  for (let i = 0; i < N; i++) {
    v.pieces[i]!.release();
    v.pieces[i] = st.stage.spawnMesh(pieceMesh(armInk(k.n, a.i), i === N - 1, level, i % 2), HIDDEN);
  }
}

/** Piece i's radius. */
const pieceR = (v: ArmView, i: number): number => v.r * Math.pow(TAPER, i);

/**
 * Writes piece i's frame from joint p to joint q: its length along p→q, its side square to `dir` (radians on the
 * water), its underside toward `dir` as near as it goes; radius r.
 */
function pieceFrame(out: number[], s: Spine, i: number, dir: number, r: number): void {
  const j = i * 3;
  let yx = s[j + 3]! - s[j]!, yy = s[j + 4]! - s[j + 1]!, yz = s[j + 5]! - s[j + 2]!;
  const len = Math.hypot(yx, yy, yz) || 1e-4;
  yx /= len;
  yy /= len;
  yz /= len;
  let xx = Math.cos(dir), xy = 0, xz = -Math.sin(dir);
  const dot = xx * yx + xy * yy + xz * yz;
  xx -= dot * yx;
  xy -= dot * yy;
  xz -= dot * yz;
  const xl = Math.hypot(xx, xy, xz) || 1;
  xx /= xl;
  xy /= xl;
  xz /= xl;
  const zx = xy * yz - xz * yy, zy = xz * yx - xx * yz, zz = xx * yy - xy * yx;
  out[0] = xx * r; out[1] = xy * r; out[2] = xz * r; out[3] = 0;
  out[4] = yx * len; out[5] = yy * len; out[6] = yz * len; out[7] = 0;
  out[8] = zx * r; out[9] = zy * r; out[10] = zz * r; out[11] = 0;
  out[12] = s[j]!; out[13] = s[j + 1]!; out[14] = s[j + 2]!; out[15] = 1;
}

/** A wound laid on piece `p`'s frame `m` (radius r): on its skin at (v along, ang round), facing out. */
function woundFrame(out: number[], m: number[], w: Wound, r: number): void {
  // (The piece's axes, of length 1: X its side, Y along, Z its underside.)
  const xl = Math.hypot(m[0]!, m[1]!, m[2]!) || 1, yl = Math.hypot(m[4]!, m[5]!, m[6]!) || 1, zl = Math.hypot(m[8]!, m[9]!, m[10]!) || 1;
  const c = Math.cos(w.ang), sn = Math.sin(w.ang);
  const nx = (m[0]! / xl) * c + (m[8]! / zl) * sn, ny = (m[1]! / xl) * c + (m[9]! / zl) * sn, nz = (m[2]! / xl) * c + (m[10]! / zl) * sn;
  const ax = m[4]! / yl, ay = m[5]! / yl, az = m[6]! / yl;
  const bx = ay * nz - az * ny, by = az * nx - ax * nz, bz = ax * ny - ay * nx;
  const k = r * w.size;
  out[0] = bx * k; out[1] = by * k; out[2] = bz * k; out[3] = 0;
  out[4] = ax * k; out[5] = ay * k; out[6] = az * k; out[7] = 0;
  out[8] = nx * k; out[9] = ny * k; out[10] = nz * k; out[11] = 0;
  out[12] = m[12]! + m[4]! * w.v + nx * r * 0.97;
  out[13] = m[13]! + m[5]! * w.v + ny * r * 0.97;
  out[14] = m[14]! + m[6]! * w.v + nz * r * 0.97;
  out[15] = 1;
}

/** Its standing writhe as it is now (hurt: slower, drooping, smaller), into `w`. */
function idle(w: Writhe, v: ArmView, a: Arm, k: KrakenNow, flinch: number, ph: number): Writhe {
  const c = v.clock;
  const hurt = Math.min(1, a.taken / Math.max(1, k.armOf));
  w.t = c;
  w.lean = -0.12 + hurt * 0.3 + 0.09 * Math.sin(c * 0.5 + ph) - flinch * 0.7;
  w.bend = 0.35 + hurt * 0.35 + 0.12 * Math.sin(c * 0.7 + ph * 1.3);
  // (Its tip coils and uncoils.)
  w.curl = 1.5 + 1.35 * Math.sin(c * 0.42 + ph * 0.8) - hurt * 0.4;
  w.sharp = 3;
  w.wave = 0.24 * (1 - 0.35 * hurt) + flinch * 0.2;
  w.waves = 1.15;
  w.speed = 2.0;
  w.phase = ph;
  w.side = 0.42 * (1 - 0.3 * hurt);
  w.sides = 0.85;
  w.sideSpeed = 1.35;
  w.sidePhase = ph * 0.7;
  w.across = 0.14 * Math.sin(c * 0.31 + ph) + flinch * 0.12 * Math.sin(c * 40);
  w.bow = 0;
  w.cap = 9;
  return w;
}

/** A pose from its idle one: `w` (already idle) bent as told, its waves made `wave` big (the rest as idle). */
function pose(w: Writhe, lean: number, bend: number, curl: number, wave: number, cap = 9, bow = 0, sharp = 3): Writhe {
  w.lean = lean;
  w.bend = bend;
  w.curl = curl;
  w.wave = wave;
  w.side *= 0.3;
  w.across = 0;
  w.cap = cap;
  w.bow = bow;
  w.sharp = sharp;
  return w;
}

/** Its foot's height now (it rises and sinks; hurt, it sinks lower). */
const footY = (v: ArmView, a: Arm, k: KrakenNow, ph: number): number => SEA_Y - 0.3 - 0.5 * (0.5 + 0.5 * Math.sin(v.clock * 0.33 + ph)) - 0.4 * Math.min(1, a.taken / Math.max(1, k.armOf));

/** An angle eased toward another by k (the short way round). */
const turnBy = (a: number, b: number, k: number): number => {
  let d = b - a;
  d -= Math.PI * 2 * Math.round(d / (Math.PI * 2));
  return a + d * k;
};

/** Lying along the water (a slam come down, a slap): its bend from upright past level, its tip turned up. */
const LIE = { lean: 0.95, bend: 2.4, curl: -0.9, cap: 1.62 } as const;

/** Draws one arm as its rules say it is now. */
function drawArm(st: State, v: ArmView, a: Arm, k: KrakenNow, her: { x: number; z: number }, t: number, dt: number): void {
  const hurt = Math.min(1, a.taken / Math.max(1, k.armOf));
  v.clock += dt * (1 - 0.3 * hurt);
  const ph = a.i * 1.7 + k.n;
  const since = k.t - a.hitAt;
  const flinch = since >= 0 && since < FLINCH ? Math.sin((since / FLINCH) * Math.PI) : 0;
  const s = v.s, p = a.pt;
  if (a.phase === 'beaten' && v.phase !== 'beaten') {
    // Severed about its middle: what is cut off kept as it stood.
    v.cut.set(s);
    v.at = Math.max(5, Math.min(N - 4, Math.round(N * (0.42 + 0.18 * hash(a.i, k.n)))));
  }
  const y0 = footY(v, a, k, ph);
  footOf(a, st.foot, k.size);
  const dir = st.foot.dir;
  const tremble = 0.035 * Math.sin(t * 31 + ph);
  // Its pose: its idle writhe (w0) eased by `kk` into the phase's own (w1); its face turned from `y0w` to `y1w`; its
  // foot raised by `lift`; laid flat on the water past its foot by `flat` (0 to 1) at `on` over the sea.
  const w0 = idle(v.w0, v, a, k, flinch, ph), w1 = copyWrithe(v.w1, w0);
  let kk = 0, yw = a.yaw, lift = 0, len = v.len, flat = 0, on = 0.06, shown = true;
  switch (a.phase) {
    case 'wait':
    case 'under':
    case 'gone':
      shown = false;
      break;
    case 'rise': {
      // Out of the water tip first, nearly straight, then bending over toward her as it stands.
      const e = easeOut(clamp01(p / KRAKEN.rise));
      lift = -(1 - e) * (len + 0.6);
      pose(w1, 0.04, 0.1, 0.4, 0.08);
      kk = 1 - easeInOut(clamp01((e - 0.3) / 0.7));
      break;
    }
    case 'up': {
      // Now and then it slaps the water near itself (one arm at a time, never while a warning is drawn).
      if (v.slap < 0 && t >= v.slapAt && !k.attack && k.t > 4 && !st.slapping) {
        v.slap = 0;
        st.slapping = true;
      }
      if (v.slap >= 0) {
        v.slap += dt;
        const u = v.slap;
        kk = u < 0.3 ? easeIn(u / 0.3) : u < 0.55 ? 1 : 1 - easeInOut(clamp01((u - 0.55) / 0.9));
        pose(w1, LIE.lean, LIE.bend, LIE.curl, 0.05, LIE.cap);
        yw = a.yaw + (a.i % 2 === 0 ? 0.9 : -0.9);
        flat = kk;
        len *= 0.85;
        if (u - dt < 0.3 && u >= 0.3) {
          const tx = a.x + Math.sin(yw) * len * 0.6, tz = a.z + Math.cos(yw) * len * 0.6;
          splash(st, tx, tz, 0.55);
          wakeRing(st.stage, tx, tz, 0.5, 3.2, 1.8);
        }
        if (u >= 1.45) {
          v.slap = -1;
          st.slapping = false;
          v.slapAt = t + 7 + hash(a.i, Math.floor(t)) * 7;
        }
      }
      break;
    }
    case 'rear':
      // Reared back and tall over the spot, tip coiled, trembling as it gathers.
      pose(w1, -0.42 - flinch * 0.4 + tremble * clamp01(p / KRAKEN.rear), 0.35, 2.6, 0.03, 9, 0, 2.5);
      kk = easeInOut(clamp01(p / (KRAKEN.rear * 0.7)));
      lift = 0.35 * kk;
      len *= 1 + 0.08 * kk;
      break;
    case 'slam': {
      // Whipped down from reared back to lying across the spot.
      const e = easeIn(clamp01(p / KRAKEN.slam));
      pose(w0, -0.42, 0.35, 2.6, 0.03, 9, 0, 2.5);
      pose(w1, LIE.lean, LIE.bend, LIE.curl, 0.05, LIE.cap);
      kk = e;
      yw = dir;
      lift = 0.35 * (1 - e);
      len *= 1.08;
      flat = e;
      break;
    }
    case 'lie':
      pose(w1, LIE.lean, LIE.bend, LIE.curl + 0.25 * Math.sin(v.clock * 4), 0.1, LIE.cap);
      kk = 1;
      yw = dir;
      len *= 1.08;
      flat = 1;
      break;
    case 'lift': {
      const e = easeInOut(clamp01(p / KRAKEN.lift));
      pose(w1, LIE.lean, LIE.bend, LIE.curl, 0.08, LIE.cap);
      kk = 1 - e;
      yw = a.aim ? turnBy(Math.atan2(a.aim.x - a.x, a.aim.z - a.z), a.yaw, e) : a.yaw;
      flat = 1 - e;
      len *= 1 + 0.08 * (1 - e);
      break;
    }
    case 'coil': {
      // Coiled back low over the water, drawn round to where its sweep begins, trembling.
      const from = a.sweep?.from ?? a.yaw, to = a.sweep?.to ?? a.yaw;
      const turn = Math.sign(to - from) || 1;
      kk = easeInOut(clamp01(p / (KRAKEN.coil * 0.6)));
      pose(w1, 0.95 + tremble, 0.9, 2.1, 0.03, 1.45, -turn * 0.5);
      yw = turnBy(a.yaw, from, kk);
      lift = 0.2 * kk;
      flat = kk;
      on = 0.35;
      break;
    }
    case 'sweep': {
      // Low along the water, its length trailing behind its swing like a whip.
      const sw = a.sweep;
      const turn = sw ? Math.sign(sw.to - sw.from) || 1 : 1;
      const e = clamp01(p / KRAKEN.sweep);
      pose(w0, 0.95, 0.9, 2.1, 0.03, 1.45, -turn * 0.5);
      pose(w1, 1.1, 1.4, -0.3, 0.06, 1.55, -turn * 0.7 * (1 - e));
      kk = clamp01(p / 0.15);
      yw = sw ? sw.at : a.yaw;
      lift = 0.2;
      flat = 1;
      on = 0.3;
      // Spray thrown up along it as it goes.
      if (Math.floor((p - dt) * 10) !== Math.floor(p * 10)) {
        const u = 0.5 + 0.45 * hash(a.i, Math.floor(p * 10));
        splash(st, a.x + Math.sin(yw) * len * u, a.z + Math.cos(yw) * len * u, 0.45);
      }
      break;
    }
    case 'reach':
      // Tall and leaning out over the ship, its tip uncurled and open, trembling as it gathers.
      kk = easeInOut(clamp01(p / (KRAKEN.reachOut * 0.7)));
      pose(w1, 0.4 + 0.15 * kk - flinch * 0.5 + tremble, 0.6, -1.1, 0.03, 9, 0, 2);
      yw = turnBy(a.yaw, dir, kk);
      lift = 0.4 * kk;
      len *= 1 + 0.05 * kk;
      break;
    case 'lash':
    case 'hold': {
      const hd = a.holds;
      const at = a.aim ?? { x: a.x + Math.sin(a.yaw) * 3, z: a.z + Math.cos(a.yaw) * 3 };
      const kind = hd?.craft.kind ?? 'first';
      const [long, beam] = drawnHullOf(kind as Parameters<typeof drawnHullOf>[0]);
      const heading = hd?.heading ?? (Math.atan2(-(at.x - a.x), -(at.z - a.z)) * 180) / Math.PI + 90;
      // (Squeezing: its coils drawn tight a moment as each squeeze lands.)
      const sq = hd ? Math.max(0, 1 - Math.abs(hd.next - k.t - KRAKEN.squeeze + 0.25) / 0.45) : 0;
      wrap(v.b, a.x, a.z, SEA_Y, at.x, at.z, heading, long, beam, len * 1.05, sq, v.clock);
      if (a.phase === 'lash') {
        // Whipped out from its reach onto her.
        writhe(v.a, a.x, y0 + 0.4, a.z, Math.atan2(at.x - a.x, at.z - a.z), len * 1.05, pose(w1, 0.55, 0.6, -1.1, 0, 9, 0, 2));
        blend(s, v.a, v.b, easeIn(clamp01(p / KRAKEN.lash)));
      } else s.set(v.b);
      yw = Math.atan2(at.x - a.x, at.z - a.z);
      kk = -1;
      break;
    }
    case 'dive': {
      // (A spear's end is sooner: its rules take it under in KRAKEN.spear.end of the time.)
      const e = easeIn(clamp01(p / (KRAKEN.dive * (k.speared ? KRAKEN.spear.end : 1))));
      w1.curl += 2;
      kk = e;
      lift = -e * (len + 0.6);
      break;
    }
    case 'beaten': {
      // Severed: the stump curls down and sinks, thrashing; what was cut off topples onto the water and slips under.
      const e = clamp01(p / KRAKEN.beaten);
      const shud = 0.14 * Math.sin(p * 32) * (1 - e);
      pose(w1, -0.2 + shud, 0.9, 2.2 + e * 2.5, 0.05, 9, 0, 2);
      kk = 1;
      lift = -easeIn(e) * (len * 0.5 + 0.8);
      break;
    }
    default:
      shown = false;
  }
  if (shown && kk >= 0) {
    writhe(s, a.x, y0 + lift, a.z, kk > 0 && kk < 1 ? turnBy(a.yaw, yw, kk) : kk >= 1 ? yw : a.yaw, len, kk > 0 ? mixWrithe(v.w, w0, w1, kk) : w0);
    if (a.phase === 'slam' || a.phase === 'lie' || a.phase === 'lift' || a.phase === 'sweep' || a.phase === 'coil' || (a.phase === 'up' && flat > 0)) {
      // Laid along the water past its foot (eased in as it comes down).
      if (flat >= 1) floor(s, SEA_Y + on);
      else if (flat > 0) for (let i = 7; i < s.length; i += 3) if (s[i]! < SEA_Y + on) s[i] = s[i]! + (SEA_Y + on - s[i]!) * flat;
    }
  }
  const face = shown && (a.phase === 'up' ? flat > 0.5 : kk >= 0.5 || kk < 0) ? yw : a.yaw;
  if (a.phase === 'beaten') {
    const cut = v.at;
    const e = clamp01(p / KRAKEN.beaten);
    // (The cut-off part, from the cut as it was: toppling about the cut, falling, lying, sinking.)
    const j0 = cut * 3, px = v.cut[j0]!, py = v.cut[j0 + 1]!, pz = v.cut[j0 + 2]!;
    const tx = v.cut[N * 3]! - px, tz = v.cut[N * 3 + 2]! - pz, tl = Math.hypot(tx, tz) || 1;
    // (Axis of its fall: level, square to the way it leaned.)
    const kx = tz / tl, kz = -tx / tl;
    const ang = Math.min(1.5, easeIn(clamp01(e * 2.6)) * 1.5);
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const drop = Math.min(py - SEA_Y + 0.6, 9 * (e * KRAKEN.beaten * 0.5) ** 2);
    const fl = SEA_Y + 0.1 - Math.max(0, e - 0.62) * 4.5;
    for (let i = cut; i <= N; i++) {
      const j = i * 3;
      const rx = v.cut[j]! - px, ry = v.cut[j + 1]! - py, rz = v.cut[j + 2]! - pz;
      // Rodrigues about (kx, 0, kz).
      const kdot = kx * rx + kz * rz;
      const cx = -kz * ry, cy = kz * rx - kx * rz, cz = kx * ry;
      s[j] = px + rx * ca + cx * sa + kx * kdot * (1 - ca) + Math.sin(p * 9 + i) * 0.04 * (1 - e);
      s[j + 1] = Math.max(fl, py + ry * ca + cy * sa - drop);
      s[j + 2] = pz + rz * ca + cz * sa + kz * kdot * (1 - ca);
    }
  }
  // The hurt it is drawn at.
  relevel(st, v, k, a, levelOf(a.taken, k.armOf));
  if (!shown) {
    for (const h of v.pieces) h.setMatrix(HIDDEN);
    for (const w of v.wounds) w.h.setMatrix(HIDDEN);
  } else {
    for (let i = 0; i < N; i++) {
      const j = i * 3;
      // (A piece wholly under the water, or the cut between the stump and what was cut off, is not drawn.)
      if (s[j + 1]! < SEA_Y - 0.9 && s[j + 4]! < SEA_Y - 0.9) {
        v.pieces[i]!.setMatrix(HIDDEN);
        continue;
      }
      pieceFrame(st.m, s, i, face, pieceR(v, i));
      v.pieces[i]!.setMatrix(st.m);
      for (const w of v.wounds) {
        if (w.piece !== i) continue;
        woundFrame(st.m2, st.m, w, pieceR(v, i));
        w.h.setMatrix(st.m2);
      }
    }
    for (const w of v.wounds) {
      const j = w.piece * 3;
      if (s[j + 1]! < SEA_Y - 0.9 && s[j + 4]! < SEA_Y - 0.9) w.h.setMatrix(HIDDEN);
    }
  }
  // ── what it does to the water ──
  v.foam += dt;
  const stands = a.phase === 'up' || a.phase === 'rear' || a.phase === 'lift' || a.phase === 'reach' || a.phase === 'hold';
  if (stands && v.foam > 0.9) {
    v.foam = 0;
    wakeRing(st.stage, a.x, a.z, 0.6, 2.4, 1.7);
  }
  if (a.phase !== v.phase) {
    if ((a.phase === 'rise' && p < 0.3) || a.phase === 'dive') {
      // Breaking the water: a splash and a ring.
      splash(st, a.x, a.z, 1.0);
      wakeRing(st.stage, a.x, a.z, 0.6, 3.4, 2.2);
    }
    if (a.phase === 'slam' || a.phase === 'sweep' || a.phase === 'lash') v.slap = -1;
    if (a.phase === 'beaten') {
      // Severed: a spray at the cut, a swirl of its ink.
      const j = v.at * 3;
      spray(st, s[j]!, s[j + 1]!, s[j + 2]!, 10);
      for (let i = 0; i < 5; i++) {
        const ang = i * 1.3 + a.i, rr = 0.6 + i * 0.35;
        inkPuff(st, a.x + Math.sin(ang) * rr, a.z + Math.cos(ang) * rr, 1.1 + i * 0.15, 2.6 + i * 0.3, 0.9);
      }
      splash(st, a.x, a.z, 1.2);
      wakeRing(st.stage, a.x, a.z, 0.8, 3.8, 2.6);
    }
    v.phase = a.phase;
  }
  if (a.phase === 'beaten' && p - dt < 0.45 * KRAKEN.beaten && p >= 0.45 * KRAKEN.beaten) {
    // What was cut off slaps the water.
    const j = N * 3;
    splash(st, v.s[j]!, v.s[j + 2]!, 1.1);
    splash(st, (v.s[j]! + a.x) / 2, (v.s[j + 2]! + a.z) / 2, 0.8);
    wakeRing(st.stage, v.s[j]!, v.s[j + 2]!, 0.8, 3.2, 2.2);
  }
  if (a.taken !== v.taken) {
    if (a.taken > v.taken) {
      // A hit: a spray off it, a puff of its ink at its foot, and a wound where it struck (about its lower middle).
      const piece = Math.min(N - 3, 3 + Math.floor(hash(a.taken, a.i) * 6));
      const j = piece * 3;
      spray(st, s[j]!, s[j + 1]!, s[j + 2]!, 8);
      inkPuff(st, a.x, a.z, 1.2, 2.2, 0.6);
      if (v.wounds.length < WOUNDS) {
        const look = v.wounds.length % 3;
        v.wounds.push({ h: st.stage.spawnMesh(woundMesh(look), HIDDEN), piece, v: 0.3 + 0.4 * hash(piece, a.taken), ang: Math.PI * (1.2 + 0.6 * hash(a.taken, piece)), size: 0.85 });
      }
    }
    v.taken = a.taken;
  }
}

/** A splash of the shared kind, a little smaller (its arms make many). */
const splash = (st: State, x: number, z: number, size: number): void => splashAt(st.fx, st.stage, x, z, size * 0.7);

/** A spray off its skin where a ball strikes: dark drops of its ink and pale water thrown out and falling into the sea. */
function spray(st: State, x: number, y: number, z: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + x, sp = 0.9 + (i % 3) * 0.5, up = 1.9 + (i % 2) * 1.1, r = 0.08 + (i % 3) * 0.035;
    const ink = i % 2 === 0;
    st.fx.play(ink ? 'kraken-drop' : 'bubble', ink ? dropMesh : bubbleMesh, 0.95, (t, m) => {
      const s = t * 0.95;
      place(x + Math.cos(a) * sp * s, Math.max(SEA_Y - 0.2, y + up * s - 4.9 * s * s), z + Math.sin(a) * sp * s, 0, r, r, r, m);
    });
  }
}

/** A puff of ink spreading on the water and fading (a soft wash: its opacity is its handle's). */
function inkPuff(st: State, x: number, z: number, r: number, life: number, drift = 0.3): void {
  if (st.inks.length >= INKS) return;
  const h = st.idleInks.pop() ?? st.stage.spawnMesh(inkMesh(), HIDDEN);
  st.inks.push({ h, x, z, r, life, age: 0, drift });
}

function drawInks(st: State, dt: number): void {
  let kept = 0;
  for (const p of st.inks) {
    p.age += dt;
    if (p.age >= p.life) {
      p.h.setMatrix(HIDDEN);
      st.idleInks.push(p.h);
      continue;
    }
    st.inks[kept++] = p;
    const t = p.age / p.life;
    const k = p.r * 0.75 * (0.35 + easeOut(t) * (1 + p.drift));
    p.h.setMatrix(place(p.x, SEA_Y + 0.04, p.z, p.x + t * p.drift, k, k * 0.3, k * (0.9 + 0.1 * Math.sin(p.x)), st.m));
    p.h.setParams(0.24 * Math.min(1, t * 6) * (1 - t) ** 1.6);
  }
  st.inks.length = kept;
}

function headView(st: State): HeadView {
  if (st.head) return st.head;
  const s = st.stage;
  st.head = {
    head: s.spawnMesh(headMesh(0), HIDDEN),
    mantle: s.spawnMesh(mantleMesh(0), HIDDEN),
    jaw: s.spawnMesh(jawMesh(), HIDDEN),
    eyes: [s.spawnMesh(eyeMesh(), HIDDEN), s.spawnMesh(eyeMesh(), HIDDEN)],
    lids: [s.spawnMesh(lidMesh(), HIDDEN), s.spawnMesh(lidMesh(), HIDDEN)],
    level: 0,
    wounds: [],
    x: 0,
    y: 0,
    z: 0,
    m: new Array<number>(16).fill(0),
    scale: HEAD,
    shown: false,
    lurchIn: 4,
    lurch: -1,
    foam: 0,
    swell: 0,
    phase: '',
    taken: 0,
  };
  return st.head;
}

/** The head as its rules say it is now. */
function drawHead(st: State, h: Head, k: KrakenNow, her: { x: number; z: number }, t: number, dt: number): void {
  const hv = headView(st);
  const p = h.pt;
  // How far up out of the water (0: eyes just over it; 1: reared up), sunk by `dy`, leaning back by `lean` (− forward),
  // its maw open by `open`, its mantle swelled by `swell`, its eyes shut by `shut`.
  let up = 0, dy = 0, lean = 0, open = 0.12, swell = 0, shut = 0, shown = true;
  const breath = Math.sin(t * (h.phase === 'after' ? 3.2 : 1.5) + k.n);
  const bob = 0.07 * Math.sin(t * 1.3 + k.n);
  switch (h.phase) {
    case 'lurk': {
      open = 0.22 + 0.1 * breath;
      // A lurch now and then: thrown forward at her a moment, beak snapping.
      hv.lurchIn -= dt;
      if (hv.lurch < 0 && hv.lurchIn <= 0) hv.lurch = 0;
      if (hv.lurch >= 0) {
        hv.lurch += dt;
        const u = Math.sin(clamp01(hv.lurch / 0.7) * Math.PI);
        lean -= 0.28 * u;
        dy += 0.3 * u;
        open += 0.5 * u;
        if (hv.lurch >= 0.7) {
          hv.lurch = -1;
          hv.lurchIn = 3.5 + hash(k.n, Math.floor(t)) * 4;
          wakeRing(st.stage, h.x, h.z, 1.4, 2.6, 1.8);
        }
      }
      break;
    }
    case 'surface':
      dy = -3 * (1 - easeOut(clamp01(p / KRAKEN.surface)));
      open = 0.3;
      break;
    case 'dive':
      dy = -3 * easeIn(clamp01(p / KRAKEN.roamDive));
      lean = -0.2;
      break;
    case 'under':
    case 'gone':
      shown = false;
      break;
    case 'duck': {
      // Recoiling from the hit, then going under.
      const r = clamp01(p / 0.35);
      lean = 0.55 * Math.sin(r * Math.PI * 0.5) * (1 - clamp01((p - 0.35) / 0.6));
      open = 0.75 * (1 - clamp01((p - 0.2) / 0.5));
      shut = 0.6 * (1 - clamp01((p - 0.5) / 0.5));
      dy = -3.4 * easeIn(clamp01((p - 0.3) / 0.8));
      if (p > 1.2) shown = false;
      break;
    }
    case 'spit': {
      // Rearing back and swelling, its maw opening: then the ink.
      const e = clamp01(p / KRAKEN.spit);
      up = 0.25 * easeOut(e);
      lean = 0.42 * easeInOut(e);
      swell = 0.2 * easeIn(e);
      open = 0.15 + 0.85 * easeIn(e);
      dy = 0.04 * Math.sin(t * 34) * e;
      break;
    }
    case 'gather': {
      // Sinking low, eyes narrowed on her, trembling.
      const e = easeOut(clamp01(p / (KRAKEN.gather * 0.6)));
      dy = -0.45 * e + 0.04 * Math.sin(t * 30) * e;
      lean = -0.18 * e;
      open = 0.35 * e;
      shut = 0.35 * e;
      swell = -0.06 * e;
      break;
    }
    case 'lunge':
      dy = 0.35 * Math.sin(clamp01(p / KRAKEN.lunge) * Math.PI);
      lean = -0.32;
      open = 1;
      break;
    case 'after':
      open = 0.4 + 0.1 * breath;
      lean = -0.1 * (1 - clamp01(p / KRAKEN.after));
      break;
    case 'rise':
      up = easeInOut(clamp01(p / KRAKEN.headRise));
      open = 0.5 * up;
      break;
    case 'up':
      up = 1;
      open = 0.35 + 0.3 * Math.max(0, Math.sin(t * 2.3));
      break;
    case 'sink': {
      const e = clamp01(p / (KRAKEN.headSink * (k.speared ? KRAKEN.spear.end : 1)));
      dy = -3.6 * easeIn(e);
      shut = clamp01(p / 0.5);
      if (k.speared) {
        // (Fighting 23) Struck by the spear: it jerks up and back, maw gaping, then goes straight down.
        const j = Math.sin(clamp01(p / 0.5) * Math.PI);
        up = 0.15 * j;
        lean = 0.22 * j;
        open = 0.15 + 0.8 * j;
        shut = clamp01((p - 0.25) / 0.4);
      } else {
        up = 1 - easeIn(e);
        open = 0.4 * (1 - e);
      }
      break;
    }
    case 'away': {
      // (Fighting 23) At the line of home waters: it turns from her (its rules turn it), settling lower, eyes narrowed.
      const e = easeInOut(clamp01(p / KRAKEN.turn));
      lean = -0.2 * e;
      open = 0.22 * (1 - e) + 0.08;
      shut = 0.3 * e;
      break;
    }
    default:
      shown = false;
  }
  const since = k.t - h.hitAt;
  const flinch = since >= 0 && since < FLINCH ? Math.sin((since / FLINCH) * Math.PI) : 0;
  if (!shown) {
    for (const m of [hv.head, hv.mantle, hv.jaw, ...hv.eyes, ...hv.lids]) m.setMatrix(HIDDEN);
    for (const w of hv.wounds) w.h.setMatrix(HIDDEN);
    hv.shown = false;
    hv.phase = h.phase;
    return;
  }
  // The hurt it is drawn at.
  const level = levelOf(h.taken, h.of);
  if (level !== hv.level) {
    hv.level = level;
    hv.head.release();
    hv.mantle.release();
    hv.head = st.stage.spawnMesh(headMesh(level), HIDDEN);
    hv.mantle = st.stage.spawnMesh(mantleMesh(level), HIDDEN);
  }
  lean += up * 0.2 + flinch * 0.3;
  // (Lurking, its beak just over the water, its eyes well up out of it.)
  const size = HEAD * k.size;
  const y = SEA_Y + 0.2 - JAW.y * size + up * 2.2 * k.size + dy * k.size + bob;
  const m = hv.m;
  fly(h.x, y, h.z, h.yaw, lean, 0.05 * Math.sin(t * 0.6 + k.n), size, m);
  hv.scale = size;
  hv.head.setMatrix(m);
  // Its mantle breathes (harder after a lunge, swelled before it spits).
  const b = 1 + 0.045 * breath + swell;
  mulInto(st.m3, m, place(0, MANTLE.y, MANTLE.z, 0, b, b * (1 + 0.02 * breath), b, st.m2));
  hv.mantle.setMatrix(st.m3);
  // Its beak opens.
  mulInto(st.m3, m, fly(0, JAW.y, JAW.z, 0, -open * 0.85, 0, 1, st.m2));
  hv.jaw.setMatrix(st.m3);
  // Its eyes follow her (as far as they turn in their sockets), and glow.
  const look = Math.atan2(her.x - h.x, her.z - h.z);
  let off = look - h.yaw;
  off -= Math.PI * 2 * Math.round(off / (Math.PI * 2));
  const turn = Math.max(-0.45, Math.min(0.45, off));
  const blink = Math.max(0, Math.sin(t * 0.37 + k.n * 2.1) - 0.985) / 0.015;
  // (Its lids always half down over the gold: hooded, watching.)
  const close = Math.max(0.07, shut, blink, flinch * 0.7);
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? -1 : 1;
    mulInto(st.m3, m, fly(side * EYES.x, EYES.y, EYES.z, side * EYES.out * 0.5 + turn, 0.12, 0, 1, st.m2));
    hv.eyes[i]!.setMatrix(st.m3);
    hv.eyes[i]!.setParams(1);
    if (close < 0.04) hv.lids[i]!.setMatrix(HIDDEN);
    else {
      mulInto(st.m3, m, fly(side * EYES.x, EYES.y, EYES.z, side * EYES.out, 2.2 * (1 - close), 0, 1, st.m2));
      hv.lids[i]!.setMatrix(st.m3);
    }
  }
  // Its wounds, where balls struck its face.
  if (h.taken > hv.taken) {
    if (hv.wounds.length < WOUNDS + 2) {
      const n = hv.wounds.length;
      const a = (hash(n, k.n) - 0.5) * 2.2, upv = 0.15 + hash(k.n, n) * 0.5;
      const nx = Math.sin(a) * Math.cos(upv), ny = Math.sin(upv), nz = Math.cos(a) * Math.cos(upv);
      // (Laid on the face's skin, facing out: its Z along the skin's normal, its X level across it.)
      const bl = Math.hypot(nz, nx) || 1, bx = nz / bl, bz = -nx / bl;
      const ux = ny * bz, uy = nz * bx - nx * bz, uz = -ny * bx;
      const sz = 0.42;
      const local = [bx * sz, 0, bz * sz, 0, ux * sz, uy * sz, uz * sz, 0, nx * sz, ny * sz, nz * sz, 0, nx * 1.62, 0.32 + ny * 0.84, 0.15 + nz * 1.33, 1];
      hv.wounds.push({ h: st.stage.spawnMesh(woundMesh(n % 3), HIDDEN), local });
    }
  }
  hv.taken = h.taken;
  for (const w of hv.wounds) {
    mulInto(st.m3, m, w.local);
    w.h.setMatrix(st.m3);
  }
  // ── the water round it ──
  if (h.phase !== hv.phase) {
    if (h.phase === 'surface' || h.phase === 'rise') {
      splash(st, h.x, h.z, 1.7);
      wakeRing(st.stage, h.x, h.z, 1.5, 3.2, 2.6);
    }
    if (h.phase === 'duck' || h.phase === 'dive') {
      splash(st, h.x, h.z, 1.4);
      inkPuff(st, h.x, h.z, 1.8, 2.6, 0.7);
    }
    if (h.phase === 'sink') {
      for (let i = 0; i < 4; i++) inkPuff(st, h.x + Math.sin(i * 1.6) * 1.2, h.z + Math.cos(i * 1.6) * 1.2, 1.8, 3.2, 0.9);
      splash(st, h.x, h.z, 1.9);
      wakeRing(st.stage, h.x, h.z, 1.6, 3.6, 3);
    }
    hv.phase = h.phase;
  }
  hv.foam += dt;
  hv.swell += dt;
  if (hv.foam > (h.phase === 'lunge' ? 0.08 : 0.7)) {
    hv.foam = 0;
    wakeRing(st.stage, h.x, h.z, 1.3, 1.9, 1.5);
    if (h.phase === 'lunge') splash(st, h.x + Math.sin(h.yaw) * 1.6, h.z + Math.cos(h.yaw) * 1.6, 0.9);
  }
  // Swells pushed out from it, slow and wide.
  if (hv.swell > 3.2) {
    hv.swell = 0;
    wakeRing(st.stage, h.x, h.z, 1.8 * k.size, 3.2, 3.6);
  }
  hv.x = h.x;
  hv.y = y;
  hv.z = h.z;
  hv.shown = true;
}

/** One stroke of a warning, `i` of the pool, from (x0, z0) to (x1, z1) on the water. */
function stroke(st: State, i: number, x0: number, z0: number, x1: number, z1: number): void {
  if (i >= STROKES) return;
  const h = (st.strokes[i] ??= st.stage.spawnMesh(strokeMesh(), HIDDEN));
  const dx = x1 - x0, dz = z1 - z0;
  h.setMatrix(place((x0 + x1) / 2, SEA_Y + RING.lift, (z0 + z1) / 2, Math.atan2(-dz, dx), Math.hypot(dx, dz), 1, 1, st.m));
}

/** A ring of `n` strokes round (x, z) `r` wide, from stroke `i` of the pool; `gap`: every other one left out (hooks). Returns the next free stroke. */
function ring(st: State, i: number, x: number, z: number, r: number, n: number, gap: boolean, turn = 0): number {
  for (let j = 0; j < n; j++) {
    if (gap && j % 2 === 1) continue;
    const a0 = turn + (j / n) * Math.PI * 2, a1 = turn + ((j + (gap ? 0.7 : 1.06)) / n) * Math.PI * 2;
    stroke(st, i++, x + Math.cos(a0) * r, z + Math.sin(a0) * r, x + Math.cos(a1) * r, z + Math.sin(a1) * r);
  }
  return i;
}

/** The warnings on the water: a slam's ring drawing tight, a grab's ring of hooks, a sweep's arc, a lunge's lane. */
function drawWarnings(st: State, k: KrakenNow): void {
  let i = 0;
  for (const a of k.arms) {
    if ((a.phase === 'rear' || a.phase === 'slam') && a.aim) {
      const k0 = a.phase === 'slam' ? 1 : clamp01(a.pt / KRAKEN.rear);
      i = ring(st, i, a.aim.x, a.aim.z, (RING.wide + (RING.tight - RING.wide) * easeInOut(k0)) * Math.sqrt(k.size), 32, false);
    } else if ((a.phase === 'reach' || a.phase === 'lash') && a.aim) {
      const k0 = a.phase === 'lash' ? 1 : clamp01(a.pt / KRAKEN.reachOut);
      i = ring(st, i, a.aim.x, a.aim.z, (RING.hooks + (RING.held - RING.hooks) * easeInOut(k0)) * Math.sqrt(k.size), 24, true, k.t * 0.8);
    } else if ((a.phase === 'coil' || a.phase === 'sweep') && a.sweep) {
      const sw = a.sweep;
      // The arc it will sweep, drawn round from where it begins (as it coils), at its reach and half of it.
      const drawn = a.phase === 'sweep' ? 1 : easeOut(clamp01(a.pt / (KRAKEN.coil * 0.8)));
      for (const [rad, n] of [[KRAKEN.sweepReach * k.size, 20], [KRAKEN.sweepReach * k.size * 0.55, 10]] as const) {
        for (let j = 0; j < n; j++) {
          const u0 = j / n, u1 = (j + 0.75) / n;
          if (u0 > drawn) break;
          const a0 = sw.from + (sw.to - sw.from) * u0, a1 = sw.from + (sw.to - sw.from) * Math.min(drawn, u1);
          stroke(st, i++, a.x + Math.sin(a0) * rad, a.z + Math.cos(a0) * rad, a.x + Math.sin(a1) * rad, a.z + Math.cos(a1) * rad);
        }
      }
    }
  }
  const h = k.head;
  if ((h.phase === 'gather' || h.phase === 'lunge') && h.lane) {
    const l = h.lane;
    const dx = l.x1 - l.x0, dz = l.z1 - l.z0, d = Math.hypot(dx, dz) || 1;
    const sx = (dz / d) * KRAKEN.lane * k.size, sz = (-dx / d) * KRAKEN.lane * k.size;
    const drawn = h.phase === 'lunge' ? 1 : easeOut(clamp01(h.pt / (KRAKEN.gather * 0.7)));
    const n = Math.max(3, Math.min(10, Math.round(d / 1.1)));
    for (let j = 0; j < n; j++) {
      const u0 = j / n, u1 = (j + 0.6) / n;
      if (u0 > drawn) break;
      for (const side of [-1, 1]) stroke(st, i++, l.x0 + dx * u0 + sx * side, l.z0 + dz * u0 + sz * side, l.x0 + dx * u1 + sx * side, l.z0 + dz * u1 + sz * side);
    }
    if (drawn >= 1) i = ring(st, i, l.x1, l.z1, KRAKEN.lane * k.size, 14, false);
  }
  for (; i < st.strokes.length; i++) st.strokes[i]!.setMatrix(HIDDEN);
}

/** The churn round the fight: bubbles and rings of foam, thick as it rises, steady after; puffs of its ink by themselves. */
function drawChurn(st: State, k: KrakenNow, her: { x: number; z: number }, dt: number): void {
  const ending = k.ending !== null;
  const mx = k.head.x * 0.5 + her.x * 0.5, mz = k.head.z * 0.5 + her.z * 0.5;
  const mid = st.middle;
  if (!mid.set) {
    [mid.x, mid.z, mid.set] = [mx, mz, true];
    for (let i = 0; i < 4; i++) inkPuff(st, her.x + Math.cos(i * 1.7 + k.n) * 3.5, her.z + Math.sin(i * 1.7 + k.n) * 3.5, 1.4, 3, 0.6);
  }
  mid.x += (mx - mid.x) * Math.min(1, dt * 0.8);
  mid.z += (mz - mid.z) * Math.min(1, dt * 0.8);
  const r = 7;
  st.bubble += dt;
  const every = k.t < KRAKEN.churn + 1 ? 0.05 : ending ? 0.6 : 0.22;
  while (st.bubble > every) {
    st.bubble -= every;
    const n = st.bubbles++;
    const ang = n * 2.39996, rr = r * Math.sqrt((n * 0.618034) % 1);
    const x = mid.x + Math.cos(ang) * rr, z = mid.z + Math.sin(ang) * rr;
    const size = 0.08 + ((n * 7) % 5) * 0.025;
    st.fx.play('bubble', bubbleMesh, 0.9, (t, m) => {
      const s = t < 0.75 ? easeOut(t / 0.75) : 1 - (t - 0.75) / 0.25;
      place(x, SEA_Y - 0.02 + t * 0.12, z, 0, size * s, size * s * 0.85, size * s, m);
    });
    if (n % 4 === 0) wakeRing(st.stage, x, z, 0.3, 2.6, 1.4);
  }
  // Its ink rising by itself now and then, by one of its arms or its head.
  st.inkIn -= dt;
  if (st.inkIn <= 0 && !ending) {
    st.inkIn = 2.2 + hash(st.bubbles, k.n) * 2;
    const live = k.arms.filter((a) => armStands(a));
    const a = live[st.bubbles % Math.max(1, live.length)];
    const [x, z] = a ? [a.x, a.z] : [k.head.x, k.head.z];
    inkPuff(st, x + (hash(x, z) - 0.5) * 2, z + (hash(z, x) - 0.5) * 2, 1.3, 3.4, 0.8);
  }
}

/** Free build's tutorial hand over the arm nearest her, with its few words, the first time until her first hit. */
function drawHand(st: State, k: KrakenNow, kr: Kraken, her: { x: number; z: number }): void {
  const want = kr.won === 0 && !st.hit && k.ending === null;
  const view = appView();
  let near: Arm | null = null, nd = Infinity;
  if (want)
    for (const a of k.arms) {
      if (!armStands(a) || a.phase === 'rise') continue;
      const d = Math.hypot(a.x - her.x, a.z - her.z);
      if (d < nd) [near, nd] = [a, d];
    }
  if (!near || !view?.worldToScreen || typeof document === 'undefined') {
    if (st.hand) st.hand.root.hidden = true;
    return;
  }
  if (!st.hand) {
    // (The guide's own hand, Free build's tutorial glove: its drawing taken from the page, never drawn anew.)
    const glove = document.querySelector<HTMLElement>('[data-ui="tutor-hand"]')?.innerHTML;
    if (!glove) return;
    const layer = document.querySelector<HTMLElement>('[data-ui="sea"]') ?? document.body;
    const root = document.createElement('div');
    root.className = 'lc-tutor';
    root.dataset.ui = 'kraken-hand';
    const hand = document.createElement('div');
    hand.className = 'lc-tutor-hand';
    hand.innerHTML = glove;
    const say = document.createElement('div');
    say.className = 'lc-tutor-say';
    say.textContent = lines.line('kraken.hint');
    root.append(say, hand);
    layer.appendChild(root);
    st.hand = { root, hand, say };
  }
  st.hand.root.hidden = false;
  // (Its fingertip on the arm a little over its foot, where her circle goes: the hand bounces there.)
  const [sx, sy] = seenOnScreen(view as Parameters<typeof seenOnScreen>[0], [near.x, SEA_Y + 0.8, near.z]);
  const size = 56;
  const host = st.hand.root.getBoundingClientRect();
  const x = sx - (host.left || 0), y = sy - (host.top || 0);
  st.hand.hand.style.transform = `translate(${Math.round(x - size * 0.475)}px, ${Math.round(y - size * 0.95)}px)`;
  const w = st.hand.say.offsetWidth || 120;
  // (Never off the side of a narrow screen.)
  const left = Math.max(8, Math.min((host.width || Infinity) - w - 8, x - w / 2));
  st.hand.say.style.transform = `translate(${Math.round(left)}px, ${Math.round(y - size - 34)}px)`;
}

/** The helm's caption (the top line), else the sea's said line. */
function caption(st: State, text: string): void {
  const helm = (globalThis as { __lc?: { sea?: { helm?: { announce?(t: string): void } } } }).__lc?.sea?.helm;
  if (seaOf(st.stage)?.voyage.helm && helm?.announce) helm.announce(text);
  else sayAtSea({ ui: 'kraken', text, x: 0, y: 0, z: 0, life: SAY }, st.stage);
}

function sayTold(st: State, kr: Kraken, k: KrakenNow | null): void {
  for (const tl of kr.told) {
    if (st.seenTold.has(tl)) continue;
    st.seenTold.add(tl);
    switch (tl.what) {
      case 'up':
        caption(st, lines.line('kraken.up'));
        break;
      case 'head':
        sayAtSea({ ui: 'kraken', text: lines.line('kraken.head'), x: 0, y: 0, z: 0, life: SAY }, st.stage);
        break;
      case 'won':
        // (Speared: its own caption says it.)
        if (!k?.speared) caption(st, lines.line('kraken.won'));
        break;
      // ── (Fighting 23) ──
      case 'shore':
        caption(st, lines.line('kraken.shore'));
        wakeRing(st.stage, tl.x, tl.z, 1.4, 3.6, 2.6);
        break;
      case 'open':
        sayAtSea({ ui: 'kraken-waters', text: lines.line('kraken.open'), x: 0, y: 0, z: 0, life: 3 }, st.stage);
        break;
      case 'safe':
        sayAtSea({ ui: 'kraken-waters', text: lines.line('kraken.safe'), x: 0, y: 0, z: 0, life: 3 }, st.stage);
        break;
      case 'fleet':
        st.later.push({ in: 3.2, text: lines.line('kraken.fleet'), ui: 'kraken-fleet', life: 6 });
        break;
      case 'nospear':
        sayAtSea({ ui: 'kraken-nospear', text: lines.line('kraken.nospear'), x: 0, y: 0, z: 0, life: 6 }, st.stage);
        break;
      case 'speared': {
        // The spear strikes: a burst of spray and its ink, the sea heaving round it; it goes down at once.
        caption(st, lines.line('kraken.speared'));
        const hv = st.head;
        const y = hv?.shown ? hv.y + 0.8 * hv.scale : SEA_Y + 0.3;
        spray(st, tl.x, y, tl.z, 14);
        splash(st, tl.x, tl.z, 1.8);
        for (let i = 0; i < 3; i++) inkPuff(st, tl.x + Math.sin(i * 2.1 + 0.4) * 1.6, tl.z + Math.cos(i * 2.1 + 0.4) * 1.6, 2.2, 3.2, 0.7);
        wakeRing(st.stage, tl.x, tl.z, 1.6, 4.6, 3);
        wakeRing(st.stage, tl.x, tl.z, 0.8, 3, 2);
        break;
      }
      case 'hide':
        st.later.push({ in: 1.2, text: lines.line('kraken.hide'), ui: 'kraken-hide', life: 7 });
        break;
      case 'fled':
        sayAtSea({ ui: 'kraken', text: lines.line('kraken.fled'), x: 0, y: 0, z: 0, life: SAY }, st.stage);
        break;
      case 'hit':
        st.hit = true;
        if (tl.part === -1 && st.head?.shown) {
          spray(st, st.head.x, st.head.y + 1.1 * st.head.scale, st.head.z, 10);
          inkPuff(st, tl.x, tl.z, 1.7, 2.2, 0.6);
        }
        break;
      case 'grab':
        caption(st, lines.line(tl.helm ? 'kraken.grab' : 'kraken.grabbed'));
        splash(st, tl.x, tl.z, 1.4);
        wakeRing(st.stage, tl.x, tl.z, 1.1, 3, 2);
        break;
      case 'squeeze':
        splintersAt(st.fx, tl.x, tl.z, 5, SEA_Y + 0.7);
        splash(st, tl.x, tl.z, 0.9);
        break;
      case 'loose':
        splash(st, tl.x, tl.z, 1.2);
        break;
      case 'ink': {
        // Spat at her: a jet of its ink from its maw, falling over her as a dark cloud on the water.
        caption(st, lines.line('kraken.ink'));
        const hv = st.head;
        const fx = hv?.shown ? hv.x : tl.x, fz = hv?.shown ? hv.z : tl.z, fy = hv?.shown ? hv.y + 0.6 : SEA_Y + 1;
        for (let i = 0; i < 14; i++) {
          const u0 = i / 14, sp = (hash(i, tl.x) - 0.5) * 1.6, sq = (hash(tl.z, i) - 0.5) * 1.6, r = 0.12 + 0.06 * hash(i, 3);
          st.fx.play('kraken-drop', dropMesh, 0.75, (t, m) => {
            const s = clamp01(t * 1.2 - u0 * 0.25);
            const x = fx + (tl.x + sp - fx) * s, z = fz + (tl.z + sq - fz) * s;
            place(x, fy + (SEA_Y + 0.6 - fy) * s + 3.2 * s * (1 - s), z, 0, r, r, r, m);
          });
        }
        for (let i = 0; i < 3; i++) inkPuff(st, tl.x + Math.sin(i * 2.1) * 1.4, tl.z + Math.cos(i * 2.1) * 1.4, 2.6, KRAKEN.inked + 1, 0.5);
        break;
      }
      case 'bite':
        splintersAt(st.fx, tl.x, tl.z, 9, SEA_Y + 0.6);
        splash(st, tl.x, tl.z, 1.6);
        wakeRing(st.stage, tl.x, tl.z, 1.2, 3.4, 2.4);
        break;
      case 'blow': {
        // A ship of hers struck: her splinters fly, and the sea leaps where it fell.
        splash(st, tl.x, tl.z, 1.5);
        splintersAt(st.fx, tl.x, tl.z, 6, SEA_Y + 0.6);
        wakeRing(st.stage, tl.x, tl.z, 1, 3.4, 2.2);
        break;
      }
      case 'miss': {
        // Across the water: splashes down its length, and a ring.
        splash(st, tl.x, tl.z, 1.1);
        const a = tl.part !== undefined && tl.part >= 0 ? k?.arms[tl.part] : null;
        if (a) for (const u of [0.45, 0.75]) splash(st, a.x + (tl.x - a.x) * u, a.z + (tl.z - a.z) * u, 0.6);
        wakeRing(st.stage, tl.x, tl.z, 1.1, 3.6, 2.4);
        break;
      }
      case 'swept':
        wakeRing(st.stage, tl.x, tl.z, 1, 3.2, 2);
        break;
      default:
        break;
    }
  }
}

// ── (Fighting 23) the kraken spear ──

/** Its length (columns), its line's lengths, seconds the line stays taut after it strikes and is let go. */
/** (Lobbed high: thrown from her helm straight at it, a flat flight would be seen end on.) Its arc's height: `arc` a column of its flight, and `lift` more. */
const SPEAR_DRAWN = { long: 3.2, lengths: 12, rope: 2.6, taut: 1.1, slack: 0.9, arc: 0.32, lift: 1.6 } as const;

function spearView(st: State): SpearView {
  st.spear ??= {
    h: st.stage.spawnMesh(spearMesh(), HIDDEN),
    rope: Array.from({ length: SPEAR_DRAWN.lengths }, () => st.stage.spawnMesh(ropeMesh(), HIDDEN)),
    x: 0, y: 0, z: 0, yaw: 0, pitch: 0, struck: false, since: 0,
    off: { x: 0, y: 0, z: 0 },
    shown: false,
  };
  return st.spear;
}

function hideSpear(st: State): void {
  const v = st.spear;
  if (!v || !v.shown) return;
  v.shown = false;
  v.struck = false;
  v.h.setMatrix(HIDDEN);
  for (const r of v.rope) r.setMatrix(HIDDEN);
}

/** Its line from her bow `a` to its butt `c`, sagging by `sag` (never under the water), as the duel's grapnel lines. */
function drawSpearRope(st: State, v: SpearView, ax: number, ay: number, az: number, cx: number, cy: number, cz: number, sag: number): void {
  const n = SPEAR_DRAWN.lengths;
  let px = ax, py = ay, pz = az;
  for (let k = 0; k < n; k++) {
    const u = (k + 1) / n;
    const qx = ax + (cx - ax) * u, qz = az + (cz - az) * u, qy = Math.max(SEA_Y - 0.05, ay + (cy - ay) * u - sag * 4 * u * (1 - u));
    const dx = qx - px, dy = qy - py, dz = qz - pz;
    const flatLen = Math.hypot(dx, dz), len = Math.hypot(flatLen, dy);
    mulInto(st.m3, fly(px, py, pz, Math.atan2(dx, dz), Math.atan2(dy, flatLen || 1e-6), 0, 1, st.m), place(0, 0, 0, 0, SPEAR_DRAWN.rope, SPEAR_DRAWN.rope, Math.max(0.001, len), st.m2));
    v.rope[k]!.setMatrix(st.m3);
    [px, py, pz] = [qx, qy, qz];
  }
}

/**
 * The spear thrown: from her bow in a low arc to its head (or where its head lies under), its line paying out behind;
 * struck, it stays in its head as it goes down, the line taut after it a moment, then let go and sinking.
 */
function drawSpear(st: State, k: KrakenNow, her: { x: number; z: number; heading: number }, dt: number): void {
  const sp = k.spear;
  const [fx, fz] = directionOf(her.heading);
  const bx = her.x + fx * 0.9, by = SEA_Y + 0.85, bz = her.z + fz * 0.9;
  const hv = st.head;
  if (sp) {
    const v = spearView(st);
    v.shown = true;
    v.struck = false;
    const u = clamp01((k.t - sp.at) / Math.max(0.05, sp.lands - sp.at));
    const tx = sp.x1, tz = sp.z1;
    const ty = hv?.shown && headUp(k.head) ? hv.y + 0.75 * hv.scale : SEA_Y + 0.15;
    const d = Math.hypot(tx - bx, tz - bz), arc = SPEAR_DRAWN.arc * d + SPEAR_DRAWN.lift;
    // Its point along the arc, and the way it flies (its point leads).
    const px = bx + (tx - bx) * u, pz = bz + (tz - bz) * u, py = by + (ty - by) * u + arc * 4 * u * (1 - u);
    const vy = ty - by + arc * 4 * (1 - 2 * u);
    v.yaw = Math.atan2(tx - bx, tz - bz);
    v.pitch = Math.atan2(vy, d || 1e-6);
    const cp = Math.cos(v.pitch), L = SPEAR_DRAWN.long;
    [v.x, v.y, v.z] = [px - Math.sin(v.yaw) * cp * L, py - Math.sin(v.pitch) * L, pz - Math.cos(v.yaw) * cp * L];
    v.h.setMatrix(fly(v.x, v.y, v.z, v.yaw, v.pitch, u * 2.4, L, st.m));
    drawSpearRope(st, v, bx, by, bz, v.x, v.y, v.z, 0.3 * (1 - u) + 0.08);
    // Where it will stick: its butt's place from the head's frame, as it arrives.
    if (hv) [v.off.x, v.off.y, v.off.z] = [v.x - hv.x, v.y - hv.y, v.z - hv.z];
    return;
  }
  const v = st.spear;
  if (!v || !v.shown) return;
  if (!k.speared) return hideSpear(st);
  if (!v.struck) {
    v.struck = true;
    v.since = 0;
  }
  v.since += dt;
  // Stuck in its head as it goes down (where its head is drawn); its line taut after it, then let go and sinking.
  if (hv?.shown) [v.x, v.y, v.z] = [hv.x + v.off.x, hv.y + v.off.y, hv.z + v.off.z];
  else v.y -= dt * 2.2;
  if (v.y < SEA_Y - SPEAR_DRAWN.long - 0.5 || v.since > SPEAR_DRAWN.taut + SPEAR_DRAWN.slack + 1.5) return hideSpear(st);
  v.h.setMatrix(fly(v.x, v.y, v.z, v.yaw, v.pitch + 0.25 * clamp01(v.since / 0.5), 0, SPEAR_DRAWN.long, st.m));
  const slack = clamp01((v.since - SPEAR_DRAWN.taut) / SPEAR_DRAWN.slack);
  if (slack >= 1) for (const r of v.rope) r.setMatrix(HIDDEN);
  else drawSpearRope(st, v, bx, by - slack * 0.9, bz, v.x, Math.max(SEA_Y - 0.05, v.y), v.z, 0.05 + slack * 1.4);
}

/** Her aim circle hidden under its ink (eased out and back by the page). */
function drawInked(st: State, inked: boolean): void {
  if (inked === st.inked) return;
  st.inked = inked;
  if (typeof document === 'undefined') return;
  if (!st.aimEl || !st.aimEl.isConnected) st.aimEl = document.querySelector<HTMLElement>('[data-ui="sea-aim"]');
  if (!st.aimEl) return;
  st.aimEl.style.transition = 'opacity 0.35s ease';
  st.aimEl.style.opacity = inked ? '0' : '';
}

export default defineSystem<State>({
  id: 'lights.fighting.kraken',
  order: 46,
  create: (ctx) => {
    const st: State = {
      stage: ctx.stage,
      fx: new Fx(ctx.stage),
      m: new Array<number>(16).fill(0),
      m2: new Array<number>(16).fill(0),
      m3: new Array<number>(16).fill(0),
      n: 0,
      arms: [],
      head: null,
      strokes: [],
      middle: { x: 0, z: 0, set: false },
      seenTold: new WeakSet(),
      bubble: 0,
      bubbles: 0,
      inkIn: 2,
      hand: null,
      hit: false,
      untodo: null,
      later: [],
      inks: [],
      idleInks: [],
      unbar: null,
      aimEl: null,
      inked: false,
      kr: null,
      slapping: false,
      hidden: false,
      foot: { dir: 0, long: 0 },
      ray: { x: 0, y: 0, z: 0, t: 0 },
      spear: null,
    };
    // (Fighting 24) The one health bar; by her own, the kraken spear while she may throw one (F, or a tap: Fighting 23).
    const bar = krakenBar();
    st.unbar = addFoeBar(ctx.stage, () => {
      const kr = st.kr;
      return barOfKraken(bar, kr?.now ?? null, lines.line('kraken.card'), lines.line('kraken.head-bar'), kr?.canSpear ? { key: SPEAR_KEY, word: lines.line('kraken.spear', { n: kr.spears }), run: () => void st.kr?.throwSpear() } : null);
    });
    return st;
  },
  update(st, dt, signals) {
    const empire = empireOf(st.stage);
    const kr = empire ? contentOf(empire, kraken) : null;
    st.kr = kr;
    st.fx.step(dt);
    drawInks(st, dt);
    if (st.later.length) {
      for (const l of st.later) l.in -= dt;
      for (const l of st.later) if (l.in <= 0) sayAtSea({ ui: l.ui, text: l.text, x: 0, y: 0, z: 0, life: l.life }, st.stage);
      st.later = st.later.filter((x) => x.in > 0);
    }
    if (!kr) {
      hideAll(st);
      drawInked(st, false);
      return;
    }
    // (The page handle, for scripts and tests: `window.__lc.kraken`, its rules' api; `krakenAt(part)`, where an arm's
    // middle (its `i`) or its head (-1) is on the screen now.)
    const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
    if (lc && lc.kraken !== kr) {
      lc.kraken = kr;
      lc.krakenAt = (part: number): readonly [number, number] | null => {
        const view = appView();
        if (!view?.worldToScreen) return null;
        const v = part >= 0 ? st.arms[part] : null;
        const at: [number, number, number] | null = v ? [v.s[18]!, v.s[19]!, v.s[20]!] : st.head?.shown ? [st.head.x, st.head.y + 0.7 * st.head.scale, st.head.z] : null;
        return at ? seenOnScreen(view as Parameters<typeof seenOnScreen>[0], at) : null;
      };
    }
    // The Missions row while it is up (the logbook's hook).
    st.untodo ??= addTodos(st.stage, () => (kr.now && kr.now.ending === null ? [{ id: 'kraken', text: lines.line('kraken.mission'), picture: 'cannon', at: { x: kr.now.head.x, z: kr.now.head.z }, hint: lines.line('kraken.hint') }] : []));
    const k = kr.now;
    sayTold(st, kr, k);
    const voyage = seaOf(st.stage)?.voyage;
    if (!k || !voyage) {
      hideAll(st);
      hideSpear(st);
      claimFlesh(st.stage, null);
      drawInked(st, false);
      if (st.hand) st.hand.root.hidden = true;
      st.hit = false;
      return;
    }
    const her = voyage.boat;
    const t = signals.time.seconds;
    st.hidden = false;
    armsFor(st, k, t);
    for (let i = 0; i < k.arms.length; i++) drawArm(st, st.arms[i]!, k.arms[i]!, k, her, t, dt);
    for (let i = k.arms.length; i < st.arms.length; i++) for (const h of st.arms[i]!.pieces) h.setMatrix(HIDDEN);
    drawHead(st, k.head, k, her, t, dt);
    drawWarnings(st, k);
    drawChurn(st, k, her, dt);
    drawHand(st, k, kr, her);
    drawSpear(st, k, her, dt);
    drawInked(st, kr.inked);
    claimFlesh(st.stage, fleshAt(st), fleshRay(st));
  },
  dispose(st) {
    for (const a of st.arms) releaseArm(a);
    const hv = st.head;
    if (hv) for (const h of [hv.head, hv.mantle, hv.jaw, ...hv.eyes, ...hv.lids, ...hv.wounds.map((w) => w.h)]) h.release();
    for (const h of [...st.strokes, ...st.idleInks, ...st.inks.map((p) => p.h)]) h.release();
    st.fx.release();
    if (st.spear) for (const h of [st.spear.h, ...st.spear.rope]) h.release();
    st.spear = null;
    st.hand?.root.remove();
    st.unbar?.();
    drawInked(st, false);
    st.untodo?.();
    claimFlesh(st.stage, null);
  },
});

// ── where a ball or her aim meets it ──

const fleshFns = new WeakMap<State, (x: number, z: number) => boolean>();
/** A ball falling at (x, z) strikes it: on an arm's footprint, or round its head. (Made once a drawing.) */
function fleshAt(st: State): (x: number, z: number) => boolean {
  let f = fleshFns.get(st);
  if (!f) {
    f = (x, z) => {
      const kk = st.kr?.now;
      if (!kk) return false;
      const h = kk.head;
      if (Math.hypot(x - h.x, z - h.z) <= KRAKEN.headR * kk.size + 0.6 && (headUp(h) || h.phase === 'sink' || h.phase === 'duck')) return true;
      for (const a of kk.arms) {
        if (!armStands(a) && a.phase !== 'beaten') continue;
        footOf(a, st.foot, kk.size);
        const fx = Math.sin(st.foot.dir), fz = Math.cos(st.foot.dir);
        const along = (x - a.x) * fx + (z - a.z) * fz, across = Math.abs((x - a.x) * fz - (z - a.z) * fx);
        if (along >= -1 && along <= st.foot.long + 1 && across <= KRAKEN.armR * kk.size + 1) return true;
      }
      return false;
    };
    fleshFns.set(st, f);
  }
  return f;
}

const rayFns = new WeakMap<State, Parameters<typeof claimFlesh>[2]>();
/** Where a ray from the eye first meets an arm or its head as drawn. (Made once a drawing.) */
function fleshRay(st: State): Parameters<typeof claimFlesh>[2] {
  let f = rayFns.get(st);
  if (!f) {
    let view: ArmView | null = null;
    const radius = (i: number): number => (view ? pieceR(view, i) * 1.35 + 0.1 : 0.4);
    f = (ox, oy, oz, dx, dy, dz, far, out) => {
      const kk = st.kr?.now;
      if (!kk || kk.ending) return false;
      let best = far, found = false;
      for (let i = 0; i < kk.arms.length && i < st.arms.length; i++) {
        const a = kk.arms[i]!;
        if (!armStands(a)) continue;
        view = st.arms[i]!;
        if (rayOnSpine(view.s, 0, N, radius, ox, oy, oz, dx, dy, dz, best, st.ray)) {
          best = st.ray.t;
          [out.x, out.y, out.z, out.t] = [st.ray.x, st.ray.y, st.ray.z, st.ray.t];
          found = true;
        }
      }
      // Its head: a ball round its middle.
      const hv = st.head;
      if (hv?.shown && headUp(kk.head)) {
        const cx = hv.x, cy = hv.y + 0.6 * hv.scale, cz = hv.z, r = 1.55 * hv.scale;
        const wx = ox - cx, wy = oy - cy, wz = oz - cz;
        const a = dx * dx + dy * dy + dz * dz, b = 2 * (wx * dx + wy * dy + wz * dz), c = wx * wx + wy * wy + wz * wz - r * r;
        const disc = b * b - 4 * a * c;
        if (disc >= 0) {
          const tt = (-b - Math.sqrt(disc)) / (2 * a);
          if (tt > 0 && tt < best) {
            // (The circle stands on its middle, under where the ray met it.)
            [out.x, out.y, out.z, out.t] = [cx + (ox + dx * tt - cx) * 0.5, oy + dy * tt, cz + (oz + dz * tt - cz) * 0.5, tt];
            found = true;
          }
        }
      }
      return found;
    };
    rayFns.set(st, f);
  }
  return f;
}
