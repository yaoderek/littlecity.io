// The sea's life as drawn (Look 03, redone from Life 01): what the Free game has no drawing of. Its gulls and sheep
// are the Free game's own (./seabirds.ts, the 'sheep' actor); its splashes are the Free game's own spout and rings.
//
// Drawn as the Free game's birds and animals are: each body one smooth turned shape in one ink group (one clean
// outline, no line between back and belly: the two read by colour, blended down the flank), fins thin sheets seen
// from both sides, a dark dot of an eye. A body that must bend is two pieces hinged where it bends (a dolphin's and a
// whale's tail stock, a seal's neck, a turtle's flippers), as a bird's wings turn about its shoulders: both pieces
// share an ink group, so the joint shows no line. Sizes in columns; every one faces +Z.
//
//   dolphin        body (beak, melon, curved fin, flippers) and tail (stock and flukes), hinged; about 1.25 long
//   whale          a humpback: body (long flippers, small hump of a fin) and tail (stock and broad flukes); 4.4 long
//   under          a body seen under the water: a soft dark wash lying on the surface (MIST), in the swimmer's outline
//   turtle         the shell's dome and the head, which break the surface; under it (MIST) its body and its flippers
//   reef fish      one bright little fish under the surface (MIST); a school is six of them, each swimming its own way
//   fish           a fish out of the water: deep-bodied, a forked tail, a fin on its back; a catch's colours
//   flying fish    a slim blue fish, its long wings spread
//   seal           a plump grey seal on its rock: body, and neck and head (hinged: it looks round, it lifts its nose)
//   floe           a flat slab of ice, three shapes

import type { Vec3 } from '@/core/mat4';
import { airborne, MIST } from '@/gen/airborne';
import { MeshBuilder, parseColor, PATTERN, type MeshData } from '@/gen/mesh';
import { ball } from '@/parts/actors/kit';
import { cached } from '@/parts/lights/art';
import { PALETTE } from '@/style/palette';

type Rgb = [number, number, number];

/** The sea's life's own colours, from the game's palette: soft and warm, never saturated past its sea. */
export const LIFE_LOOK = {
  dolphin: '#7d9bb6',
  dolphinFlank: '#a9c0d0',
  dolphinBelly: '#f1f3ee',
  whale: '#5d6f86',
  whaleFlank: '#73859a',
  whaleBelly: '#e4e8e4',
  under: '#4f7fa6',
  turtleShell: '#8b8a55',
  turtleRim: '#b3ae78',
  turtleSkin: '#a9b97f',
  turtleUnder: '#587f6c',
  flyingFish: '#6f9fd0',
  flyingBelly: '#eef4f6',
  flyingWing: '#d9ecf5',
  seal: '#a39c92',
  sealBack: '#8a8379',
  sealBelly: '#d9d2c4',
  floe: '#f7fbff',
  floeSide: '#cfe7f0',
  reef: ['#ffb44f', '#ffd96e', '#57cfc4'],
} as const;

const UP: Vec3 = [0, 1, 0];

function mix(a: string | Rgb, b: string | Rgb, t: number): Rgb {
  const [ar, ag, ab] = typeof a === 'string' ? parseColor(a) : a;
  const [br, bg, bb] = typeof b === 'string' ? parseColor(b) : b;
  const k = Math.max(0, Math.min(1, t));
  return [Math.round(ar + (br - ar) * k), Math.round(ag + (bg - ag) * k), Math.round(ab + (bb - ab) * k)];
}
const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** One slice across a body: where along it (z), its half-width, how far its top and its belly are from its middle, the middle's height. */
type Slice = readonly [z: number, wide: number, up: number, down: number, y?: number];

/**
 * A body turned through its slices, nose to tail: smooth all over (normals from the skin itself), closed to a point
 * at each end. `colour(v, u)` paints it: v is 1 along the back, 0 on the flank, -1 under the belly; u runs 0 at the
 * first slice to 1 at the last. `square` above 1 flattens the sides and top (a whale's head).
 */
