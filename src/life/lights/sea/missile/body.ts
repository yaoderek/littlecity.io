// The missile's body as it is painted (Look 11). Owner: Look. Its nose to +Z, 1.6 long, from its bell's lip at -0.8 to its
// tip at 0.79: the pilot sits right behind it for its whole flight, so its tail, its fins and its back are drawn to be looked
// at from there, and its face, its number and its nose for the hatch it stands in.
//
//   the skin     cream over a waist, turned as one round body: its panels, rivets and chips are paint a hair proud of it
//   the face     a red nose with a grin and an eye on either side, a brass tip
//   the tail     a red drum, scorched toward a steel bell blued by its heat, the bell's inside aglow
//   the fins     four, thick at the root and thin at the edge, each with a flap on a brass hinge

import type { Vec3 } from '@/core/mat4';
import { rand } from '@/core/rand';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { mixColor } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';

type C = readonly [number, number, number];
const hex = (h: string): C => mixColor(h, h, 0);
const mix = (a: C, b: C, t: number): C => mixColor(a, b, Math.min(1, Math.max(0, t)));
const CREAM = hex('#f8ecd2'), WORN = hex('#e6d3ae'), RED = hex('#d9503d'), DEEP = hex('#b53d33'), BRASS = hex('#f0c35c'), GILT = hex('#fbe093');
const LINE = hex('#8d6f5c'), SOOT = hex('#4b3d3b'), STEEL = hex('#8f8d92'), BARE = hex('#c9c4bb'), TEETH = hex('#fff8e6'), MOUTH = hex('#5f2430');

/** Its shape: [along, how thick]. */
const SHAPE: readonly (readonly [number, number])[] = [[-0.66, 0.104], [-0.6, 0.124], [-0.52, 0.142], [-0.45, 0.145], [-0.38, 0.13], [-0.31, 0.12], [-0.24, 0.124], [-0.14, 0.147], [-0.02, 0.171], [0.1, 0.181], [0.25, 0.182], [0.38, 0.172], [0.5, 0.147], [0.6, 0.117], [0.69, 0.08], [0.75, 0.048], [0.79, 0.001]];
/** How thick it is there (a smooth line through its shape). */
export function thickAt(z: number): number {
  let i = 0;
  while (i < SHAPE.length - 2 && z > SHAPE[i + 1]![0]) i++;
  const p = SHAPE[i]!, q = SHAPE[i + 1]!, o = SHAPE[Math.max(0, i - 1)]!, r = SHAPE[Math.min(SHAPE.length - 1, i + 2)]!;
  const w = q[0] - p[0], t = Math.min(1, Math.max(0, (z - p[0]) / w)), m0 = ((q[1] - o[1]) / (q[0] - o[0])) * w, m1 = ((r[1] - p[1]) / (r[0] - p[0])) * w;
  return (2 * t ** 3 - 3 * t * t + 1) * p[1] + (t ** 3 - 2 * t * t + t) * m0 + (3 * t * t - 2 * t ** 3) * q[1] + (t ** 3 - t * t) * m1;
}

/** A point of its skin: `a` round it (0 its left as it flies, a quarter turn its back), so far along, so far proud. */
const on = (a: number, z: number, up = 0): Vec3 => [Math.cos(a) * (thickAt(z) + up), Math.sin(a) * (thickAt(z) + up), z];
const normalAt = (a: number, z: number): Vec3 => {
  const s = (thickAt(z + 0.01) - thickAt(z - 0.01)) / 0.02, l = Math.hypot(1, s);
  return [Math.cos(a) / l, Math.sin(a) / l, -s / l];
};
const TOP = Math.PI / 2, TURN = Math.PI * 2;

