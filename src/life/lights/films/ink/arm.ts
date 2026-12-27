// An arm of the kraken, for a drawn film (Slice 07, 10): one drawing, skin and cups, laid along a spine that bends anywhere (./glsl.ts THING_V
// `uBend`), so an arm is posed as a hand would pose it: by the line it makes. Owner: Slice.

import { MeshBuilder, PATTERN } from '@/gen/mesh';
import { add, clamp, cross, dot, hash, lerp, sub, unit, type V3 } from './maths';
import { pack, type Packed } from './pack';

/** Points of a spine, root to tip, close together toward the tip (where it coils). */
export const SPINE = 64;

/** The arm laid straight: x toward its under side and z across it in its own thicknesses, y from its root (0) to its tip (1). */
export function arm(): Packed {
  const b = new MeshBuilder({ ink: 'arm' }), rows = 132, seg = 22;
  type P = [number, number, number];
  const ring = (j: number, i: number): { p: P; n: P } => {
    const t = (i / seg) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), q = 1 + 0.03 * Math.sin(j * 1.9);
    return { p: [c * q, j / rows, s * q * 0.94], n: [c, 0, s] };
  };
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) {
    const A = ring(j + 1, i), B = ring(j + 1, i + 1), C = ring(j, i + 1), D = ring(j, i), pale = (A.n[0] + C.n[0]) / 2 > 0.52;
    b.setColor(pale ? '#80506a' : hash(Math.floor(j / 4), Math.floor(i / 3)) > 0.8 ? '#43203f' : '#52294c').setPattern(PATTERN.none).setInk(pale ? 'pale' : 'skin');
    b.quad(D.p, C.p, B.p, A.p, { normals: [D.n, C.n, B.n, A.n] });
  }
  // (A cup every so many of its own thicknesses: `CUP` of the way along, whatever its size there.)
  for (let j = 10; j < rows - 2; j += 2.6) for (const side of [-1, 1]) {
    const t = side * 0.44, n: P = [Math.cos(t), 0, Math.sin(t)], long = 1.5 / rows;
    const disc = (rad: number, up: number, colour: string, ink: string): void => {
      b.setColor(colour).setPattern(PATTERN.none).setInk(ink);
      const at = (k: number): P => { const w = (k / 12) * Math.PI * 2; return [n[0] * (1.02 + up) - n[2] * Math.sin(w) * rad, j / rows + Math.cos(w) * (rad / 0.36) * long * 0.62, n[2] * (1.02 + up) + n[0] * Math.sin(w) * rad]; };
      for (let k = 0; k < 12; k++) b.tri([n[0] * (1.02 + up), j / rows, n[2] * (1.02 + up)], at(k + 1), at(k), { normals: [n, n, n] });
    };
    disc(0.34, 0.05, '#b98791', `cup-${j.toFixed(0)}`);
    disc(0.16, 0.1, '#2c1226', `cup-in-${j.toFixed(0)}`);
  }
  return pack([b.build()]);
}

/** An arm as it stands at a moment: its spine (x, y, z, how thick), which way its under side faces there; how it is smeared by its own speed. */
export interface Bent { spine: Float32Array; under: Float32Array; smear?: V3; ink: number }

/** A curve through points, level with none (Catmull–Rom), `n` steps to each length. */
export function curve(p: readonly V3[], n = 12): V3[] {
  const out: V3[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const b = p[i]!, c = p[i + 1]!, a = p[i - 1] ?? add(b, sub(c, b), -1), d = p[i + 2] ?? add(c, sub(c, b));
    for (let k = 0; k < n; k++) {
      const f = k / n, q = (m: 0 | 1 | 2): number => 0.5 * (2 * b[m] + (c[m] - a[m]) * f + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * f * f + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * f * f * f);
      out.push([q(0), q(1), q(2)]);
    }
  }
  out.push(p.at(-1)!);
  return out;
}

/**
 * An arm laid along a line from its root to its tip. It is `long` from the tip back (a longer line's rest is under the sea with the beast; a
 * shorter one is drawn on straight, down from its root), and `thick` at its root (or as told, 0 at its tip to 1). `near`: its points gathered at the tip (for one that coils), so much of them evenly. `under`: the way its cups face at a point of it (0 root to 1 tip).
 */
export function bent(line: readonly V3[], long: number, thick: number | ((o: number) => number), under: (u: number, p: V3) => V3, ink: number, smear?: V3, near = 0): Bent {
  const spine = new Float32Array(SPINE * 4), side = new Float32Array(SPINE * 4);
  let i = line.length - 1, back = 0, p = line[i]!, q = line[i - 1]!, l = Math.hypot(...sub(q, p));
  const at: V3[] = [];
  for (let k = SPINE - 1; k >= 0; k--) {
    const off = 1 - k / (SPINE - 1), far = long * (near > 0 ? near * off + (1 - near) * off ** 4 : off * off);
    while (far > back + l && i > 1) {
      back += l;
      i--;
      [p, q] = [line[i]!, line[i - 1]!];
      l = Math.hypot(...sub(q, p));
    }
    at[k] = add(p, sub(q, p), (far - back) / (l || 1));
    const o = far / long;
    spine.set([...at[k]!, typeof thick === 'number' ? thick * (0.012 + 0.988 * o ** 0.8 * (1 - 0.12 * o)) : thick(o)], k * 4);
  }
  for (let k = 0; k < SPINE; k++) {
    const t = unit(sub(at[Math.min(SPINE - 1, k + 1)]!, at[Math.max(0, k - 1)]!)), u = unit(under(k / (SPINE - 1), at[k]!));
    let s = add(u, t, -dot(u, t));
    if (Math.hypot(...s) < 0.05) s = cross(t, [0.3, 0.1, 0.95]);
    side.set([...unit(s), 0], k * 4);
  }
  return { spine, under: side, smear, ink };
}

/**
 * An arm standing out of the sea, its tip curled: `look` 0 to 5, each bent its own way; `up` 0 to 1 how far it has come (it unrolls as it
 * comes), `tip` how far its tip has, which is later; `sway`: how it bends, at a point of it (0 root to 1 tip).
 */
export function standing(look: number, at: V3, yaw: number, tall: number, up: number, sway: number | ((u: number) => number), ink: number, tip = up): Bent {
  const lean = [-0.35, 0.28, -0.12, 0.45, -0.5, 0.1][look % 6]!, roll = [4.6, 5.6, 3.6, 4.2, 5.2, 6.2][look % 6]!, wave = 0.5 + 0.4 * hash(look, 1), n = 44, l = (1.62 / n) * tall, c = Math.cos(yaw), s = Math.sin(yaw), line: V3[] = [];
  let x = 0, y = -0.12 * tall;
  const way: number[] = [];
  for (let j = 0; j <= n; j++) {
    const u = j / n, a = lean * Math.sin(u * 3) * wave * 1.4 + (roll + 3.4 * (1 - tip)) * Math.max(0, u - 0.5 * clamp(0.3 + tip)) ** 2 * 3.2 * (1 + u) + (typeof sway === 'number' ? sway : sway(u)) * Math.sin(u * 3.4) * u;
    way.push(a);
    line.push([at[0] + x * c, at[1] + y, at[2] - x * s]);
    x += Math.sin(a) * l;
    y += Math.cos(a) * l;
  }
  const dir = (u: number): V3 => {
    const a = way[Math.round(lerp(0, n, 1 - (1 - u) ** 2))]!;
    return [Math.cos(a) * c, -Math.sin(a), -Math.cos(a) * s];
  };
  return bent(line, 1.62 * tall, 0.1 * tall, dir, ink);
}