function loft(b: MeshBuilder, slices: readonly Slice[], colour: (v: number, u: number) => Rgb | string, seg = 12, square = 1): void {
  const n = slices.length;
  const pow = (c: number): number => Math.sign(c) * Math.abs(c) ** (1 / square);
  const P: Vec3[][] = [], V: number[] = [];
  for (let j = 0; j < seg; j++) V.push(Math.cos((j / seg) * Math.PI * 2));
  for (let i = 0; i < n; i++) {
    const [z, w, up, down, y = 0] = slices[i]!;
    const ring: Vec3[] = [];
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * Math.PI * 2;
      const s = pow(Math.sin(a)), c = pow(Math.cos(a));
      ring.push([w * s, y + (c >= 0 ? up : down) * c, z]);
    }
    P.push(ring);
  }
  // Each point's normal from its neighbours along the body and round it.
  const N: Vec3[][] = P.map((ring, i) =>
    ring.map((p, j) => {
      const a = P[Math.min(n - 1, i + 1)]![j]!, c = P[Math.max(0, i - 1)]![j]!;
      const e = ring[(j + 1) % seg]!, f = ring[(j + seg - 1) % seg]!;
      const tx = a[0] - c[0], ty = a[1] - c[1], tz = a[2] - c[2];
      const rx = e[0] - f[0], ry = e[1] - f[1], rz = e[2] - f[2];
      let nx = ty * rz - tz * ry, ny = tz * rx - tx * rz, nz = tx * ry - ty * rx;
      const y0 = slices[i]![4] ?? 0;
      if (nx * p[0] + ny * (p[1] - y0) < 0) {
        nx = -nx;
        ny = -ny;
        nz = -nz;
      }
      const l = Math.hypot(nx, ny, nz);
      // (A closed end: its points sit together, so the skin gives no normal there; it faces along the body.)
      return l > 1e-9 ? [nx / l, ny / l, nz / l] : [0, 0, i === 0 ? Math.sign(slices[0]![0] - slices[1]![0]) : Math.sign(slices[n - 1]![0] - slices[n - 2]![0])];
    }),
  );
  const C: (Rgb | string)[][] = P.map((_, i) => V.map((v) => colour(v, i / (n - 1))));
  for (let i = 0; i + 1 < n; i++) {
    for (let j = 0; j < seg; j++) {
      const k = (j + 1) % seg;
      const p0 = P[i]![j]!, p1 = P[i]![k]!, p2 = P[i + 1]![k]!, p3 = P[i + 1]![j]!;
      // Which way round faces out: by the quad's own normal against its skin normal.
      const ux = p2[0] - p0[0], uy = p2[1] - p0[1], uz = p2[2] - p0[2];
      const vx = p3[0] - p1[0], vy = p3[1] - p1[1], vz = p3[2] - p1[2];
      const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
      const m = N[i]![j]!, m2 = N[i + 1]![k]!;
      const out = fx * (m[0] + m2[0]) + fy * (m[1] + m2[1]) + fz * (m[2] + m2[2]);
      if (out >= 0) b.quad(p0, p1, p2, p3, { normals: [N[i]![j]!, N[i]![k]!, N[i + 1]![k]!, N[i + 1]![j]!], colors: [C[i]![j]!, C[i]![k]!, C[i + 1]![k]!, C[i + 1]![j]!] });
      else b.quad(p3, p2, p1, p0, { normals: [N[i + 1]![j]!, N[i + 1]![k]!, N[i]![k]!, N[i]![j]!], colors: [C[i + 1]![j]!, C[i + 1]![k]!, C[i]![k]!, C[i]![j]!] });
    }
  }
}

/**
 * A thin sheet through an outline, seen from both sides (a fin, a fluke): the side that faces up (or, upright, +X) is
 * painted `top`, the other `under`, whichever way round the outline was given.
 */
function fin(b: MeshBuilder, pts: readonly Vec3[], top: Rgb | string, under: Rgb | string = top): void {
  let nx = 0, ny = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!, q = pts[(i + 1) % pts.length]!;
    nx += (p[1] - q[1]) * (p[2] + q[2]);
    ny += (p[2] - q[2]) * (p[0] + q[0]);
  }
  const face = Math.abs(ny) > 1e-9 ? ny : nx;
  const up = face >= 0 ? [...pts] : [...pts].reverse();
  b.setColor(top);
  b.polygon(up);
  b.setColor(under);
  b.polygon(up.reverse());
}

/** A flat shape lying on the water, facing up: from the first point as a fan (the outline must be seen whole from it). */
function lying(b: MeshBuilder, pts: readonly (readonly [number, number])[], y = 0): void {
  for (let i = 1; i + 1 < pts.length; i++) {
    const a: Vec3 = [pts[0]![0], y, pts[0]![1]], c: Vec3 = [pts[i]![0], y, pts[i]![1]], d: Vec3 = [pts[i + 1]![0], y, pts[i + 1]![1]];
    // Counter-clockwise seen from above.
    const cross = (c[2] - a[2]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[2] - a[2]);
    if (cross >= 0) b.tri(a, c, d, { normals: [UP, UP, UP] });
    else b.tri(a, d, c, { normals: [UP, UP, UP] });
  }
}