/** A patch of the skin from `a0` to `a1` round and `z0` to `z1` along, coloured by where it is. */
function skin(b: MeshBuilder, a0: number, a1: number, z0: number, z1: number, up: number, n: number, m: number, tint: C | ((a: number, z: number) => C)): void {
  const of = typeof tint === 'function' ? tint : () => tint;
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * i) / n, c = a0 + ((a1 - a0) * (i + 1)) / n, y = z0 + ((z1 - z0) * j) / m, z = z0 + ((z1 - z0) * (j + 1)) / m;
      const q = [[a, z], [a, y], [c, y], [c, z]] as const;
      b.quad(on(a, z, up), on(a, y, up), on(c, y, up), on(c, z, up), { normals: q.map(([p, r]) => normalAt(p, r)), colors: q.map(([p, r]) => of(p, r)) });
    }
}
/** A painted shape: its corners as [round (in lengths of the skin there, from `a`), along]. Either way round. */
function paint(b: MeshBuilder, a: number, pts: readonly (readonly [number, number])[], tint: C, up = 0.0035): void {
  let area = 0;
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length]!;
    area += p[0] * q[1] - q[0] * p[1];
  });
  // (A broad stroke is laid in pieces, so that it bends with the skin.)
  const wide = pts.length === 4 ? Math.max(...pts.map((p) => p[0])) - Math.min(...pts.map((p) => p[0])) : 0, long = pts.length === 4 ? Math.max(...pts.map((p) => p[1])) - Math.min(...pts.map((p) => p[1])) : 0;
  if (wide > 0.036 || long > 0.07) {
    const [p, q, r, t] = pts as readonly [readonly [number, number], readonly [number, number], readonly [number, number], readonly [number, number]], half = (u: readonly [number, number], v: readonly [number, number]) => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2] as const;
    // (Cut across whichever pair of its sides is the longer.)
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) + Math.hypot(r[0] - t[0], r[1] - t[1]) > Math.hypot(q[0] - r[0], q[1] - r[1]) + Math.hypot(t[0] - p[0], t[1] - p[1])) {
      const m = half(p, q), n = half(r, t);
      paint(b, a, [p, m, n, t], tint, up);
      return paint(b, a, [m, q, r, n], tint, up);
    }
    const m = half(q, r), n = half(t, p);
    paint(b, a, [p, q, m, n], tint, up);
    return paint(b, a, [n, m, r, t], tint, up);
  }
  const way = area > 0 ? pts : [...pts].reverse(), round = way.map(([x, z]) => a + x / Math.max(0.05, thickAt(z)));
  b.setColor(tint).polygon(way.map(([, z], i) => on(round[i]!, z, up)), { normals: way.map(([, z], i) => normalAt(round[i]!, z)) });
}
const dot = (b: MeshBuilder, a: number, z: number, r: number, tint: C, up = 0.005, n = 6): void =>
  paint(b, a, Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TURN) * r, z + Math.sin((i / n) * TURN) * r] as const), tint, up);
/** A ring standing proud of the skin. */
function ring(b: MeshBuilder, z0: number, z1: number, high: number, tint: C, ink: string): void {
  b.setInk(ink).setColor(tint);
  const r0 = thickAt(z0), r1 = thickAt(z1), e = (z1 - z0) * 0.22;
  turned(b, [[z0, r0 - 0.004], [z0, r0 + high * 0.75], [z0 + e, r0 + high], [z1 - e, r1 + high], [z1, r1 + high * 0.75], [z1, r1 - 0.004]], () => tint, 28);
}
/** Turned round its length: [along, how thick], from tail to nose (from nose to tail: seen from inside). */
function turned(b: MeshBuilder, line: readonly (readonly [number, number])[], tint: (i: number) => C, n = 24): void {
  for (let j = 0; j + 1 < line.length; j++) {
    const [y, p] = line[j]!, [z, q] = line[j + 1]!, l = Math.hypot(z - y, q - p) || 1, c = [tint(j + 1), tint(j)] as const;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TURN, d = ((i + 1) / n) * TURN, N = (k: number): Vec3 => [(Math.cos(k) * (z - y)) / l, (Math.sin(k) * (z - y)) / l, -(q - p) / l];
      b.quad([Math.cos(a) * q, Math.sin(a) * q, z], [Math.cos(a) * p, Math.sin(a) * p, y], [Math.cos(d) * p, Math.sin(d) * p, y], [Math.cos(d) * q, Math.sin(d) * q, z], { normals: [N(a), N(a), N(d), N(d)], colors: [c[0], c[1], c[1], c[0]] });
    }
  }
}

