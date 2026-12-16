// The kraken as it is seen (Fighting, order 14), drawn from its rules (./kraken.rules.ts) and nothing else:
//
//   the churn      the water round her churns: bubbles and rings of foam, puffs of its ink (a soft wash, the mist's)
//   its arms       great arms in the game's own manner: flat coral over a pale underside, a row of cream suckers, one
//                  ink line round each. Each rises out of the water unfurling, sways with its tip curled over toward
//                  her, rears back over the spot it will strike (the foe's red ring on the water drawing tight there),
//                  whips down across the water with a great splash, lies a moment, lifts again; a hit makes it flinch
//                  in a spray and a puff of ink; beaten it curls tight and sinks in a swirl of ink.
//   its head       a great dome, its eyes just over the water while its arms fight, swimming after her; with its
//                  arms beaten it rears up out of the sea, and its last hit drives it under, its eyes shut.
//   words          the helm's caption "Kraken!" as it rises; the first time, Free build's tutorial hand over the arm
//                  nearest her with "Shoot its arms" until her first hit; its head up; driven off; "New: Kraken hide";
//                  given up. And a Missions row "Drive off the kraken" while it is up.
//
// The balls her guns and her fleet fire at it are theirs to draw; a hit on it is drawn here (./flesh.ts keeps their
// splinters off flesh). A blow that falls on a ship of hers throws her splinters (sea/acts/gun.show.ts's).
// Caps: six arms of nine pieces and their suckers, one head, two lids, one ring of 40 strokes, eight puffs of ink, about
// thirty passing bubbles and splashes.