/** An outline given for one side (x ≥ 0, nose to tail) made whole: down the right side and back up the left. */
function bothSides(half: readonly (readonly [number, number])[]): [number, number][] {
  const out: [number, number][] = half.map(([x, z]) => [x, z]);
  for (let i = half.length - 1; i >= 0; i--) if (half[i]![0] > 1e-6) out.push([-half[i]![0], half[i]![1]]);
  return out;
}

// ── the dolphin ──

/** Where a dolphin's tail turns on its body (the body's frame). */
export const DOLPHIN_HINGE: Vec3 = [0, 0.005, -0.3];

const dolphinSkin = (v: number, u: number): Rgb => {
  // Slate along the back, a paler flank, a cream belly that climbs up under the chin and thins out toward the tail.
  const belly = smooth(-0.05, -0.6, v - 0.25 * smooth(0.3, 0, u) + 0.3 * smooth(0.55, 1, u));
  return mix(mix(LIFE_LOOK.dolphin, LIFE_LOOK.dolphinFlank, smooth(0.6, -0.1, v)), LIFE_LOOK.dolphinBelly, belly);
};

export function dolphinMesh(): MeshData {
  return cached('sealife-dolphin', () => {
    const b = new MeshBuilder({ ink: 'sealife-dolphin' });
    b.setPattern(PATTERN.none).setInk('body');
    loft(b, [
      [0.6, 0.004, 0.004, 0.004, -0.03],
      [0.585, 0.02, 0.016, 0.018, -0.03],
      [0.52, 0.03, 0.023, 0.026, -0.03],
      [0.465, 0.04, 0.032, 0.034, -0.028],
      [0.44, 0.062, 0.07, 0.046, -0.018],
      [0.4, 0.086, 0.098, 0.066, -0.006],
      [0.33, 0.106, 0.114, 0.086, 0],
      [0.22, 0.122, 0.124, 0.102, 0],
      [0.1, 0.128, 0.128, 0.108, 0],
      [-0.02, 0.122, 0.124, 0.104, 0],
      [-0.14, 0.104, 0.112, 0.094, 0.002],
      [-0.24, 0.08, 0.096, 0.08, 0.004],
      [-0.31, 0.058, 0.08, 0.068, 0.005],
      [-0.36, 0.03, 0.045, 0.04, 0.005],
      [-0.375, 0.004, 0.004, 0.004, 0.005],
    ], dolphinSkin, 14);
    // The fin: swept back, hollow behind.
    const dark = mix(LIFE_LOOK.dolphin, PALETTE.ink, 0.1);
    fin(b, [[0, 0.1, 0.08], [0, 0.19, 0.02], [0, 0.255, -0.05], [0, 0.285, -0.115], [0, 0.26, -0.12], [0, 0.2, -0.095], [0, 0.15, -0.105], [0, 0.1, -0.15]], dark);
    // Two flippers, swept back and down.
    for (const s of [-1, 1]) {
      const p = (x: number, y: number, z: number): Vec3 => [s * x, y, z];
      const pts = [p(0.085, -0.07, 0.26), p(0.16, -0.105, 0.22), p(0.235, -0.15, 0.13), p(0.25, -0.165, 0.07), p(0.2, -0.135, 0.09), p(0.14, -0.1, 0.12), p(0.09, -0.075, 0.14)];
      fin(b, pts, dark, mix(LIFE_LOOK.dolphinFlank, LIFE_LOOK.dolphin, 0.3));
    }
    b.setColor(PALETTE.ink);
    for (const s of [-1, 1]) ball(b, s * 0.079, 0.012, 0.39, 0.013, 0.014, 0.014, 6, 4);
    return b.build();
  });
}