/** Its number, as strokes in a box 1 wide and 1 tall. */
const DIGIT: Readonly<Record<'0' | '7', readonly (readonly (readonly [number, number])[])[]>> = {
  0: [[[0.06, 0.1], [0.3, 0.1], [0.3, 0.9], [0.06, 0.9]], [[0.7, 0.1], [0.94, 0.1], [0.94, 0.9], [0.7, 0.9]], [[0.2, 0], [0.8, 0], [0.92, 0.17], [0.08, 0.17]], [[0.08, 0.83], [0.92, 0.83], [0.8, 1], [0.2, 1]]],
  7: [[[0.02, 0.82], [0.98, 0.82], [0.98, 1], [0.02, 1]], [[0.68, 0.82], [0.98, 0.82], [0.5, 0], [0.2, 0]]],
};

/** What fire has done to its paint: none forward of the fins, soot at the bell, in tongues. */
const burnt = (a: number, z: number): number => {
  const t = (-0.4 + 0.035 * Math.sin(a * 5 + 1) + 0.03 * Math.sin(a * 9) - z) / 0.24;
  return Math.max(0, Math.min(1, t)) ** 1.4;
};

export function missileMesh(): MeshData {
  return cached('sea-missile', () => {
    const b = new MeshBuilder({ ink: 'missile' });
    b.setPattern(airborne(PATTERN.none));
    // ── the skin
    b.setInk('body');
    const grime = (a: number): number => 0.5 - 0.5 * Math.sin(a);
    // (Rubbed darker under it and into its waist; a little warm soot swept back along it.)
    skin(b, 0, TURN, -0.44, 0.355, 0, 32, 18, (a, z) => mix(mix(CREAM, WORN, 0.35 * grime(a) + 0.75 * Math.max(0, 1 - Math.abs(z + 0.3) / 0.16)), SOOT, 0.7 * burnt(a, z)));
    skin(b, 0, TURN, -0.66, -0.44, 0, 32, 6, (a, z) => mix(mix(RED, DEEP, 0.6 * grime(a)), SOOT, 0.92 * burnt(a, z)));
    skin(b, 0, TURN, 0.355, 0.715, 0, 32, 9, (a, z) => mix(RED, DEEP, 0.55 * grime(a) + 0.35 * Math.max(0, (0.42 - z) / 0.07)));
    turned(b, [[-0.66, 0.08], [-0.66, 0.104]], () => SOOT, 28);
    // Its back: two red stripes from the shoulder to the drum, closing in with its waist, its number between them.
    for (const s of [1, -1]) {
      const z = [-0.44, -0.36, -0.28, -0.2, -0.1, 0, 0.12, 0.24, 0.355], x = (q: number): number => s * thickAt(q) * 0.6, w = (q: number): number => thickAt(q) * 0.115;
      for (let i = 0; i + 1 < z.length; i++) paint(b, TOP, [[x(z[i]!) - w(z[i]!), z[i]!], [x(z[i]!) + w(z[i]!), z[i]!], [x(z[i + 1]!) + w(z[i + 1]!), z[i + 1]!], [x(z[i + 1]!) - w(z[i + 1]!), z[i + 1]!]], RED);
    }
    // (Drawn out along it, as letters on a road are: the pilot reads it from low behind.)
    const stencil = (a: number, put: (x: number, y: number) => readonly [number, number]): void => {
      for (const [i, d] of (['0', '7'] as const).entries()) for (const part of DIGIT[d]) paint(b, a, part.map(([x, y]) => put(i * 1.22 + x - 1.11, y)), SOOT, 0.0045);
    };
    stencil(TOP, (x, y) => [x * 0.066, -0.215 + y * 0.29]);
    for (const s of [1, -1]) stencil(s > 0 ? 0 : Math.PI, (x, y) => [s * (y - 0.5) * 0.17, 0.12 - s * x * 0.115]);
    // Panels: seams round it and along it, a rivet either side of each; a hatch with its corners rounded.
    for (const z of [0.315, -0.245]) skin(b, 0, TURN, z - 0.0028, z + 0.0028, 0.0025, 32, 1, LINE);
    for (const a of [0.6, Math.PI - 0.6, -0.6, Math.PI + 0.6, -TOP]) {
      paint(b, a, [[-0.0026, -0.245], [0.0026, -0.245], [0.0026, 0.315], [-0.0026, 0.315]], LINE, 0.004);
      for (let i = 0; i < 11; i++) dot(b, a + 0.075, -0.2 + i * 0.049, 0.0062, LINE);
    }
    for (let i = 0; i < 28; i++) {
      const a = ((i + 0.5) / 28) * TURN;
      if (Math.abs(Math.cos(a)) > 0.62 || Math.sin(a) < 0) dot(b, a, 0.296, 0.0062, LINE);
      dot(b, a, -0.264, 0.0055, LINE);
    }
    // Chips: bare metal where hands, hooks and the hatch's rim have had the paint.
    for (let i = 0; i < 26; i++) {
      const a = rand(i, 'chip') * TURN, edge = i % 3, z = edge === 0 ? 0.345 + 0.03 * rand(i, 'z') : edge === 1 ? -0.42 + 0.03 * rand(i, 'z') : 0.42 + 0.22 * rand(i, 'z'), r = 0.007 + 0.011 * rand(i, 'r');
      paint(b, a, [[-r, z - r * 0.5], [r * 0.2, z - r * 0.9], [r, z + r * 0.2], [r * 0.3, z + r * 0.8], [-r * 0.7, z + r * 0.6]], i % 4 ? BARE : LINE, 0.0032);
    }
    // ── the face, on either side of its nose: a grin with its teeth, an eye under an angry brow
    for (const s of [1, -1]) {
      const at = s > 0 ? 0 : Math.PI, put = (pts: readonly (readonly [number, number])[], tint: C, up: number): void => paint(b, at, pts.map(([x, z]) => [s * x, z] as const), tint, up);
      const lip = (z: number): number => -0.035 - 0.34 * (0.6 - z) ** 2 * 3.2, drop = (z: number): number => 0.075 * Math.sin((Math.PI * Math.min(1, Math.max(0, (z - 0.37) / 0.27))) ** 0.9);
      const n = 9, z = (i: number): number => 0.375 + (0.255 * i) / n;
      for (let i = 0; i < n; i++) {
        const y = z(i), q = z(i + 1);
        put([[lip(y), y], [lip(q), q], [lip(q) - drop(q), q], [lip(y) - drop(y), y]], MOUTH, 0.0035);
      }
      for (let i = 0; i < n - 1; i++) {
        const y = z(i + 0.5), q = z(i + 1.5), m = (y + q) / 2, tall = 0.62 * drop(m);
        put([[lip(y), y], [lip(q), q], [lip(m) - tall, m]], TEETH, 0.0055);
        if (i < n - 2) put([[lip(q) - drop(q), q + 0.012], [lip(q) - drop(q), q - 0.012], [lip(q) - drop(q) * 0.5, q]], TEETH, 0.0055);
      }
      const eye = (r: number, x: number, y: number, tint: C, up: number): void => put(Array.from({ length: 12 }, (_, i) => [x + Math.cos((i / 12) * TURN) * r, y + Math.sin((i / 12) * TURN) * r * 1.15] as const), tint, up);
      eye(0.036, 0.052, 0.492, TEETH, 0.004);
      eye(0.0185, 0.046, 0.504, SOOT, 0.006);
      eye(0.006, 0.054, 0.512, TEETH, 0.0075);
      put([[0.1, 0.448], [0.106, 0.462], [0.062, 0.545], [0.048, 0.545]], SOOT, 0.0075);
    }
    // ── brass: its tip, the ring behind its nose, the two round its waist and its drum
    const none = airborne(PATTERN.none);
    b.setInk('tip');
    turned(b, [[0.712, thickAt(0.712)], [0.712, thickAt(0.712) + 0.008], [0.728, thickAt(0.728) + 0.009], [0.755, 0.05], [0.777, 0.03], [0.79, 0]], (i) => mix(BRASS, GILT, i / 5), 20);
    ring(b, 0.342, 0.372, 0.011, BRASS, 'collar');
    ring(b, -0.452, -0.424, 0.012, BRASS, 'drum');
    ring(b, -0.612, -0.588, 0.009, mix(BRASS, SOOT, 0.35), 'foot');
    for (let i = 0; i < 16; i++) {
      const a = ((i + 0.5) / 16) * TURN;
      b.setInk('collar');
      dot(b, a, 0.357, 0.0075, LINE, 0.0125);
      b.setInk('drum');
      dot(b, a, -0.438, 0.0065, LINE, 0.0135);
    }
    // ── the bell: steel, blued and gilded in rings by its heat, a rolled lip
    b.setInk('bell');
    const heat = [SOOT, hex('#6f6a75'), hex('#5f6f96'), hex('#8a5f86'), hex('#c28a4e'), STEEL, SOOT];
    turned(b, [[-0.8, 0.114], [-0.806, 0.122], [-0.8, 0.13], [-0.786, 0.128], [-0.768, 0.118], [-0.745, 0.107], [-0.72, 0.098], [-0.69, 0.092], [-0.655, 0.094]].map(([z, r]) => [z!, r!] as const), (i) => (i < 3 ? hex('#a9a3a4') : heat[Math.min(6, 9 - i)]!), 28);
    // Its inside, brighter the deeper: only the fire lights it.
    b.setPattern(airborne(PATTERN.glow)).setInk('throat');
    turned(b, [[-0.7, 0], [-0.7, 0.05], [-0.735, 0.078], [-0.77, 0.1], [-0.8, 0.114]], (i) => [hex('#fff3c4'), hex('#ffd76a'), hex('#ff9a3c'), hex('#d9502f'), hex('#8f3230')][i]!, 24);
    b.setPattern(none);
    for (let i = 0; i < 4; i++) fin(b, Math.PI / 4 + (i * Math.PI) / 2, i);
    return b.build();
  });
}