import { SEA_Y } from '@/core/grid';
import type { Mat4Like, Vec3 } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { airborne, MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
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
import { flat } from '@/parts/actors/boats/hull';
import { dab, lump, mixColor, tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { PALETTE, RAMPS } from '@/style/palette';
import { claimFlesh } from './flesh';
import lines from './kraken.lines';
import kraken, { armStands, KRAKEN, type Arm, type Head, type Kraken, type KrakenNow, type KrakenTold } from './kraken.rules';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];

/** Its colours: a warm coral skin (the roofs' red, a little mauve), a pale coral underside, cream suckers. */
const SKIN = mixColor(PALETTE.redDark, RAMPS.roof[4]!, 0.28);
const SKIN_DARK = mixColor(SKIN, PALETTE.ink, 0.22);
const BELLY = RAMPS.wall[2]!;
const SUCKER = mixColor(PALETTE.white, BELLY, 0.25);
const IRIS = mixColor(PALETTE.yellow, RAMPS.roof[2]!, 0.35), PUPIL = PALETTE.ink;
/** Its ink in the water (a soft wash, never inked). */
const INK_CLOUD = mixColor(PALETTE.ink, RAMPS.roof[4]!, 0.25);
/** The foe's red and the pale line under it (the duel's ring round her: where a foe's blow will fall). */
const FOE_RED = '#c8362f', UNDER = '#fff1d6';

/** An arm: pieces, its length (world units: about two of her boats' lengths standing), the radius at its foot, the taper a piece. */
const ARM = { pieces: 12, length: 5.4, r: 0.5, taper: 0.845, overlap: 0.1 } as const;
/** The ring where a blow falls: strokes, the radius when it is first laid and at the blow (columns). */
const RING = { strokes: 40, wide: 2.4, tight: 0.8, lift: 0.05 } as const;
/** Seconds: a flinch; a told thing's drawing; the caption; the hide's line after the win's. */
const FLINCH = 0.5;
const SAY = 4;

// ── meshes ──

/** A quad's two triangles, its normal from the ring's middle. */
function band(b: MeshBuilder, a: Vec3, c: Vec3, d: Vec3, e: Vec3, n: Vec3[]): void {
  b.quad(a, c, d, e, { normals: n as [Vec3, Vec3, Vec3, Vec3] });
}

/**
 * One piece of an arm: a tapering round from y = −overlap to 1 + overlap, radius 1 at its foot, `taper` at its top;
 * the coral skin round its back, the pale underside toward +Z, two suckers on it. Scaled by its frame (x, z: radius;
 * y: length). `tip`: closes to a rounded point.
 */
function pieceMesh(ink: string, tip: boolean): MeshData {
  return cached(`kraken-piece-${ink}-${tip ? 'tip' : 'mid'}`, () => {
    const b = new MeshBuilder({ ink: `kraken-${ink}` });
    b.setPattern(airborne(PATTERN.none)).setInk('arm');
    const sides = 12;
    const y0 = -ARM.overlap, y1 = 1 + ARM.overlap;
    const r1 = tip ? 0.04 : ARM.taper;
    const ys = tip ? [y0, 0.35, 0.7, 1.0] : [y0, y1];
    const rs = tip ? [1, 0.82, 0.5, r1] : [1 + (1 - ARM.taper) * ARM.overlap, ARM.taper - (1 - ARM.taper) * ARM.overlap];
    for (let k = 0; k + 1 < ys.length; k++) {
      for (let j = 0; j < sides; j++) {
        const a0 = (j / sides) * Math.PI * 2, a1 = ((j + 1) / sides) * Math.PI * 2;
        // (The underside: the quads facing +Z.)
        const mid = (a0 + a1) / 2;
        b.setColor(Math.cos(mid - Math.PI / 2) > 0.42 ? BELLY : SKIN);
        const p = (a: number, y: number, r: number): Vec3 => [Math.cos(a) * r, y, Math.sin(a) * r];
        const nn = (a: number): Vec3 => [Math.cos(a), 0.15, Math.sin(a)];
        band(b, p(a1, ys[k]!, rs[k]!), p(a0, ys[k]!, rs[k]!), p(a0, ys[k + 1]!, rs[k + 1]!), p(a1, ys[k + 1]!, rs[k + 1]!), [nn(a1), nn(a0), nn(a0), nn(a1)]);
      }
    }
    if (tip) {
      b.setColor(SKIN);
      lump(b, 0, 1.0, 0, r1 * 1.6, 0.06, r1 * 1.6, { seg: 6, rings: 3 });
    }
    // The suckers: cream rounds on the underside, a ring of ink each.
    b.setColor(SUCKER).setInk('sucker');
    const at = tip ? [0.25, 0.6] : [0.22, 0.68];
    for (const y of at) {
      const r = tip ? 1 - y * 0.6 : 1 - (1 - ARM.taper) * y;
      lump(b, 0, y, r * 0.93, 0.36 * r, 0.17, 0.14 * r, { seg: 8, rings: 3, normal: [0, 0.2, 1] });
    }
    return b.build();
  });
}

/** Where its eyes sit on its head (its own frame, +Z its front), and how far each looks out to its side. */
export const EYES = { x: 0.74, y: 0.8, z: 0.95, out: 0.42, r: 0.52 } as const;

/** Its head: a great dome leaning back over a broad brow, two big eyes looking forward (+Z), darker spots on its crown. */
function headMesh(): MeshData {
  return cached('kraken-head', () => {
    const b = new MeshBuilder({ ink: 'kraken-head' });
    b.setPattern(airborne(PATTERN.none));
    b.setColor(SKIN).setInk('mantle');
    // The mantle, a round bulb back and up; the face under it, broad and low.
    lump(b, 0, 0.95, -0.75, 1.45, 1.6, 1.45, { seg: 16, rings: 10 });
    lump(b, 0, 0.32, 0.2, 1.55, 0.8, 1.25, { seg: 16, rings: 7 });
    // Its body under the face, going down into the sea (reared up, it never floats over the water).
    lump(b, 0, -1.3, -0.2, 1.45, 1.9, 1.3, { seg: 14, rings: 7 });
    // Round darker spots on the crown.
    b.setColor(SKIN_DARK);
    for (const [ux, uy, uz, r] of [[0.45, 0.85, 0.1, 0.2], [-0.35, 0.9, -0.3, 0.24], [0.75, 0.5, -0.45, 0.18], [-0.8, 0.45, 0.05, 0.16], [0.1, 0.7, -0.75, 0.2]] as const) {
      const l = Math.hypot(ux, uy, uz);
      const nx = ux / l, ny = uy / l, nz = uz / l;
      b.push();
      b.translate(nx * 1.45 * 1.0, 0.95 + ny * 1.6 * 1.0, -0.75 + nz * 1.45 * 1.0);
      dab(b, 0, 0, 0, r, [nx, ny, nz], 9, 0.02);
      b.pop();
    }
    for (const side of [-1, 1]) {
      b.push();
      b.translate(side * EYES.x, EYES.y, EYES.z);
      b.rotateY(side * EYES.out);
      // The eye: all gold, as the octopus's is, a long dark pupil across it and a glint, in a darker socket.
      b.setColor(SKIN_DARK).setInk('mantle');
      lump(b, 0, 0, -0.16, EYES.r * 1.12, EYES.r * 1.1, EYES.r * 0.85, { seg: 16, rings: 8 });
      b.setColor(IRIS).setInk(`eye${side}`);
      lump(b, 0, 0, 0, EYES.r, EYES.r, EYES.r * 0.8, { seg: 16, rings: 8 });
      b.setColor(PUPIL).setInk(`pupil${side}`);
      lump(b, 0, -0.02, EYES.r * 0.76, 0.34, 0.1, 0.06, { seg: 12, rings: 3, normal: [0, 0, 1] });
      b.setColor(PALETTE.white).setInk(`glint${side}`);
      lump(b, -side * 0.17, 0.2, EYES.r * 0.72, 0.075, 0.075, 0.04, { seg: 8, rings: 3, normal: [0, 0, 1] });
      // A heavy brow over it, low toward the middle: it frowns.
      b.setColor(SKIN_DARK).setInk('brow');
      tube(b, [[side * 0.5, EYES.r * 1.0, 0.0], [side * 0.05, EYES.r * 0.95, 0.33], [-side * 0.38, EYES.r * 0.66, 0.42]], [0.06, 0.095, 0.05], { seg: 8, capStart: true, capEnd: true });
      b.pop();
    }
    return b.build();
  });
}

/** A lid: a skin-coloured cap over an eye at the origin looking along +Z, shut when not turned (turned up, it opens). */
function lidMesh(): MeshData {
  return cached('kraken-lid', () => {
    const b = new MeshBuilder({ ink: 'kraken-lid' });
    b.setPattern(airborne(PATTERN.none)).setColor(SKIN).setInk('lid');
    lump(b, 0, 0, 0, EYES.r * 1.06, EYES.r * 1.06, EYES.r * 0.98, { seg: 14, rings: 8, facing: [0, 0.1, 1], cut: -0.02 });
    return b.build();
  });
}

/** A puff of ink in the water: a soft dark wash, a wavering round of radius 1 lifted a little in the middle. */
function inkMesh(): MeshData {
  return cached('kraken-ink', () => {
    const b = new MeshBuilder({ ink: 'kraken-ink' });
    b.setColor(INK_CLOUD).setPattern(MIST).setInk('ink');
    lump(b, 0, 0, 0, 1, 0.45, 1, { seg: 18, rings: 5 });
    return b.build();
  });
}

/** A bubble: a small pale round with its ink line. */
function bubbleMesh(): MeshData {
  return cached('kraken-bubble', () => {
    const b = new MeshBuilder({ ink: 'kraken-bubble' });
    b.setColor(PALETTE.foam).setPattern(airborne(PATTERN.none)).setInk('bubble');
    lump(b, 0, 0, 0, 1, 0.8, 1, { seg: 8, rings: 4 });
    return b.build();
  });
}

/** One stroke of the blow's ring: a unit length along X lying flat, the foe's red over the pale line (the duel's). */
function ringStrokeMesh(): MeshData {
  return cached('kraken-ring-stroke', () => {
    const b = new MeshBuilder({ ink: 'kraken-ring' });
    b.setPattern(airborne(PATTERN.none)).setInk('ring');
    const strip = (w: number, y: number): Vec3[] => [[-0.5, y, -w / 2], [0.5, y, -w / 2], [0.5, y, w / 2], [-0.5, y, w / 2]];
    b.setColor(UNDER);
    flat(b, strip(0.085, 0), [0, 1, 0]);
    b.setColor(FOE_RED);
    flat(b, strip(0.038, 0.012), [0, 1, 0]);
    return b.build();
  });
}

// ── the arm's pose ──

/** A point of a spine, written in place. */
type P3 = [number, number, number];
const v3 = (): P3 => [0, 0, 0];

/**
 * The spine bent in its own upright plane: from its foot (y), each piece leaning `a + b·u + c·u³` from upright toward
 * `face` (u: 0 at the foot, 1 at the tip), swaying `w` across; lengths from ARM.
 */
function bent(out: P3[], x: number, y: number, z: number, face: [number, number], len: number, a: number, b: number, c: number, sway: (u: number) => number): void {
  const n = ARM.pieces, l = len / n;
  const sx = face[1], sz = -face[0];
  out[0]![0] = x;
  out[0]![1] = y;
  out[0]![2] = z;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const th = a + b * u + c * u * u * u;
    const w = sway(u);
    const p = out[i]!, q = out[i + 1]!;
    q[0] = p[0] + l * (Math.sin(th) * face[0] + w * sx);
    q[1] = p[1] + l * Math.cos(th);
    q[2] = p[2] + l * (Math.sin(th) * face[1] + w * sz);
  }
}

