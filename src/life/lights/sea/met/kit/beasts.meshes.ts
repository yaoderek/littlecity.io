// The bigger beasts of the sea as drawn (Sea 36), by the hand that drew the dolphins (../../life/sealife.meshes.ts): bodies
// turned through their slices, one ink group a body, fins thin sheets, round soft shapes with one clean outline. Each part
// that moves is a piece of its own, its joint at the origin. All face +Z; sizes in columns.

import { compose, rotationX, rotationY, rotationZ, scaling, translation, type Vec3 } from '@/core/mat4';
import { MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { smoothBall, smoothLathe } from '@/gen/soft';
import { drawTree } from '@/gen/tree/tree.gen';
import { ball } from '@/parts/actors/kit';
import { cached } from '@/parts/lights/art';
import { PALETTE } from '@/style/palette';
import { sloopMesh } from '../../../fighting/foes/sloop/sloop.show';
import { bothSides, fin, LIFE_LOOK, loft, lying, mix, smooth, type Rgb } from '../../life/sealife.meshes';

const HUE = {
  jelly: '#f2a9c8', jellyLow: '#c79be6', jellyHeart: '#ffe3b0',
  shark: '#73808f', sharkFlank: '#93a0ac', sharkBelly: '#eef0ec',
  crab: '#d8694a', crabTop: '#c2553d', crabPale: '#f0b48a', crabTip: '#7c3a33',
  manta: '#46597a', mantaPale: '#a9bccd', mantaBelly: '#f1f3ee',
  ghost: '#cfeee6', ghostDark: '#6fa7a6',
  shell: '#8b8a55', shellRim: '#b3ae78', skin: '#a9b97f', moss: '#a9cf83',
} as const;

// ── the jellyfish ──

/** Its bell: about 1.1 across, its rim on the water at y = 0. */
export const bellMesh = (): MeshData =>
  cached('sea36-bell', () => {
    const b = new MeshBuilder({ ink: 'sea36-bell' });
    b.setPattern(PATTERN.none).setInk('bell').setColor(HUE.jelly);
    smoothLathe(b, [[0.5, -0.1], [0.56, 0], [0.55, 0.12], [0.49, 0.26], [0.37, 0.39], [0.2, 0.46], [0, 0.48]], { segments: 18 });
    // Its four hearts showing through the crown, and a frill of pale scallops round its rim.
    b.setColor(HUE.jellyHeart).setInk('bell');
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      smoothBall(b, Math.sin(a) * 0.2, 0.41, Math.cos(a) * 0.2, 0.1, 0.045, 0.1, 9, 4);
    }
    b.setColor(HUE.jellyLow).setInk('frill');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      smoothBall(b, Math.sin(a) * 0.52, -0.02, Math.cos(a) * 0.52, 0.12, 0.075, 0.12, 7, 4);
    }
    return b.build();
  });
/** Its arms trailing under the water, seen from above (MIST). */
export const trailMesh = (): MeshData =>
  cached('sea36-trail', () => {
    const b = new MeshBuilder({ ink: 'sea36-trail' });
    b.setPattern(MIST).setInk('trail').setColor(HUE.jellyLow);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2, long = 0.95 + 0.35 * Math.sin(i * 2.4), s = Math.sin(a), c = Math.cos(a);
      const p = (r: number, side: number, bend: number): [number, number] => [s * r + c * (side + bend), c * r - s * (side + bend)];
      lying(b, [p(0.4, -0.06, 0), p(0.7, -0.05, 0.08), p(long, 0, 0.02), p(0.7, 0.05, 0.08), p(0.4, 0.06, 0)]);
    }
    return b.build();
  });
/** A round of light on the water, 1 in radius, brightest in the middle (MIST: three rounds, one over another). */
export const haloMesh = (): MeshData =>
  cached('sea36-halo', () => {
    const b = new MeshBuilder({ ink: 'sea36-halo' });
    b.setPattern(MIST).setInk('halo').setColor('#ffd9e6');
    for (const [r, y] of [[1, 0], [0.74, 0.004], [0.5, 0.008]] as const) lying(b, Array.from({ length: 22 }, (_, i) => [Math.sin((i / 22) * Math.PI * 2) * r, Math.cos((i / 22) * Math.PI * 2) * r] as [number, number]), y);
    return b.build();
  });