/** A dolphin's tail stock and flukes: its hinge at the origin, reaching back along -Z. Turned about X, it beats. */
export function dolphinTailMesh(): MeshData {
  return cached('sealife-dolphin-tail', () => {
    const b = new MeshBuilder({ ink: 'sealife-dolphin' });
    b.setPattern(PATTERN.none).setInk('body');
    const u0 = 0.72;
    loft(b, [
      [0.07, 0.004, 0.004, 0.004, 0],
      [0.05, 0.05, 0.07, 0.06, 0],
      [0, 0.058, 0.08, 0.068, 0],
      [-0.09, 0.04, 0.07, 0.06, 0],
      [-0.18, 0.027, 0.054, 0.048, 0],
      [-0.255, 0.02, 0.034, 0.03, 0],
      [-0.31, 0.012, 0.014, 0.014, 0],
      [-0.335, 0.003, 0.003, 0.003, 0],
    ], (v, u) => dolphinSkin(v, u0 + u * (1 - u0)), 10);
    const dark = mix(LIFE_LOOK.dolphin, PALETTE.ink, 0.1);
    const half: [number, number][] = [[0, -0.24], [0.05, -0.262], [0.13, -0.31], [0.2, -0.365], [0.225, -0.41], [0.15, -0.39], [0.07, -0.365], [0, -0.345]];
    fin(b, bothSides(half).map(([x, z]) => [x, 0, z] as Vec3), dark, mix(LIFE_LOOK.dolphinFlank, LIFE_LOOK.dolphin, 0.4));
    return b.build();
  });
}

/** A dolphin seen under the water: its outline from above, a soft wash on the surface (MIST; param a its strength). About 1.25 long. */
export function underMesh(): MeshData {
  return cached('sealife-under', () => {
    const b = new MeshBuilder({ ink: 'sealife-under' });
    b.setColor(LIFE_LOOK.under).setPattern(MIST).setInk('under');
    // The body from its middle; the flippers and the flukes each from their own root.
    lying(b, [[0, 0.1], ...bothSides([[0, 0.6], [0.03, 0.5], [0.07, 0.42], [0.115, 0.3], [0.13, 0.1], [0.115, -0.1], [0.075, -0.3], [0.035, -0.48], [0.02, -0.58]])]);
    for (const s of [-1, 1]) lying(b, [[s * 0.1, 0.24], [s * 0.2, 0.18], [s * 0.27, 0.06], [s * 0.2, 0.1], [s * 0.11, 0.12]]);
    lying(b, [[0, -0.56], ...bothSides([[0, -0.54], [0.06, -0.57], [0.15, -0.63], [0.22, -0.71], [0.14, -0.69], [0.06, -0.665], [0, -0.645]])]);
    return b.build();
  });
}

// ── the whale ──

/** Where a whale's tail turns on its body (the body's frame). */
export const WHALE_HINGE: Vec3 = [0, 0, -1.3];

const whaleSkin = (v: number, u: number): Rgb => {
  // Dark slate above; a pale throat and belly from the chin back past the flippers, gone by the tail.
  const belly = smooth(-0.2, -0.65, v) * smooth(0.78, 0.5, u);
  return mix(mix(LIFE_LOOK.whale, LIFE_LOOK.whaleFlank, smooth(0.7, -0.2, v)), LIFE_LOOK.whaleBelly, belly);
};

export function whaleMesh(): MeshData {
  return cached('sealife-whale2', () => {
    const b = new MeshBuilder({ ink: 'sealife-whale' });
    b.setPattern(PATTERN.none).setInk('body');
    loft(b, [
      [2.12, 0.01, 0.01, 0.01, -0.08],
      [2.08, 0.16, 0.07, 0.12, -0.08],
      [1.92, 0.33, 0.17, 0.3, -0.06],
      [1.6, 0.48, 0.27, 0.46, -0.03],
      [1.15, 0.58, 0.38, 0.56, 0],
      [0.6, 0.63, 0.47, 0.58, 0],
      [0, 0.61, 0.5, 0.52, 0],
      [-0.55, 0.5, 0.47, 0.43, 0],
      [-1.0, 0.36, 0.4, 0.34, 0],
      [-1.32, 0.25, 0.32, 0.27, 0],
      [-1.5, 0.12, 0.16, 0.14, 0],
      [-1.56, 0.01, 0.01, 0.01, 0],
    ], whaleSkin, 16, 1.25);
    const dark = mix(LIFE_LOOK.whale, PALETTE.ink, 0.12);
    // The small hump of a fin, far back.
    fin(b, [[0, 0.46, -0.3], [0, 0.56, -0.5], [0, 0.63, -0.66], [0, 0.6, -0.74], [0, 0.5, -0.74], [0, 0.42, -0.86]], dark);
    // The long flippers: dark above, white beneath, knuckled along their leading edge.
    for (const s of [-1, 1]) {
      const p = (x: number, y: number, z: number): Vec3 => [s * x, y, z];
      const pts = [p(0.5, -0.32, 1.2), p(0.72, -0.5, 1.14), p(0.94, -0.7, 0.98), p(1.14, -0.9, 0.72), p(1.26, -1.04, 0.4), p(1.24, -1.04, 0.26), p(1.08, -0.88, 0.42), p(0.88, -0.7, 0.6), p(0.68, -0.5, 0.74), p(0.5, -0.32, 0.8)];
      fin(b, pts, mix(LIFE_LOOK.whale, LIFE_LOOK.whaleFlank, 0.5), LIFE_LOOK.whaleBelly);
    }
    b.setColor(PALETTE.ink);
    for (const s of [-1, 1]) ball(b, s * 0.5, -0.16, 1.5, 0.04, 0.045, 0.045, 6, 4);
    // The blowholes: a dark low bump on the crown.
    b.setColor(dark);
    ball(b, 0, 0.3, 1.36, 0.09, 0.05, 0.13, 8, 4);
    return b.build();
  });
}