/** The spine lying across the water from its foot over `aim` and on: an arch out of the sea, then flat along it. */
function lying(out: P3[], x: number, z: number, aim: { x: number; z: number }, len: number): void {
  const n = ARM.pieces;
  const dx = aim.x - x, dz = aim.z - z, d = Math.hypot(dx, dz) || 1;
  const fx = dx / d, fz = dz / d;
  // (Its length laid out: the arch takes some, the rest lies on the water past the spot.)
  const span = Math.min(len * 0.92, d + 1.4);
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    // (Out of the water in a low hump near its foot, then along the water, its tip turned up a little.)
    const hump = 1.05 * Math.exp(-(((u - 0.2) / 0.17) ** 2));
    const tip = u > 0.8 ? 0.35 * ((u - 0.8) / 0.2) ** 2 : 0;
    const p = out[i]!;
    p[0] = x + fx * span * u;
    p[1] = SEA_Y + 0.08 - 0.5 * (1 - Math.min(1, u * 6)) + hump + tip;
    p[2] = z + fz * span * u;
  }
}

function blend(out: P3[], a: P3[], b: P3[], k: number): void {
  for (let i = 0; i < out.length; i++) for (let j = 0; j < 3; j++) out[i]![j] = a[i]![j]! + (b[i]![j]! - a[i]![j]!) * k;
}

/** Writes a piece's frame: its foot at p, its length along p→q, its underside toward `face` as near as it goes. */
function pieceFrame(out: number[], p: P3, q: P3, face: [number, number], r: number): void {
  let yx = q[0] - p[0], yy = q[1] - p[1], yz = q[2] - p[2];
  const len = Math.hypot(yx, yy, yz) || 1e-4;
  yx /= len;
  yy /= len;
  yz /= len;
  // X across the arm (its side), square to the piece; Z = X × Y (the underside).
  let xx = face[1], xy = 0, xz = -face[0];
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
  out[12] = p[0]; out[13] = p[1]; out[14] = p[2]; out[15] = 1;
}