// ── the shark ──

const sharkSkin = (v: number): Rgb => mix(mix(HUE.shark, HUE.sharkFlank, smooth(0.6, 0, v)), HUE.sharkBelly, smooth(-0.1, -0.45, v));
export const SHARK_HINGE: Vec3 = [0, 0.01, -0.72];
/** About 2.1 long, blunt and heavy, one tall fin. */
export const sharkMesh = (): MeshData =>
  cached('sea36-shark', () => {
    const b = new MeshBuilder({ ink: 'sea36-shark' });
    b.setPattern(PATTERN.none).setInk('body');
    loft(b, [
      [0.98, 0.004, 0.004, 0.004, 0.03], [0.95, 0.07, 0.045, 0.04, 0.03], [0.84, 0.15, 0.1, 0.09, 0.02], [0.66, 0.205, 0.16, 0.15, 0.005],
      [0.42, 0.235, 0.215, 0.19, 0], [0.14, 0.235, 0.23, 0.2, 0], [-0.16, 0.2, 0.2, 0.175, 0], [-0.44, 0.14, 0.145, 0.13, 0], [-0.66, 0.08, 0.09, 0.085, 0.005], [-0.76, 0.05, 0.06, 0.055, 0.01], [-0.79, 0.004, 0.004, 0.004, 0.01],
    ], sharkSkin, 14);
    const dark = mix(HUE.shark, PALETTE.ink, 0.12);
    fin(b, [[0, 0.17, 0.3], [0, 0.36, 0.16], [0, 0.56, -0.02], [0, 0.62, -0.12], [0, 0.55, -0.13], [0, 0.38, -0.1], [0, 0.18, -0.16]], dark);
    fin(b, [[0, 0.1, -0.46], [0, 0.19, -0.56], [0, 0.09, -0.57]], dark);
    for (const s of [-1, 1]) {
      fin(b, [[s * 0.18, -0.08, 0.42], [s * 0.38, -0.14, 0.24], [s * 0.6, -0.2, 0], [s * 0.42, -0.15, 0.06], [s * 0.2, -0.09, 0.14]], dark, HUE.sharkFlank);
      // Gills, an eye.
      b.setColor(dark).setInk('body');
      for (let i = 0; i < 3; i++) smoothBall(b, s * (0.215 + i * 0.004), 0.02, 0.5 - i * 0.07, 0.022, 0.08, 0.014, 6, 4);
    }
    b.setColor(PALETTE.ink);
    for (const s of [-1, 1]) ball(b, s * 0.155, 0.055, 0.78, 0.022, 0.026, 0.026, 7, 4);
    return b.build();
  });
export const sharkTailMesh = (): MeshData =>
  cached('sea36-shark-tail', () => {
    const b = new MeshBuilder({ ink: 'sea36-shark' });
    b.setPattern(PATTERN.none).setInk('body');
    loft(b, [[0.05, 0.004, 0.004, 0.004], [0.03, 0.055, 0.062, 0.058], [-0.12, 0.034, 0.044, 0.04], [-0.2, 0.004, 0.004, 0.004]], sharkSkin, 8);
    fin(b, [[0, 0, -0.1], [0, 0.18, -0.24], [0, 0.44, -0.46], [0, 0.4, -0.34], [0, 0.18, -0.28], [0, 0.02, -0.25], [0, -0.14, -0.3], [0, -0.26, -0.36], [0, -0.14, -0.2]].map(([x, y, z]) => [x, y, z] as Vec3), mix(HUE.shark, PALETTE.ink, 0.12));
    return b.build();
  });
export const sharkUnderMesh = (): MeshData =>
  cached('sea36-shark-under', () => {
    const b = new MeshBuilder({ ink: 'sealife-under' });
    b.setColor(LIFE_LOOK.under).setPattern(MIST).setInk('under');
    lying(b, [[0, 0.1], ...bothSides([[0, 0.98], [0.15, 0.84], [0.23, 0.42], [0.2, -0.16], [0.08, -0.66], [0.04, -0.95]])]);
    for (const s of [-1, 1]) lying(b, [[s * 0.16, 0.42], [s * 0.6, 0], [s * 0.18, 0.14]]);
    return b.build();
  });

// ── the crab ──