/** A whale's tail stock and broad flukes: its hinge at the origin, reaching back along -Z; dark above, pale beneath. */
export function whaleTailMesh(): MeshData {
  return cached('sealife-whale-tail', () => {
    const b = new MeshBuilder({ ink: 'sealife-whale' });
    b.setPattern(PATTERN.none).setInk('body');
    loft(b, [
      [0.2, 0.01, 0.01, 0.01, 0],
      [0.14, 0.2, 0.26, 0.22, 0],
      [0, 0.25, 0.32, 0.27, 0],
      [-0.3, 0.16, 0.24, 0.21, 0],
      [-0.6, 0.1, 0.15, 0.13, 0],
      [-0.82, 0.07, 0.07, 0.07, 0],
      [-0.94, 0.02, 0.02, 0.02, 0],
    ], (v) => mix(LIFE_LOOK.whale, LIFE_LOOK.whaleFlank, smooth(0.7, -0.2, v)), 12);
    const half: [number, number][] = [[0, -0.74], [0.2, -0.76], [0.5, -0.84], [0.84, -0.98], [1.08, -1.16], [1.14, -1.3], [0.86, -1.24], [0.52, -1.14], [0.22, -1.08], [0, -1.0]];
    fin(b, bothSides(half).map(([x, z]) => [x, 0, z] as Vec3), mix(LIFE_LOOK.whale, PALETTE.ink, 0.12), LIFE_LOOK.whaleBelly);
    return b.build();
  });
}

/** A whale seen under the water: its long outline, flippers out (MIST; param a its strength). 4.4 long. */
export function whaleUnderMesh(): MeshData {
  return cached('sealife-whale-under', () => {
    const b = new MeshBuilder({ ink: 'sealife-under' });
    b.setColor(mix(LIFE_LOOK.under, LIFE_LOOK.whale, 0.5)).setPattern(MIST).setInk('under');
    lying(b, [[0, 0.3], ...bothSides([[0, 2.1], [0.3, 1.95], [0.5, 1.55], [0.62, 0.7], [0.6, 0], [0.45, -0.7], [0.26, -1.4], [0.12, -2.0], [0.08, -2.1]])]);
    for (const s of [-1, 1]) lying(b, [[s * 0.5, 1.1], [s * 1.0, 0.95], [s * 1.5, 0.5], [s * 1.55, 0.3], [s * 1.0, 0.55], [s * 0.55, 0.75]]);
    lying(b, [[0, -2.05], ...bothSides([[0, -2.0], [0.4, -2.1], [0.85, -2.28], [1.12, -2.55], [0.6, -2.42], [0, -2.3]])]);
    return b.build();
  });
}

// ── the turtle ──