// ── state ──

interface ArmView {
  pieces: InstanceHandle[];
  /** Its facing now (radians, turned smoothly toward what it wants). */
  yaw: number;
  spine: P3[];
  a: P3[];
  b: P3[];
  /** The phase last seen, and its hits (a new hit flinches it and sprays). */
  phase: string;
  taken: number;
  /** Seconds since its foam ring was last left. */
  foam: number;
  /** Seconds since it last broke the water (rising or diving: one splash). */
  broke: number;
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
  head: InstanceHandle | null;
  lids: InstanceHandle[];
  /** The head's facing (radians) and where it was drawn. */
  headYaw: number;
  headAt: { x: number; y: number; z: number } | null;
  /** The churn's middle (between her and its head). */
  middle: { x: number; z: number } | null;
  ring: InstanceHandle[];
  seenTold: WeakSet<KrakenTold>;
  /** Seconds since a bubble last came up. */
  bubble: number;
  bubbles: number;
  /** The tutorial hand the first time, and whether her first hit came. */
  hand: { root: HTMLElement; hand: HTMLElement; say: HTMLElement } | null;
  hit: boolean;
  untodo: (() => void) | null;
  /** Lines said to come later (seconds, text). */
  later: { in: number; text: string; ui: string; life: number }[];
  /** Puffs of ink on the water, and their spare handles. */
  inks: { h: InstanceHandle; x: number; z: number; r: number; life: number; age: number }[];
  idleInks: InstanceHandle[];
}

const armInk = (n: number, i: number): string => `arm${(n * 7 + i) % 12}`;

function hide(st: State): void {
  for (const a of st.arms) for (const h of a.pieces) h.setMatrix(HIDDEN);
  st.head?.setMatrix(HIDDEN);
  for (const h of st.lids) h.setMatrix(HIDDEN);
  for (const h of st.ring) h.setMatrix(HIDDEN);
  st.middle = null;
}

/** The arms' handles for kraken `n` (each its own ink, so two arms crossing keep their lines). */
function armsFor(st: State, k: KrakenNow): void {
  if (st.n === k.n && st.arms.length >= k.arms.length) return;
  for (const a of st.arms) for (const h of a.pieces) h.release();
  st.arms = k.arms.map((a) => ({
    pieces: Array.from({ length: ARM.pieces }, (_, i) => st.stage.spawnMesh(pieceMesh(armInk(k.n, a.i), i === ARM.pieces - 1), HIDDEN)),
    yaw: 0,
    spine: Array.from({ length: ARM.pieces + 1 }, v3),
    a: Array.from({ length: ARM.pieces + 1 }, v3),
    b: Array.from({ length: ARM.pieces + 1 }, v3),
    phase: '',
    taken: 0,
    foam: 0,
    broke: 0,
  }));
  st.n = k.n;
}

/** Turn `from` toward `to` (radians) by at most `step`. */
function turnTo(from: number, to: number, step: number): number {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return from + Math.max(-step, Math.min(step, d));
}

/** Its length (each arm a little different). */
const lengthOf = (i: number): number => ARM.length * (0.92 + ((i * 37) % 10) / 60);