/** The crab's shell, legs and eyes: about 3 across, standing with its belly just over y = 0. */
export const crabMesh = (): MeshData =>
  cached('sea36-crab', () => {
    const b = new MeshBuilder({ ink: 'sea36-crab' });
    b.setPattern(PATTERN.none);
    // Legs first: four a side, each bent once, down into the water.
    b.setInk('legs');
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const z = 0.42 - i * 0.34, out = 1.72 - Math.abs(i - 1.3) * 0.16;
        const knee: Vec3 = [s * out * 0.82, 0.66 - i * 0.05, z * 1.25], foot: Vec3 = [s * out, -0.45, z * 1.7], hip: Vec3 = [s * 0.8, 0.32, z * 0.8];
        limb(b, hip, knee, 0.15, 0.12, HUE.crab);
        limb(b, knee, foot, 0.12, 0.05, HUE.crab);
      }
    // Its broad shell, pale beneath, with a ridge of low knobs and a few barnacles.
    b.setInk('shell');
    loft(b, [
      [0.86, 0.02, 0.01, 0.01, 0.42], [0.8, 0.5, 0.1, 0.1, 0.42], [0.62, 0.92, 0.26, 0.2, 0.43], [0.32, 1.2, 0.42, 0.26, 0.44], [0, 1.24, 0.5, 0.28, 0.45],
      [-0.32, 1.08, 0.45, 0.26, 0.44], [-0.6, 0.78, 0.3, 0.2, 0.43], [-0.8, 0.4, 0.13, 0.12, 0.42], [-0.86, 0.02, 0.01, 0.01, 0.42],
    ], (v) => mix(mix(HUE.crabTop, HUE.crab, smooth(0.9, 0.2, v)), HUE.crabPale, smooth(0, -0.4, v)), 20);
    b.setColor(mix(HUE.crabTop, PALETTE.ink, 0.1));
    for (const [x, z, r] of [[-0.62, 0.1, 0.13], [-0.32, -0.12, 0.16], [0, -0.2, 0.18], [0.32, -0.12, 0.16], [0.62, 0.1, 0.13], [-0.2, 0.25, 0.1], [0.2, 0.25, 0.1]] as const) smoothBall(b, x, 0.93 - x * x * 0.28 - z * z * 0.35, z, r, 0.05, r, 9, 3);
    b.setInk('barnacles').setColor('#efe6cf');
    for (const [x, z, r] of [[-0.75, -0.25, 0.09], [-0.62, -0.38, 0.065], [0.5, -0.42, 0.08], [0.82, 0.02, 0.06]] as const) smoothLatheAt(b, x, 0.86 - x * x * 0.3 - z * z * 0.4, z, [[r, 0], [r * 0.8, r * 0.7], [r * 0.4, r * 0.8], [0, r * 0.5]]);
    // Eyes on stalks.
    for (const s of [-1, 1]) {
      b.setInk('stalks');
      limb(b, [s * 0.2, 0.55, 0.74], [s * 0.25, 0.86, 0.86], 0.05, 0.045, HUE.crab);
      b.setInk('eyes').setColor(PALETTE.foam);
      smoothBall(b, s * 0.25, 0.92, 0.87, 0.1, 0.11, 0.1, 10, 6);
      b.setInk('pupils').setColor(PALETTE.ink);
      smoothBall(b, s * 0.25, 0.92, 0.94, 0.055, 0.065, 0.045, 8, 5);
    }
    return b.build();
  });