/** Where a fin's front and back edges are, so far out, and how thick it is there. */
const FIN = { from: 0.11, to: 0.385 } as const;
const front = (r: number): number => -0.33 - 0.3 * ((r - 0.13) / 0.25) - 0.03 * Math.sin((Math.PI * (r - 0.11)) / 0.275), back = (r: number): number => -0.7 - 0.09 * ((r - 0.13) / 0.25);

/** One fin, standing out at `a`: its blade, its flap on a hinge, its painted edge, the wear on it, the foot it is bolted by. */
function fin(b: MeshBuilder, a: number, k: number): void {
  const c = Math.cos(a), s = Math.sin(a), P = (r: number, z: number, w: number): Vec3 => [c * r - s * w, s * r + c * w, z], hinge = (r: number): number => back(r) + 0.105 - 0.12 * (r - 0.11);
  const thick = (r: number): number => 0.021 - 0.03 * (r - FIN.from);
  const R = [FIN.from, 0.17, 0.23, 0.29, 0.335, 0.341, FIN.to];
  const tint = (r: number, z: number): C => mix(r > 0.338 ? CREAM : mix(DEEP, RED, (r - 0.11) / 0.1), SOOT, 0.95 * Math.max(0, Math.min(1, (0.3 - r) / 0.2)) * Math.max(0, Math.min(1, (-0.5 - z) / 0.2)) );
  /** One side's face between two lines along the fin, `w` the half thickness at each. */
  const face = (side: number, za: (r: number) => number, zb: (r: number) => number, wa: (r: number) => number, wb: (r: number) => number, m: number, paintIt = tint): void => {
    for (let i = 0; i + 1 < R.length; i++)
      for (let j = 0; j < m; j++) {
        const at = (r: number, t: number): [Vec3, C] => {
          const z = za(r) + (zb(r) - za(r)) * t;
          return [P(r, z, side * (wa(r) + (wb(r) - wa(r)) * t)), paintIt(r, z)];
        };
        const q = [at(R[i]!, j / m), at(R[i]!, (j + 1) / m), at(R[i + 1]!, (j + 1) / m), at(R[i + 1]!, j / m)];
        if (side < 0) q.reverse();
        b.quad(q[0]![0], q[1]![0], q[2]![0], q[3]![0], { colors: q.map((v) => v[1]) });
      }
  };
  /** An edge between its two sides. */
  const rim = (p: Vec3, q: Vec3, r: Vec3, t: Vec3, u: C): void => void b.setColor(u).quad(p, q, r, t);
  const zero = (): number => 0.0015, bevel = (r: number): number => front(r) - 0.05, split = (r: number): number => hinge(r) + 0.006, flap = (r: number): number => hinge(r) - 0.006, thin = (r: number): number => thick(r) * 0.72;
  b.setInk(`fin${k}`);
  for (const side of [1, -1]) {
    // (Its front edge rubbed to the metal.)
    face(side, front, bevel, zero, thick, 1, (r, z) => mix(tint(r, z), z > front(r) - 0.01 ? BARE : tint(r, z), 0.75));
    face(side, bevel, split, thick, thick, 4);
    face(side, flap, back, thick, thin, 2);
    for (let i = 0; i < 4; i++) {
      const r = 0.17 + 0.05 * i + 0.02 * rand(k, i, side, 'at'), z = front(r) - 0.02 - 0.012 * rand(k, i, side, 'in'), w = side * (thick(r) + 0.002), d = 0.008 + 0.01 * rand(k, i, side, 'big');
      const pts = [P(r - d, z + d * 1.3, w * 0.75), P(r - d * 0.4, z - d, w), P(r + d * 0.7, z - d * 1.5, w), P(r + d, z - d * 0.4, w * 0.8)];
      b.setColor(BARE).polygon(side > 0 ? pts : pts.reverse());
    }
    // A cream stripe beside the hinge, and its rivets.
    for (let i = 0; i < 5; i++) {
      const r = 0.165 + i * 0.038, z = split(r) + 0.02, w = side * (thick(r) + 0.0025), pts = [0, 1, 2, 3, 4, 5].map((n) => P(r + Math.cos((n / 6) * TURN) * 0.006, z + Math.sin((n / 6) * TURN) * 0.006, w));
      b.setColor(CREAM).polygon(side > 0 ? pts.reverse() : pts);
    }
  }
  const [r0, r1] = [FIN.from, FIN.to];
  // Its outer edge, and the back of the flap: what the pilot sees most of.
  rim(P(r1, front(r1), 0), P(r1, bevel(r1), -thick(r1)), P(r1, split(r1), -thick(r1)), P(r1, split(r1), thick(r1)), CREAM);
  rim(P(r1, front(r1), 0), P(r1, split(r1), thick(r1)), P(r1, bevel(r1), thick(r1)), P(r1, front(r1), 0), CREAM);
  rim(P(r1, flap(r1), thick(r1)), P(r1, flap(r1), -thick(r1)), P(r1, back(r1), -thin(r1)), P(r1, back(r1), thin(r1)), CREAM);
  for (const [p, q, u] of [[r0, 0.338, RED], [0.338, r1, CREAM]] as const) rim(P(p, back(p), -thin(p)), P(p, back(p), thin(p)), P(q, back(q), thin(q)), P(q, back(q), -thin(q)), u);
  // The hinge: a dark gap, three brass knuckles in it.
  b.setInk(`hinge${k}`);
  for (const [p, q] of [[0.165, 0.2], [0.235, 0.27], [0.305, 0.34]] as const) {
    const w = thick(p) + 0.007, n = 8, ringAt = (r: number, i: number): Vec3 => P(r, hinge(r) + Math.cos((i / n) * TURN) * 0.012, Math.sin((i / n) * TURN) * w);
    b.setColor(BRASS);
    for (let i = 0; i < n; i++) b.quad(ringAt(p, i), ringAt(q, i), ringAt(q, i + 1), ringAt(p, i + 1));
    b.polygon(Array.from({ length: n }, (_, i) => ringAt(q, i)));
    b.polygon(Array.from({ length: n }, (_, i) => ringAt(p, i)).reverse());
  }
  // The foot along the body, bolted.
  b.setInk(`foot${k}`);
  const zf = [-0.34, -0.4, -0.5, -0.58], wide = 0.034;
  for (const side of [1, -1])
    for (let i = 0; i + 1 < zf.length; i++) {
      const y = zf[i]!, z = zf[i + 1]!, lo = (q: number): number => thickAt(q) - 0.002, hi = (q: number): number => thickAt(q) + 0.024, n = (q: number): number => (q === zf[0] ? 0.004 : 1);
      const pts = [P(lo(y), y, side * wide * n(y)), P(lo(z), z, side * wide), P(hi(z), z, side * 0.02), P(hi(y) - (i ? 0 : 0.02), y, side * 0.02 * n(y))];
      if (side > 0) pts.reverse();
      b.setColor(mix(BRASS, SOOT, 0.15 + 0.25 * i)).quad(pts[0]!, pts[1]!, pts[2]!, pts[3]!);
    }
}