/** A turtle's shell and head as they break the surface: the dome, its paler rim, the head on its neck. About 0.62 long; its waterline at y = 0. */
export function turtleMesh(): MeshData {
  return cached('sealife-turtle', () => {
    const b = new MeshBuilder({ ink: 'sealife-turtle' });
    b.setPattern(PATTERN.none).setInk('body');
    const shell = (v: number): Rgb => mix(mix(LIFE_LOOK.turtleShell, PALETTE.ink, 0.1 * smooth(0.5, 1, v)), LIFE_LOOK.turtleRim, smooth(0.35, -0.05, v));
    loft(b, [
      [0.25, 0.004, 0.004, 0.004, 0.01],
      [0.225, 0.1, 0.035, 0.03, 0.012],
      [0.14, 0.175, 0.08, 0.045, 0.015],
      [0.02, 0.205, 0.105, 0.05, 0.015],
      [-0.1, 0.19, 0.095, 0.05, 0.015],
      [-0.2, 0.13, 0.06, 0.04, 0.012],
      [-0.26, 0.06, 0.03, 0.025, 0.01],
      [-0.28, 0.004, 0.004, 0.004, 0.01],
    ], shell, 14);
    // The scutes down its back: low shields, a shade darker, no line of their own.
    b.setColor(mix(LIFE_LOOK.turtleShell, PALETTE.ink, 0.16));
    for (const [z, r] of [[0.14, 0.045], [0.04, 0.058], [-0.07, 0.055], [-0.17, 0.04]] as const) ball(b, 0, 0.1 - Math.abs(z) * 0.14, z, r, 0.018, r * 0.8, 8, 3);
    // Neck and head, held up out of the water.
    const skin = (v: number): Rgb => mix(LIFE_LOOK.turtleSkin, mix(LIFE_LOOK.turtleShell, PALETTE.ink, 0.1), smooth(0.2, 0.9, v));
    loft(b, [
      [0.18, 0.004, 0.004, 0.004, 0.02],
      [0.2, 0.04, 0.035, 0.03, 0.025],
      [0.27, 0.042, 0.04, 0.032, 0.045],
      [0.31, 0.05, 0.05, 0.036, 0.062],
      [0.36, 0.048, 0.046, 0.034, 0.066],
      [0.4, 0.03, 0.028, 0.024, 0.06],
      [0.415, 0.004, 0.004, 0.004, 0.058],
    ], skin, 10);
    b.setColor(PALETTE.ink);
    for (const s of [-1, 1]) ball(b, s * 0.04, 0.085, 0.355, 0.009, 0.01, 0.01, 5, 3);
    return b.build();
  });
}

/** A turtle under the water: shell, head and hind flippers from above (MIST; param a its strength). About 0.7 long. */
export function turtleUnderMesh(): MeshData {
  return cached('sealife-turtle-under', () => {
    const b = new MeshBuilder({ ink: 'sealife-under' });
    b.setColor(LIFE_LOOK.turtleUnder).setPattern(MIST).setInk('under');
    lying(b, [[0, 0], ...bothSides([[0, 0.27], [0.11, 0.23], [0.19, 0.13], [0.215, 0.0], [0.19, -0.12], [0.12, -0.23], [0, -0.29]])]);
    lying(b, [[0, 0.3], ...bothSides([[0, 0.43], [0.04, 0.4], [0.05, 0.33], [0.035, 0.24]])]);
    for (const s of [-1, 1]) lying(b, [[s * 0.1, -0.2], [s * 0.2, -0.28], [s * 0.22, -0.36], [s * 0.13, -0.34], [s * 0.06, -0.25]]);
    return b.build();
  });
}

/** One of a turtle's long front flippers under the water (MIST): its root at the origin, reaching out along side × X. It sweeps about Y. */
export function turtleFlipperMesh(side: number): MeshData {
  const s = side < 0 ? -1 : 1;
  return cached(`sealife-turtle-flipper-${s}`, () => {
    const b = new MeshBuilder({ ink: 'sealife-under' });
    b.setColor(LIFE_LOOK.turtleUnder).setPattern(MIST).setInk('under');
    lying(b, [[s * 0.02, 0], [0, 0.04], [s * 0.1, 0.06], [s * 0.22, 0.03], [s * 0.31, -0.05], [s * 0.33, -0.12], [s * 0.24, -0.09], [s * 0.12, -0.04], [0, -0.04]]);
    return b.build();
  });
}

// ── fish ──

/** One bright little reef fish under the surface (MIST), about 0.24 long, its middle at the origin: colour 0, 1 or 2. */
export function reefFishMesh(colour: number): MeshData {
  const k = Math.abs(Math.floor(colour)) % LIFE_LOOK.reef.length;
  return cached(`sealife-reef-${k}`, () => {
    const b = new MeshBuilder({ ink: 'sealife-reef' });
    b.setColor(LIFE_LOOK.reef[k]!).setPattern(MIST).setInk('reef');
    lying(b, [[0, 0.02], ...bothSides([[0, 0.12], [0.03, 0.08], [0.042, 0.02], [0.03, -0.04], [0.012, -0.075]])]);
    lying(b, [[0, -0.06], ...bothSides([[0, -0.065], [0.05, -0.125], [0.02, -0.11], [0, -0.1]])]);
    return b.build();
  });
}

/**
 * A fish out of the water, about 0.4 long along +Z, its middle at the origin: deep in the body, narrow across, a
 * forked tail, a fin along its back. `back` and `belly` are its colours.
 */