function smoothLatheAt(b: MeshBuilder, x: number, y: number, z: number, p: [number, number][]): void {
  b.at(translation(x, y, z), () => void smoothLathe(b, p, { segments: 8 }));
}
/** A round limb from a to c, its half width going from r0 to r1. */
function limb(b: MeshBuilder, a: Vec3, c: Vec3, r0: number, r1: number, colour: Rgb | string): void {
  const dx = c[0] - a[0], dy = c[1] - a[1], dz = c[2] - a[2], l = Math.hypot(dx, dy, dz);
  b.at(compose(translation(a[0], a[1], a[2]), rotationY(Math.atan2(dx, dz)), rotationX(Math.acos(dy / l))), () => {
    b.setColor(colour);
    smoothLathe(b, [[0, -r0 * 0.9], [r0 * 0.75, -r0 * 0.6], [r0, 0], [(r0 + r1) / 2, l * 0.55], [r1, l], [r1 * 0.7, l + r1 * 0.6], [0, l + r1 * 0.9]], { segments: 9 });
  });
}
/** Where a claw's arm turns on the shell (its right one; the left mirrors x). */
export const CRAB_SHOULDER: Vec3 = [0.86, 0.45, 0.5];
/** A claw and its arm, reaching along +Z from the shoulder at the origin; the right claw is the greater. */
export const clawMesh = (side: 1 | -1): MeshData =>
  cached(`sea36-claw-${side}`, () => {
    const b = new MeshBuilder({ ink: `sea36-claw-${side}` }), k = side === 1 ? 1.15 : 0.95;
    b.setPattern(PATTERN.none).setInk('claw');
    limb(b, [0, 0, 0], [side * 0.3, 0.05, 0.5], 0.17, 0.15, HUE.crab);
    b.at(compose(translation(side * 0.28, 0.05, 0.56), rotationY(-side * 0.55), scaling(k)), () => {
      const skin = (v: number, u: number): Rgb => mix(mix(HUE.crabTop, HUE.crab, smooth(0.8, 0, v)), HUE.crabTip, smooth(0.35, 0.05, u));
      // The palm with its upper finger, and the lower one a little open.
      loft(b, [[0.98, 0.01, 0.01, 0.01, 0.16], [0.86, 0.07, 0.07, 0.06, 0.17], [0.62, 0.14, 0.14, 0.08, 0.16], [0.4, 0.23, 0.24, 0.24, 0.05], [0.18, 0.25, 0.26, 0.27, 0], [-0.02, 0.17, 0.17, 0.17, 0], [-0.1, 0.01, 0.01, 0.01, 0]], skin, 12);
      loft(b, [[0.84, 0.01, 0.01, 0.01, -0.13], [0.74, 0.06, 0.05, 0.06, -0.14], [0.54, 0.11, 0.07, 0.11, -0.13], [0.36, 0.15, 0.1, 0.14, -0.1], [0.24, 0.01, 0.01, 0.01, -0.08]], skin, 10);
    });
    return b.build();
  });
/** The rock it throws. */
export const rockMesh = (): MeshData =>
  cached('sea36-rock', () => {
    const b = new MeshBuilder({ ink: 'sea36-rock' });
    b.setPattern(PATTERN.rock).setInk('rock').setColor('#b7a78e');
    b.at(compose(rotationZ(0.4), rotationX(0.3)), () => b.lathe([[0.2, -0.36], [0.4, -0.2], [0.46, 0.04], [0.34, 0.27], [0.14, 0.36]], { segments: 7, capBottom: true, capTop: true }));
    return b.build();
  });
/** The crab's shape under the water, and sand stirred round it (MIST). */
export const crabUnderMesh = (): MeshData =>
  cached('sea36-crab-under', () => {
    const b = new MeshBuilder({ ink: 'sealife-under' });
    b.setColor(LIFE_LOOK.under).setPattern(MIST).setInk('under');
    lying(b, Array.from({ length: 20 }, (_, i) => [Math.sin((i / 20) * Math.PI * 2) * 1.5, Math.cos((i / 20) * Math.PI * 2) * 1.05] as [number, number]));
    return b.build();
  });

// ── the manta ──

const mantaSkin = (v: number): Rgb => mix(HUE.manta, HUE.mantaBelly, smooth(-0.05, -0.35, v));
/** Its body: head fins, a thin long tail; the wings are pieces of their own. About 2.4 long without the tail. */
export const mantaMesh = (): MeshData =>
  cached('sea36-manta', () => {
    const b = new MeshBuilder({ ink: 'sea36-manta' });
    b.setPattern(PATTERN.none).setInk('body');
    loft(b, [
      [1.02, 0.3, 0.004, 0.004, 0], [0.98, 0.42, 0.07, 0.06, 0], [0.74, 0.56, 0.17, 0.13, 0], [0.4, 0.62, 0.23, 0.17, 0], [0, 0.56, 0.22, 0.16, 0], [-0.4, 0.42, 0.16, 0.12, 0], [-0.78, 0.22, 0.09, 0.07, 0], [-1, 0.07, 0.04, 0.035, 0], [-1.5, 0.03, 0.022, 0.02, 0.01], [-2.3, 0.004, 0.004, 0.004, 0.03],
    ], mantaSkin, 18);
    // The pale marks over its shoulders, the two horns of its mouth, its eyes.
    b.setColor(HUE.mantaPale);
    for (const s of [-1, 1]) smoothBall(b, s * 0.34, 0.185, 0.42, 0.2, 0.03, 0.26, 10, 3);
    for (const s of [-1, 1]) limb(b, [s * 0.36, 0, 0.92], [s * 0.3, -0.03, 1.36], 0.09, 0.05, HUE.manta);
    b.setColor(PALETTE.ink);
    for (const s of [-1, 1]) ball(b, s * 0.49, 0.06, 0.83, 0.03, 0.035, 0.04, 7, 4);
    return b.build();
  });