/** How a lamp's light laid on a thing is marked (the renderer's PATTERN.beam, param c -2: a warm wash by day, light by night): 1 none, less the stronger. */
const faint = (k: number): number => 1 - 0.6 * Math.max(0, Math.min(1, k));

/** What lies on it of the light: a soft long glint down one side of its back (its middle at +Y, turned toward the sun as it rolls). */
export function glintMesh(): MeshData {
  return cached('missile-glint', () => {
    const b = new MeshBuilder({ ink: 'missile-glint' });
    b.setPattern(PATTERN.beam).setColor('#fff0c2');
    const zs = [-0.3, -0.2, -0.08, 0.02, 0.14, 0.26, 0.36, 0.46, 0.55, 0.62], as = [-0.5, -0.24, -0.08, 0.08, 0.24, 0.5];
    const k = (a: number, z: number): number => Math.max(0, 1 - Math.abs(a) / 0.5) * Math.min(1, (z + 0.3) / 0.2, (0.62 - z) / 0.16);
    wash(b, zs, as, k, 0.012);
    return b.build();
  });
}
/**
 * The same missile by night, in its own fire's light: what looks back at the flame is lit orange, strongest at its bell and
 * at the roots of its fins and gone at its shoulder, where the night's own tones take over. (Painted, and glowing by itself:
 * a wash laid over it by night came out grey.)
 */