export function fishMesh(key: string, back: string, belly: string): MeshData {
  return cached(`sealife-fish-${key}`, () => {
    const b = new MeshBuilder({ ink: 'sealife-fish' });
    b.setPattern(PATTERN.none).setInk('fish');
    loft(b, [
      [0.2, 0.003, 0.003, 0.003, -0.004],
      [0.185, 0.016, 0.02, 0.022, -0.004],
      [0.13, 0.03, 0.045, 0.045, 0],
      [0.05, 0.038, 0.062, 0.058, 0],
      [-0.03, 0.034, 0.058, 0.052, 0],
      [-0.1, 0.022, 0.036, 0.034, 0],
      [-0.145, 0.012, 0.018, 0.018, 0],
      [-0.16, 0.003, 0.003, 0.003, 0],
    ], (v) => mix(back, belly, smooth(0.25, -0.45, v)), 10);
    const dark = mix(back, PALETTE.ink, 0.15);
    // The forked tail and the fin on its back, upright.
    fin(b, [[0, 0, -0.14], [0, 0.085, -0.215], [0, 0.03, -0.19], [0, 0, -0.18], [0, -0.03, -0.19], [0, -0.085, -0.215]], dark);
    fin(b, [[0, 0.055, 0.07], [0, 0.1, 0.01], [0, 0.085, -0.05], [0, 0.05, -0.08]], dark);
    b.setColor(PALETTE.ink);
    for (const s of [-1, 1]) ball(b, s * 0.026, 0.012, 0.14, 0.008, 0.009, 0.009, 5, 3);
    return b.build();
  });
}

/** A flying fish gliding, about 0.36 long: slim and blue, pale beneath, its long wings spread flat, the tail's lower blade long (in the air). */
export function flyingFishMesh(): MeshData {
  return cached('sealife-flying-fish', () => {
    const b = new MeshBuilder({ ink: 'sealife-flying-fish' });
    b.setPattern(airborne(PATTERN.none)).setInk('fish');
    loft(b, [
      [0.18, 0.003, 0.003, 0.003, 0],
      [0.165, 0.014, 0.016, 0.016, 0],
      [0.1, 0.026, 0.03, 0.03, 0],
      [0, 0.03, 0.034, 0.034, 0],
      [-0.09, 0.02, 0.024, 0.024, 0],
      [-0.15, 0.008, 0.01, 0.01, 0],
      [-0.165, 0.003, 0.003, 0.003, 0],
    ], (v) => mix(LIFE_LOOK.flyingFish, LIFE_LOOK.flyingBelly, smooth(0.2, -0.5, v)), 8);
    const dark = mix(LIFE_LOOK.flyingFish, PALETTE.ink, 0.12);
    fin(b, [[0, 0, -0.15], [0, 0.055, -0.21], [0, 0.012, -0.185], [0, -0.03, -0.2], [0, -0.1, -0.25]], dark);
    for (const s of [-1, 1]) {
      const p = (x: number, z: number): Vec3 => [s * x, 0.012 + x * 0.06, z];
      const pts = [p(0.024, 0.09), p(0.12, 0.07), p(0.23, 0.0), p(0.27, -0.06), p(0.19, -0.045), p(0.1, -0.02), p(0.026, 0.02)];
      fin(b, pts, LIFE_LOOK.flyingWing, mix(LIFE_LOOK.flyingWing, LIFE_LOOK.flyingFish, 0.25));
      // The small hind pair.
      const q = (x: number, z: number): Vec3 => [s * x, 0.004, z];
      const hind = [q(0.02, -0.05), q(0.09, -0.09), q(0.1, -0.12), q(0.02, -0.1)];
      fin(b, hind, LIFE_LOOK.flyingWing);
    }
    b.setColor(PALETTE.ink);
    for (const s of [-1, 1]) ball(b, s * 0.022, 0.008, 0.13, 0.007, 0.008, 0.008, 5, 3);
    return b.build();
  });
}

// ── the seal ──

/** Where a seal's neck turns on its body (the body's frame; its belly lies on y = 0). */
export const SEAL_HINGE: Vec3 = [0, 0.17, 0.2];

const sealSkin = (v: number): Rgb => mix(mix(LIFE_LOOK.sealBack, LIFE_LOOK.seal, smooth(0.9, 0.2, v)), LIFE_LOOK.sealBelly, smooth(-0.15, -0.7, v));