/** Where a wing turns on its body. */
export const MANTA_ROOT: Vec3 = [0.5, 0.03, 0.25];
/** A wing reaching out along ±X from its root at the origin, a long swept triangle 2.1 out, thick at the root. */
export const wingMesh = (side: 1 | -1): MeshData =>
  cached(`sea36-wing-${side}`, () => {
    const b = new MeshBuilder({ ink: 'sea36-manta' });
    b.setPattern(PATTERN.none).setInk('body');
    // Turned through its slices from root to tip (a loft along x).
    const slices: [number, number, number][] = [[-0.06, 0.74, 0.16], [0.35, 0.66, 0.13], [0.8, 0.52, 0.095], [1.25, 0.35, 0.06], [1.65, 0.19, 0.035], [1.95, 0.08, 0.02], [2.1, 0.01, 0.006]];
    b.at(rotationY((side * Math.PI) / 2), () =>
      loftAt(b, slices.map(([x, half, thick]) => ({ z: x, half, thick, back: -(0.1 + 0.42 * (Math.max(0, x) / 2.1) ** 1.5) * side * -1, up: 0.05 * (x / 2.1) })), side));
    return b.build();
  });
/** A thin tapering wing through slices along +Z, each `half` wide across x about `back`. */
function loftAt(b: MeshBuilder, s: { z: number; half: number; thick: number; back: number; up: number }[], side: number): void {
  const seg = 14, P: Vec3[][] = s.map((q) => Array.from({ length: seg }, (_, j) => {
    const a = (j / seg) * Math.PI * 2;
    return [q.back + Math.sin(a) * q.half, q.up + Math.cos(a) * q.thick, q.z] as Vec3;
  }));
  const N = (j: number): Vec3 => {
    const a = (j / seg) * Math.PI * 2, x = Math.sin(a) * 0.25, y = Math.cos(a), l = Math.hypot(x, y);
    return [x / l, y / l, 0.05];
  };
  const C = (j: number, i: number): Rgb => {
    const v = Math.cos((j / seg) * Math.PI * 2);
    return mix(mantaSkin(v), HUE.mantaPale, v > 0 ? smooth(0.75, 1, i / (s.length - 1)) * 0.7 : 0);
  };
  void side;
  for (let i = 0; i + 1 < s.length; i++)
    for (let j = 0; j < seg; j++) {
      const k = (j + 1) % seg;
      b.quad(P[i]![j]!, P[i + 1]![j]!, P[i + 1]![k]!, P[i]![k]!, { normals: [N(j), N(j), N(k), N(k)], colors: [C(j, i), C(j, i + 1), C(k, i + 1), C(k, i)] });
    }
}
export const mantaUnderMesh = (): MeshData =>
  cached('sea36-manta-under', () => {
    const b = new MeshBuilder({ ink: 'sealife-under' });
    b.setPattern(MIST).setInk('under').setColor(mix(LIFE_LOOK.under, HUE.manta, 0.5));
    lying(b, [[0, 0.1], ...bothSides([[0, 1], [0.42, 0.98], [0.7, 0.72], [1.4, 0.45], [2.55, -0.2], [2.0, -0.28], [1.2, -0.38], [0.5, -0.55], [0.12, -1], [0.04, -2.2]])]);
    b.setColor(HUE.mantaPale);
    for (const s of [-1, 1]) lying(b, Array.from({ length: 10 }, (_, i) => [s * 0.36 + Math.sin((i / 10) * Math.PI * 2) * 0.2, 0.42 + Math.cos((i / 10) * Math.PI * 2) * 0.27] as [number, number]), 0.004);
    return b.build();
  });