/** Draws one arm as its rules say it is now. */
function drawArm(st: State, view: ArmView, a: Arm, k: KrakenNow, her: { x: number; z: number }, t: number, dt: number): void {
  const len = lengthOf(a.i);
  // (Standing, each curls a little to one side of her, so from her helm its curve is seen, never end on.)
  const want = a.aim ? Math.atan2(a.aim.x - a.x, a.aim.z - a.z) : Math.atan2(her.x - a.x, her.z - a.z) + (a.i % 2 === 0 ? 0.75 : -0.75);
  if (view.phase === '') view.yaw = want;
  view.yaw = turnTo(view.yaw, want, dt * (a.phase === 'rear' ? 3 : 1.6));
  const face: [number, number] = [Math.sin(view.yaw), Math.cos(view.yaw)];
  const ph = a.i * 1.7 + k.n;
  const sway = (amp: number, speed = 1) => (u: number) => amp * Math.sin(t * 1.15 * speed + ph - u * 2.6) * u;
  // A flinch: thrown back, shivering, for FLINCH seconds after a hit.
  const since = k.t - a.hitAt;
  const flinch = since >= 0 && since < FLINCH ? Math.sin((since / FLINCH) * Math.PI) : 0;
  const shiver = flinch > 0 ? flinch * 0.08 * Math.sin(since * 60) : 0;
  const idle = (out: P3[], y: number, extra = 0): void =>
    bent(out, a.x, y, a.z, face, len, -0.12 - flinch * 0.55 + 0.07 * Math.sin(t * 0.7 + ph), 0.5 + 0.12 * Math.sin(t * 0.9 + ph * 1.3), 1.05 + extra + 0.22 * Math.sin(t * 0.8 + ph), (u) => sway(0.2)(u) + shiver);
  const foot = SEA_Y - 0.4;
  const s = view.spine;
  const p = a.pt;
  let shown = true;
  switch (a.phase) {
    case 'wait':
    case 'under':
    case 'gone':
      shown = false;
      break;
    case 'rise': {
      // Out of the water tip first, nearly straight, then bending over toward her as it stands.
      const e = easeOut(clamp01(p / KRAKEN.rise));
      const y = foot - (1 - e) * (len + 0.6);
      idle(view.b, y);
      bent(view.a, a.x, y, a.z, face, len, 0.05, 0.1, 0.35, (u) => sway(0.1)(u));
      blend(s, view.a, view.b, easeInOut(clamp01((e - 0.35) / 0.65)));
      break;
    }
    case 'up':
      idle(s, foot);
      break;
    case 'rear': {
      const e = easeInOut(clamp01(p / (KRAKEN.rear * 0.7)));
      idle(view.a, foot);
      // Reared back and tall over the spot, tip coiled, trembling as it gathers.
      const tremble = 0.035 * Math.sin(t * 38 + ph) * clamp01(p / KRAKEN.rear);
      bent(view.b, a.x, foot + 0.3, a.z, face, len * 1.08, -0.28 + tremble - flinch * 0.4, 0.25, 2.1, (u) => sway(0.08, 2)(u) + shiver);
      blend(s, view.a, view.b, e);
      break;
    }
    case 'slam': {
      const e = easeIn(clamp01(p / KRAKEN.slam));
      bent(view.a, a.x, foot + 0.3, a.z, face, len * 1.08, -0.28, 0.25, 2.1, () => 0);
      lying(view.b, a.x, a.z, a.aim ?? { x: a.x + face[0] * 4, z: a.z + face[1] * 4 }, len);
      blend(s, view.a, view.b, e);
      break;
    }
    case 'lie': {
      lying(s, a.x, a.z, a.aim ?? { x: a.x + face[0] * 4, z: a.z + face[1] * 4 }, len);
      // (A slow writhe as it lies there.)
      for (let i = 2; i <= ARM.pieces; i++) s[i]![1] += 0.06 * Math.sin(t * 5 + i * 0.9) * (i / ARM.pieces);
      break;
    }
    case 'lift': {
      const e = easeInOut(clamp01(p / KRAKEN.lift));
      lying(view.a, a.x, a.z, a.aim ?? { x: a.x + face[0] * 4, z: a.z + face[1] * 4 }, len);
      idle(view.b, foot);
      blend(s, view.a, view.b, e);
      break;
    }
    case 'dive': {
      const e = easeIn(clamp01(p / KRAKEN.dive));
      idle(s, foot - e * (len + 0.6), e * 2);
      break;
    }
    case 'beaten': {
      // Curls tight, shudders, and goes under slowly.
      const e = clamp01(p / KRAKEN.beaten);
      const shud = 0.12 * Math.sin(p * 30) * (1 - e);
      bent(s, a.x, foot - easeIn(e) * (len + 0.8), a.z, face, len, -0.3 + shud - 0.4 * (1 - Math.min(1, p * 4)), 0.9, 1.6 + e * 2.6, () => shud * 0.5);
      break;
    }
    default:
      shown = false;
  }
  if (!shown) {
    for (const h of view.pieces) h.setMatrix(HIDDEN);
  } else {
    let r = ARM.r * (0.95 + (a.i % 3) * 0.05);
    for (let i = 0; i < ARM.pieces; i++) {
      const q = s[i + 1]!, pp = s[i]!;
      // (A piece wholly under the water is not drawn.)
      if (pp[1] < SEA_Y - 0.9 && q[1] < SEA_Y - 0.9) view.pieces[i]!.setMatrix(HIDDEN);
      else {
        pieceFrame(st.m, pp, q, face, r);
        view.pieces[i]!.setMatrix(st.m);
      }
      r *= ARM.taper;
    }
  }
  // ── what it does to the water ──
  view.foam += dt;
  view.broke += dt;
  const stands = a.phase === 'up' || a.phase === 'rear' || a.phase === 'lift';
  if (stands && view.foam > 1.1) {
    view.foam = 0;
    wakeRing(st.stage, a.x, a.z, 0.55, 2.2, 1.6);
  }
  if (a.phase !== view.phase) {
    if ((a.phase === 'rise' && p < 0.3) || a.phase === 'dive') {
      // Breaking the water: a splash and a ring.
      splashAt(st.fx, st.stage, a.x, a.z, 0.9);
      wakeRing(st.stage, a.x, a.z, 0.6, 3.2, 2.2);
    }
    if (a.phase === 'beaten') {
      inkPuff(st, a.x, a.z, 1.0, 2.4);
      splashAt(st.fx, st.stage, a.x, a.z, 1.1);
    }
    view.phase = a.phase;
  }
  if (a.taken !== view.taken) {
    // A hit: a spray off it, and a puff of its ink in the water at its foot.
    if (a.taken > view.taken) {
      const mid = s[3] ?? [a.x, SEA_Y + 1.5, a.z];
      spray(st, mid[0], mid[1], mid[2]);
      inkPuff(st, a.x, a.z, 1.1, 1.8);
    }
    view.taken = a.taken;
  }
}