export function missileNightMesh(): MeshData {
  return cached('sea-missile-night', () => {
    const m = missileMesh(), color = m.color.slice(), pattern = m.pattern.slice(), P = m.position, N = m.normal, fire = (v: number): number => {
      const x = P[v * 3]!, y = P[v * 3 + 1]!, z = P[v * 3 + 2]!, out = Math.max(0, Math.hypot(x, y) - 0.15), near = Math.max(0, Math.min(1, (-0.06 - z) / 0.5)) ** 1.1 * Math.max(0.06, 1 - out * 4.1);
      return near * (0.42 + 0.9 * Math.max(0, -N[v * 3 + 2]!));
    };
    for (let t = 0; t < pattern.length; t += 3) {
      // (Its bell's inside glows as it is; what the fire does not reach is left to the night.)
      if (pattern[t] === airborne(PATTERN.glow) || Math.max(P[t * 3 + 2]!, P[t * 3 + 5]!, P[t * 3 + 8]!) > -0.06) continue;
      for (let v = t; v < t + 3; v++) {
        pattern[v] = airborne(PATTERN.glow);
        const f = fire(v), rgb = [color[v * 3]!, color[v * 3 + 1]!, color[v * 3 + 2]!], grey = 0.3 * rgb[0]! + 0.59 * rgb[1]! + 0.11 * rgb[2]!, dim = (grey / 238) ** 0.6;
        for (let k = 0; k < 3; k++) color[v * 3 + k] = Math.min(255, (grey + (rgb[k]! - grey) * 0.3) * [0.37, 0.3, 0.66][k]! * dim + (rgb[k]! * 0.85 + 34) * [1.12, 0.66, 0.34][k]! * f);
      }
    }
    return { ...m, color, pattern };
  });
}
/** Light laid over the skin, as strong at each place as `k` says. */
function wash(b: MeshBuilder, zs: readonly number[], as: readonly number[], k: (a: number, z: number) => number, up: number): void {
  for (let j = 0; j + 1 < zs.length; j++)
    for (let i = 0; i + 1 < as.length; i++) {
      const q = [[as[i]!, zs[j + 1]!], [as[i]!, zs[j]!], [as[i + 1]!, zs[j]!], [as[i + 1]!, zs[j + 1]!]] as const, p = q.map(([a, z]) => on(TOP + a, z, up));
      b.quad(p[0]!, p[1]!, p[2]!, p[3]!, { edge: q.map(([a, z]) => faint(k(a, z))) });
    }
}