// ── the ghost ship ──

/** The wreckers' sloop, torn, bled of its colour to a cold pale green; `mist`: the same as a wash one sees through. */
export const ghostMesh = (mist: boolean): MeshData =>
  cached(`sea36-ghost-${mist ? 1 : 0}`, () => {
    const from = sloopMesh(4, false), color = new Uint8Array(from.color.length), a = mix(HUE.ghostDark, HUE.ghost, 0.15), c = mix(HUE.ghost, HUE.ghost, 1);
    for (let i = 0; i < color.length; i += 3) {
      const l = Math.min(1, (0.3 * from.color[i]! + 0.55 * from.color[i + 1]! + 0.15 * from.color[i + 2]!) / 185), k = Math.sqrt(l);
      for (let q = 0; q < 3; q++) color[i + q] = Math.round(a[q]! + (c[q]! - a[q]!) * k);
    }
    return { ...from, color, ...(mist ? { pattern: new Uint8Array(from.pattern.length).fill(MIST) } : {}) };
  });
/** Its lantern's light, a ball of it. */
/** Its stern lantern on a crooked post, the foot of the post at the origin. */
export const lanternMesh = (): MeshData =>
  cached('sea36-lantern', () => {
    const b = new MeshBuilder({ ink: 'sea36-lantern' });
    b.setPattern(PATTERN.none).setInk('post');
    limb(b, [0, -0.3, 0.1], [0, 0.42, -0.06], 0.04, 0.03, HUE.ghostDark);
    limb(b, [0, 0.42, -0.06], [0, 0.46, -0.3], 0.03, 0.02, HUE.ghostDark);
    b.setColor(HUE.ghostDark);
    smoothBall(b, 0, 0.41, -0.3, 0.09, 0.035, 0.09, 8, 4);
    smoothBall(b, 0, 0.13, -0.3, 0.075, 0.03, 0.075, 8, 4);
    b.setPattern(PATTERN.glow).setInk('light').setColor('#b8fff0');
    smoothBall(b, 0, 0.27, -0.3, 0.095, 0.125, 0.095, 10, 6);
    return b.build();
  });
/** The light about it (MIST), 1 in radius. */
export const gleamMesh = (): MeshData =>
  cached('sea36-gleam', () => {
    const b = new MeshBuilder({ ink: 'sea36-halo' });
    b.setPattern(MIST).setInk('halo').setColor('#d6fff5');
    smoothBall(b, 0, 0, 0, 1, 1, 1, 14, 9);
    return b.build();
  });
/** A bank of fog standing on the water, facing +Z, 1 wide and about 1 high: soft rounded heads, a lower one before a higher (MIST). */
export const bankMesh = (look: 0 | 1): MeshData =>
  cached(`sea36-bank-${look}`, () => {
    const b = new MeshBuilder({ ink: 'sea36-bank' });
    b.setPattern(MIST).setInk('bank');
    const heads: [number, number, number][][] = look
      ? [[[-0.36, 0.3, 0.2], [-0.1, 0.55, 0.26], [0.2, 0.42, 0.22], [0.4, 0.2, 0.17]], [[-0.3, 0.16, 0.18], [0.02, 0.24, 0.2], [0.32, 0.12, 0.2]]]
      : [[[-0.4, 0.18, 0.17], [-0.18, 0.4, 0.22], [0.14, 0.6, 0.25], [0.38, 0.28, 0.2]], [[-0.34, 0.1, 0.18], [-0.04, 0.2, 0.2], [0.28, 0.22, 0.19]]];
    heads.forEach((row, layer) => {
      b.setColor(layer ? '#f7f3ea' : '#e9ece8');
      // (Its foot is rounded too, hanging just over the water: a straight one read as a painted board.)
      const N = 48, end = Math.max(...row.map(([cx, , r]) => cx + r)), start = Math.min(...row.map(([cx, , r]) => cx - r)), mid = (start + end) / 2, half = (end - start) / 2;
      const round = (x: number): number => Math.sqrt(Math.max(0, 1 - ((x - mid) / half) ** 2)) ** 0.7;
      const top = (x: number): number => row.reduce((y, [cx, cy, r]) => (Math.abs(x - cx) < r ? Math.max(y, cy + Math.sqrt(r * r - (x - cx) ** 2)) : y), 0.12);
      const foot = (x: number): number => 0.1 - 0.05 * Math.abs(Math.sin(((x - start) / (end - start)) * Math.PI * (4 + layer)));
      const at = (x: number): [number, number] => [0.12 + (foot(x) - 0.12) * round(x), 0.12 + (top(x) - 0.12) * round(x)];
      const z = layer * 0.03, n: Vec3 = [0, 0.3, 0.954];
      for (let i = 0; i < N; i++) {
        const x0 = start + ((end - start) * i) / N, x1 = start + ((end - start) * (i + 1)) / N, [a0, b0] = at(x0), [a1, b1] = at(x1);
        b.quad([x0, a0, z], [x1, a1, z], [x1, b1, z], [x0, b0, z], { normals: [n, n, n, n] });
      }
    });
    return b.build();
  });