/** A spray off its skin where a ball strikes: pale drops thrown out and falling into the sea. */
function spray(st: State, x: number, y: number, z: number): void {
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + x, sp = 0.9 + (i % 3) * 0.4, up = 1.8 + (i % 2) * 1.0, r = 0.09 + (i % 3) * 0.03;
    st.fx.play('bubble', bubbleMesh, 0.9, (t, m) => {
      const s = t * 0.9;
      place(x + Math.cos(a) * sp * s, Math.max(SEA_Y - 0.2, y + up * s - 4.9 * s * s), z + Math.sin(a) * sp * s, 0, r, r, r, m);
    });
  }
}

/** A puff of ink spreading on the water and fading (a soft wash: its opacity is its handle's). */
function inkPuff(st: State, x: number, z: number, r: number, life: number): void {
  if (st.inks.length >= 8) return;
  const h = st.idleInks.pop() ?? st.stage.spawnMesh(inkMesh(), HIDDEN);
  st.inks.push({ h, x, z, r, life, age: 0 });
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
    const k = p.r * 0.75 * (0.35 + easeOut(t) * 1.0);
    p.h.setMatrix(place(p.x, SEA_Y + 0.04, p.z, p.x, k, k * 0.3, k, st.m));
    p.h.setParams(0.2 * Math.min(1, t * 6) * (1 - t) ** 1.8);
  }
  st.inks.length = kept;
}

/** The head as its rules say it is now. */
function drawHead(st: State, h: Head, k: KrakenNow, her: { x: number; z: number }, t: number, dt: number): void {
  const head = (st.head ??= st.stage.spawnMesh(headMesh(), HIDDEN));
  if (st.lids.length === 0) st.lids = [st.stage.spawnMesh(lidMesh(), HIDDEN), st.stage.spawnMesh(lidMesh(), HIDDEN)];
  const want = Math.atan2(her.x - h.x, her.z - h.z);
  if (!st.headAt) st.headYaw = want;
  st.headYaw = turnTo(st.headYaw, want, dt * 0.9);
  const p = h.pt;
  // How far out of the water (0: eyes just over it, lurking; 1: reared up), and its lean back.
  let up = 0, dy = 0, shut = 0;
  const bob = 0.06 * Math.sin(t * 1.3 + k.n);
  switch (h.phase) {
    case 'lurk':
      // (Coming up out of the churn at first.)
      dy = -2.6 * (1 - easeOut(clamp01((k.t - KRAKEN.churn * 0.5) / 1.6)));
      break;
    case 'dive':
      dy = -2.8 * easeIn(clamp01(p / KRAKEN.dive));
      break;
    case 'rise':
      up = easeInOut(clamp01(p / KRAKEN.headRise));
      break;
    case 'up':
      up = 1;
      break;
    case 'sink': {
      const e = clamp01(p / KRAKEN.headSink);
      up = 1 - easeIn(e);
      dy = -3.4 * easeIn(e);
      shut = clamp01(p / 0.5);
      break;
    }
    default:
      head.setMatrix(HIDDEN);
      for (const l of st.lids) l.setMatrix(HIDDEN);
      st.headAt = null;
      return;
  }
  const since = k.t - h.hitAt;
  const flinch = since >= 0 && since < FLINCH ? Math.sin((since / FLINCH) * Math.PI) : 0;
  const lean = up * 0.22 - flinch * 0.25;
  const scale = 1.3;
  const y = SEA_Y - EYES.y * scale + 0.42 + up * 2.4 + dy + bob;
  fly(h.x, y, h.z, st.headYaw, lean, 0.04 * Math.sin(t * 0.6 + k.n), scale, st.m);
  head.setMatrix(st.m);
  // Lids: open (turned up into its brow), a slow blink now and then, shut as it goes under.
  const blink = Math.max(0, Math.sin(t * 0.37 + k.n * 2.1) - 0.985) / 0.015;
  const close = Math.max(shut, blink, flinch * 0.6);
  for (let i = 0; i < 2; i++) {
    // (Open, the lid is not drawn: it comes down over the eye only to blink or shut.)
    if (close < 0.04) {
      st.lids[i]!.setMatrix(HIDDEN);
      continue;
    }
    const side = i === 0 ? -1 : 1;
    const open = 1.5 * (1 - close);
    mulInto(st.m3, st.m, fly(side * EYES.x, EYES.y, EYES.z, side * EYES.out, open, 0, 1, st.m2));
    st.lids[i]!.setMatrix(st.m3);
  }
  const at = { x: h.x, y, z: h.z };
  if (h.phase === 'rise' && p < dt * 1.5) {
    splashAt(st.fx, st.stage, h.x, h.z, 1.6);
    wakeRing(st.stage, h.x, h.z, 1.4, 3, 2.6);
  }
  if (h.phase === 'sink' && p < dt * 1.5) {
    inkPuff(st, h.x, h.z, 1.6, 3);
    splashAt(st.fx, st.stage, h.x, h.z, 1.8);
    wakeRing(st.stage, h.x, h.z, 1.6, 3.4, 3);
  }
  if (st.headAt && Math.hypot(at.x - st.headAt.x, at.z - st.headAt.z) > 0.02 && st.bubble > 0.35 && h.phase === 'lurk') wakeRing(st.stage, h.x, h.z, 1.2, 1.8, 1.4);
  if (h.taken > 0 && (st.headAt as { taken?: number } | null)?.taken !== h.taken) {
    if (since >= 0 && since < dt * 2) {
      spray(st, h.x, y + 1.4, h.z);
      inkPuff(st, h.x, h.z, 1.6, 2);
    }
  }
  st.headAt = at;
}