/** A seal's body lying on its rock, chest up off it, hind flippers out behind, a fore flipper each side. About 0.8 long. */
export function sealMesh(): MeshData {
  return cached('sealife-seal', () => {
    const b = new MeshBuilder({ ink: 'sealife-seal' });
    b.setPattern(PATTERN.none).setInk('body');
    loft(b, [
      [0.31, 0.004, 0.004, 0.004, 0.2],
      [0.29, 0.07, 0.07, 0.065, 0.19],
      [0.22, 0.115, 0.105, 0.1, 0.155],
      [0.1, 0.155, 0.125, 0.115, 0.125],
      [-0.03, 0.165, 0.125, 0.11, 0.112],
      [-0.16, 0.14, 0.105, 0.095, 0.097],
      [-0.28, 0.095, 0.075, 0.07, 0.074],
      [-0.37, 0.052, 0.045, 0.042, 0.05],
      [-0.42, 0.026, 0.024, 0.024, 0.04],
      [-0.44, 0.004, 0.004, 0.004, 0.04],
    ], (v) => sealSkin(v), 12);
    const dark = mix(LIFE_LOOK.sealBack, PALETTE.ink, 0.15);
    for (const s of [-1, 1]) {
      const p = (x: number, y: number, z: number): Vec3 => [s * x, y, z];
      // A hind flipper, fanned out behind.
      const hind = [p(0.01, 0.045, -0.4), p(0.07, 0.03, -0.46), p(0.13, 0.018, -0.56), p(0.09, 0.016, -0.575), p(0.045, 0.02, -0.55), p(0.01, 0.03, -0.5)];
      fin(b, hind, dark);
      // A fore flipper, out and back on the rock.
      const fore = [p(0.13, 0.07, 0.16), p(0.21, 0.03, 0.14), p(0.29, 0.012, 0.06), p(0.3, 0.01, 0.0), p(0.23, 0.012, 0.02), p(0.15, 0.03, 0.06)];
      fin(b, fore, dark);
    }
    return b.build();
  });
}

/** A seal's neck and head: the hinge at the origin, the nose forward and up. A pale muzzle, a dark nose, dark eyes. */
export function sealHeadMesh(): MeshData {
  return cached('sealife-seal-head', () => {
    const b = new MeshBuilder({ ink: 'sealife-seal' });
    b.setPattern(PATTERN.none).setInk('body');
    loft(b, [
      [-0.08, 0.004, 0.004, 0.004, -0.02],
      [-0.05, 0.085, 0.08, 0.075, -0.01],
      [0.02, 0.082, 0.078, 0.07, 0.03],
      [0.09, 0.08, 0.078, 0.066, 0.07],
      [0.15, 0.076, 0.072, 0.062, 0.085],
      [0.2, 0.058, 0.05, 0.048, 0.078],
      [0.235, 0.036, 0.03, 0.03, 0.07],
      [0.25, 0.004, 0.004, 0.004, 0.068],
    ], (v, u) => mix(sealSkin(v), LIFE_LOOK.sealBelly, smooth(0.62, 0.86, u) * 0.8), 10);
    b.setColor(PALETTE.ink);
    ball(b, 0, 0.082, 0.248, 0.014, 0.011, 0.01, 5, 3);
    for (const s of [-1, 1]) ball(b, s * 0.05, 0.118, 0.165, 0.012, 0.014, 0.012, 5, 3);
    return b.build();
  });
}

// ── ice ──

/** A flat slab of ice afloat, about 1.4 across, three shapes (0, 1, 2): white on top, pale blue at its sides. */
export function floeMesh(shape: number): MeshData {
  const k = Math.abs(Math.floor(shape)) % 3;
  return cached(`sealife-floe-${k}`, () => {
    const b = new MeshBuilder({ ink: 'sealife-floe' });
    // A rounded slab, its edge broken into a few straight runs (ice cracks along lines), never a star.
    const n = 10;
    const outline: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.2 * Math.sin(i * 2.7 + k);
      const r = 0.6 + 0.08 * Math.sin(i * 1.9 + k * 2.3) + 0.05 * Math.cos(i * 3.1 + k);
      outline.push([Math.cos(a) * r * (k === 1 ? 1.35 : k === 2 ? 0.85 : 1), -Math.sin(a) * r]);
    }
    b.setColor(LIFE_LOOK.floeSide).setPattern(PATTERN.none).setInk('side');
    b.extrude(outline, -0.08, 0.08, { cap: 'none' });
    b.setColor(LIFE_LOOK.floe).setPattern(PATTERN.marble).setInk('top');
    b.polygon(outline.map(([x, z]) => [x, 0.08, z] as Vec3));
    return b.build();
  });
}