// ── the old turtle ──

/** Its shell with the islet on it, its waterline at y = 0: about 5.4 across, 6.2 long. */
export const isletMesh = (): MeshData =>
  cached('sea36-islet', () => {
    const b = new MeshBuilder({ ink: 'sea36-islet' });
    b.setPattern(PATTERN.none).setInk('shell');
    // The rim, broad and low; the dome over it, scutes in rows.
    loft(b, [[3.1, 0.02, 0.01, 0.01, 0.05], [2.95, 1.1, 0.16, 0.25, 0.05], [2.3, 2.0, 0.26, 0.4, 0.05], [1.2, 2.6, 0.32, 0.5, 0.05], [0, 2.72, 0.34, 0.5, 0.05], [-1.3, 2.45, 0.3, 0.5, 0.05], [-2.4, 1.6, 0.22, 0.4, 0.05], [-3, 0.6, 0.12, 0.2, 0.05], [-3.1, 0.02, 0.01, 0.01, 0.05]], (v) => mix(HUE.shellRim, HUE.shell, smooth(0.2, 0.9, v)), 28);
    b.setInk('dome');
    loft(b, [[2.55, 0.02, 0.01, 0.01, 0.2], [2.4, 0.85, 0.4, 0.1, 0.2], [1.8, 1.65, 0.95, 0.1, 0.2], [0.9, 2.15, 1.35, 0.1, 0.2], [0, 2.28, 1.48, 0.1, 0.2], [-0.9, 2.1, 1.34, 0.1, 0.2], [-1.8, 1.55, 0.95, 0.1, 0.2], [-2.4, 0.8, 0.4, 0.1, 0.2], [-2.55, 0.02, 0.01, 0.01, 0.2]], (v) => mix(HUE.shell, mix(HUE.shell, PALETTE.ink, 0.14), smooth(0.2, 0.8, v)), 28);
    // Scutes: plates round its side, each its own soft shield.
    b.setInk('scutes').setColor(mix(HUE.shell, HUE.shellRim, 0.45));
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) / 12) * Math.PI * 2, x = Math.sin(a) * 1.93, z = Math.cos(a) * 2.13;
      b.at(compose(translation(x, 0.82, z), rotationY(Math.atan2(x, z)), rotationX(0.95)), () => smoothBall(b, 0, 0, 0, 0.44, 0.09, 0.42, 6, 3));
    }
    // The meadow grown over its top, a lip of sand round it.
    b.setInk('sand').setPattern(PATTERN.sand).setColor(PALETTE.sand);
    b.at(compose(translation(0, 1.36, 0), scaling(1.55, 1, 1.72)), () => void smoothLathe(b, [[1.02, -0.14], [1, 0.04], [0.9, 0.14], [0, 0.2]], { segments: 22 }));
    b.setInk('meadow').setPattern(PATTERN.grass).setColor(PALETTE.grass);
    b.at(compose(translation(-0.05, 1.44, -0.12), scaling(1.32, 1, 1.42)), () => void smoothLathe(b, [[1.02, 0], [0.99, 0.12], [0.85, 0.2], [0, 0.32]], { segments: 20 }));
    for (const [species, x, z, s, seed] of [['cypress', -0.75, -0.55, 1.35, 11], ['round-tree', 0.55, -0.7, 1.5, 7], ['cypress', -0.2, -1, 1.1, 5], ['round-tree', -0.55, 0.35, 1.15, 23], ['bush', 0.85, 0.15, 0.95, 3], ['bush', 0.1, -0.25, 0.8, 9]] as const)
      b.at(compose(translation(x, 1.62, z), scaling(s)), () => drawTree(b, species, seed));
    return b.build();
  });