/** The ring where the rearing arm's blow will fall: wide as it rears, tight as it comes down. */
function drawRing(st: State, k: KrakenNow): void {
  const a = k.arms.find((x) => (x.phase === 'rear' || x.phase === 'slam') && x.aim);
  if (!a || !a.aim) {
    for (const h of st.ring) h.setMatrix(HIDDEN);
    return;
  }
  if (st.ring.length === 0) st.ring = Array.from({ length: RING.strokes }, () => st.stage.spawnMesh(ringStrokeMesh(), HIDDEN));
  const k0 = a.phase === 'slam' ? 1 : clamp01(a.pt / KRAKEN.rear);
  const rad = RING.wide + (RING.tight - RING.wide) * easeInOut(k0);
  const len = 2 * rad * Math.sin(Math.PI / RING.strokes) * 1.06;
  for (let i = 0; i < RING.strokes; i++) {
    const ang = (i / RING.strokes) * Math.PI * 2;
    st.ring[i]!.setMatrix(place(a.aim.x + Math.cos(ang) * rad, SEA_Y + RING.lift, a.aim.z + Math.sin(ang) * rad, Math.PI / 2 - ang, len, 1, 1, st.m));
  }
}

/** The churn round the fight: bubbles coming up and rings of foam, thick as it rises, a few after; a puff of its ink at first. */
function drawChurn(st: State, k: KrakenNow, her: { x: number; z: number }, dt: number): void {
  const ending = k.ending !== null;
  const mx = k.head.x * 0.5 + her.x * 0.5, mz = k.head.z * 0.5 + her.z * 0.5;
  if (!st.middle) {
    st.middle = { x: mx, z: mz };
    for (let i = 0; i < 4; i++) inkPuff(st, her.x + Math.cos(i * 1.7 + k.n) * 3.5, her.z + Math.sin(i * 1.7 + k.n) * 3.5, 1.4, 3);
  }
  st.middle.x += (mx - st.middle.x) * Math.min(1, dt * 0.8);
  st.middle.z += (mz - st.middle.z) * Math.min(1, dt * 0.8);
  const r = 7;
  st.bubble += dt;
  const every = k.t < KRAKEN.churn + 1 ? 0.05 : ending ? 0.6 : 0.3;
  while (st.bubble > every) {
    st.bubble -= every;
    const n = st.bubbles++;
    const ang = n * 2.39996, rr = r * Math.sqrt((n * 0.618034) % 1);
    const x = st.middle.x + Math.cos(ang) * rr, z = st.middle.z + Math.sin(ang) * rr;
    const size = 0.08 + ((n * 7) % 5) * 0.025;
    st.fx.play('bubble', bubbleMesh, 0.9, (t, m) => {
      const s = t < 0.75 ? easeOut(t / 0.75) : 1 - (t - 0.75) / 0.25;
      place(x, SEA_Y - 0.02 + t * 0.12, z, 0, size * s, size * s * 0.85, size * s, m);
    });
    if (n % 4 === 0) wakeRing(st.stage, x, z, 0.3, 2.6, 1.4);
  }
}

/** Free build's tutorial hand over the arm nearest her, with its few words, the first time until her first hit. */
function drawHand(st: State, k: KrakenNow, kr: Kraken, her: { x: number; z: number }): void {
  const want = kr.won === 0 && !st.hit && k.ending === null;
  const view = appView();
  const near = want ? k.arms.filter((a) => armStands(a) && a.phase !== 'rise').sort((a, b) => Math.hypot(a.x - her.x, a.z - her.z) - Math.hypot(b.x - her.x, b.z - her.z))[0] : undefined;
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
  const view2 = view as Parameters<typeof seenOnScreen>[0];
  // (Its fingertip at the arm's foot, where her circle goes: the hand bounces there.)
  const [sx, sy] = seenOnScreen(view2, [near.x, SEA_Y + 0.5, near.z]);
  const size = 56;
  const host = st.hand.root.getBoundingClientRect();
  const x = sx - (host.left || 0), y = sy - (host.top || 0);
  st.hand.hand.style.transform = `translate(${Math.round(x - size * 0.475)}px, ${Math.round(y - size * 0.95)}px)`;
  const w = st.hand.say.offsetWidth || 120;
  st.hand.say.style.transform = `translate(${Math.round(x - w / 2)}px, ${Math.round(y - size - 34)}px)`;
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
        caption(st, lines.line('kraken.won'));
        break;
      case 'hide':
        st.later.push({ in: 1.2, text: lines.line('kraken.hide'), ui: 'kraken-hide', life: 7 });
        break;
      case 'fled':
        sayAtSea({ ui: 'kraken', text: lines.line('kraken.fled'), x: 0, y: 0, z: 0, life: SAY }, st.stage);
        break;
      case 'hit':
        st.hit = true;
        break;
      case 'blow': {
        // Her ship struck: her splinters fly, and the sea leaps where it fell.
        const b = seaOf(st.stage)?.voyage.boat;
        splashAt(st.fx, st.stage, tl.x, tl.z, 1.5);
        if (b) splintersAt(st.fx, (b.x + tl.x) / 2, (b.z + tl.z) / 2, 6, SEA_Y + 0.6);
        wakeRing(st.stage, tl.x, tl.z, 1, 3.4, 2.2);
        break;
      }
      case 'miss': {
        // Across the water: splashes down its length, and a ring.
        splashAt(st.fx, st.stage, tl.x, tl.z, 1.6);
        const a = k?.arms.find((x) => x.aim && Math.hypot(x.aim.x - tl.x, x.aim.z - tl.z) < 0.01);
        if (a) {
          for (const u of [0.45, 0.75]) splashAt(st.fx, st.stage, a.x + (tl.x - a.x) * u, a.z + (tl.z - a.z) * u, 0.9);
        }
        wakeRing(st.stage, tl.x, tl.z, 1.1, 3.6, 2.4);
        break;
      }
      default:
        break;
    }
  }
}

export default defineSystem<State>({
  id: 'lights.fighting.kraken',
  order: 46,
  create: (ctx) => ({
    stage: ctx.stage,
    fx: new Fx(ctx.stage),
    m: new Array<number>(16).fill(0),
    m2: new Array<number>(16).fill(0),
    m3: new Array<number>(16).fill(0),
    n: 0,
    arms: [],
    head: null,
    lids: [],
    headYaw: 0,
    headAt: null,
    middle: null,
    ring: [],
    seenTold: new WeakSet(),
    bubble: 0,
    bubbles: 0,
    hand: null,
    hit: false,
    untodo: null,
    later: [],
    inks: [],
    idleInks: [],
  }),
  update(st, dt, signals) {
    const empire = empireOf(st.stage);
    const kr = empire ? contentOf(empire, kraken) : null;
    st.fx.step(dt);
    drawInks(st, dt);
    for (const l of st.later) l.in -= dt;
    for (const l of st.later.filter((x) => x.in <= 0)) sayAtSea({ ui: l.ui, text: l.text, x: 0, y: 0, z: 0, life: l.life }, st.stage);
    st.later = st.later.filter((x) => x.in > 0);
    if (!kr) {
      hide(st);
      return;
    }
    // (The page handle, for scripts and tests: `window.__lc.kraken`, its rules' api.)
    const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
    if (lc && lc.kraken !== kr) lc.kraken = kr;
    // The Missions row while it is up (the logbook's hook).
    st.untodo ??= addTodos(st.stage, () => (kr.now && kr.now.ending === null ? [{ id: 'kraken', text: lines.line('kraken.mission'), picture: 'cannon', at: { x: kr.now.head.x, z: kr.now.head.z }, hint: lines.line('kraken.hint') }] : []));
    const k = kr.now;
    sayTold(st, kr, k);
    const voyage = seaOf(st.stage)?.voyage;
    if (!k || !voyage) {
      hide(st);
      claimFlesh(st.stage, null);
      if (st.hand) st.hand.root.hidden = true;
      st.hit = false;
      return;
    }
    const her = { x: voyage.boat.x, z: voyage.boat.z };
    const t = signals.time.seconds;
    armsFor(st, k);
    for (let i = 0; i < k.arms.length; i++) drawArm(st, st.arms[i]!, k.arms[i]!, k, her, t, dt);
    for (let i = k.arms.length; i < st.arms.length; i++) for (const h of st.arms[i]!.pieces) h.setMatrix(HIDDEN);
    drawHead(st, k.head, k, her, t, dt);
    drawRing(st, k);
    drawChurn(st, k, her, dt);
    drawHand(st, k, kr, her);
    // Where a ball strikes flesh: an arm's foot (or its body lying on the water), its head.
    claimFlesh(st.stage, (x, z) => {
      const kk = kr.now;
      if (!kk) return false;
      if (Math.hypot(x - kk.head.x, z - kk.head.z) <= KRAKEN.headR + 0.6 && (kk.head.phase === 'up' || kk.head.phase === 'rise' || kk.head.phase === 'sink')) return true;
      return kk.arms.some((a) => (armStands(a) || a.phase === 'beaten') && Math.hypot(x - a.x, z - a.z) <= KRAKEN.armR + 1.2);
    });
  },
  dispose(st) {
    for (const a of st.arms) for (const h of a.pieces) h.release();
    st.head?.release();
    for (const h of [...st.lids, ...st.ring, ...st.idleInks, ...st.inks.map((p) => p.h)]) h.release();
    st.fx.release();
    st.hand?.root.remove();
    st.untodo?.();
    claimFlesh(st.stage, null);
  },
});