/** Where its neck comes out from under the rim, and its flippers (front ones; the hind ones at −z, mirrored in x). */
export const TURTLE_NECK: Vec3 = [0, 0.05, 2.75];
/** Its old head: a heavy brow, a beak, a kind eye. */
export const turtleHeadMesh = (): MeshData =>
  cached('sea36-turtle-head', () => {
    const b = new MeshBuilder({ ink: 'sea36-turtle-head' });
    b.setPattern(PATTERN.none).setInk('head');
    const skin = (v: number, u: number): Rgb => mix(mix(HUE.skin, mix(HUE.shell, PALETTE.ink, 0.05), smooth(0.3, 0.95, v) * 0.8), '#e3e2bf', Math.max(smooth(-0.2, -0.7, v), smooth(0.12, 0, u) * 0.4));
    loft(b, [[2.12, 0.01, 0.01, 0.01, 0.74], [2.06, 0.13, 0.12, 0.13, 0.76], [1.86, 0.33, 0.3, 0.24, 0.82], [1.56, 0.45, 0.42, 0.3, 0.86], [1.22, 0.44, 0.4, 0.32, 0.8], [0.9, 0.35, 0.31, 0.32, 0.6], [0.5, 0.36, 0.32, 0.36, 0.33], [0, 0.44, 0.36, 0.4, 0.1], [-0.4, 0.01, 0.01, 0.01, 0]], skin, 16);
    for (const s of [-1, 1]) {
      b.setInk('eye').setColor(PALETTE.ink);
      smoothBall(b, s * 0.38, 0.95, 1.68, 0.07, 0.09, 0.09, 9, 6);
      b.setInk('head').setColor(mix(HUE.shell, PALETTE.ink, 0.08));
      b.at(compose(translation(s * 0.36, 1.05, 1.66), rotationZ(-s * 0.5)), () => smoothBall(b, 0, 0, 0, 0.13, 0.055, 0.18, 9, 4));
    }
    // Its mouth's line.
    b.setInk('mouth').setColor(mix(HUE.shell, PALETTE.ink, 0.4));
    for (const s of [-1, 1]) limb(b, [s * 0.05, 0.72, 2.07], [s * 0.36, 0.74, 1.62], 0.016, 0.012, mix(HUE.shell, PALETTE.ink, 0.4));
    return b.build();
  });
/** A flipper lying along ±X from its shoulder at the origin, 2.3 out. */
export const flipperMesh = (side: 1 | -1): MeshData =>
  cached(`sea36-flipper-${side}`, () => {
    const b = new MeshBuilder({ ink: 'sea36-flipper' });
    b.setPattern(PATTERN.none).setInk('flipper');
    b.at(rotationY((side * Math.PI) / 2), () =>
      loft(b, [[2.3, 0.02, 0.01, 0.01, -0.05], [2.1, 0.2, 0.05, 0.05, -0.04], [1.5, 0.42, 0.09, 0.09, 0], [0.8, 0.5, 0.13, 0.13, 0.02], [0.2, 0.42, 0.16, 0.16, 0], [-0.1, 0.02, 0.02, 0.02, 0]], (v) => mix(HUE.skin, HUE.shell, smooth(0.1, 0.9, v) * 0.7), 12));
    return b.build();
  });
export const turtleUnderMesh = (): MeshData =>
  cached('sea36-turtle-under', () => {
    const b = new MeshBuilder({ ink: 'sealife-under' });
    b.setColor(LIFE_LOOK.turtleUnder).setPattern(MIST).setInk('under');
    lying(b, Array.from({ length: 26 }, (_, i) => [Math.sin((i / 26) * Math.PI * 2) * 3.1, Math.cos((i / 26) * Math.PI * 2) * 3.5] as [number, number]));
    return b.build();
  });
