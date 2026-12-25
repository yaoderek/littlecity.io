// The ink kit's own shapes (Slice 07): a ball for clouds and drops, a claw of white water, a gull, a stack of rock. Pure. Owner: Slice.

import { cross, hash, type V3, unit } from './maths';

export interface Shape {
  position: Float32Array;
  normal: Float32Array;
}

/** A ball cut in triangles, `deep` times over (0: 20, 1: 80, 2: 320, 3: 1280). */
export function ball(deep: number): Shape {
  const g = (1 + Math.sqrt(5)) / 2;
  const v = ([[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]] as V3[]).map(unit);
  let f: [V3, V3, V3][] = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]].map(([a, b, c]) => [v[a!]!, v[b!]!, v[c!]!]);
  const mid = (a: V3, b: V3): V3 => unit([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
  for (let i = 0; i < deep; i++) f = f.flatMap(([a, b, c]) => {
    const x = mid(a, b), y = mid(b, c), z = mid(c, a);
    return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]] as [V3, V3, V3][];
  });
  const position = new Float32Array(f.flat(2));
  return { position, normal: position };
}

class Soup {
  p: number[] = [];
  n: number[] = [];
  tri(a: V3, b: V3, c: V3, na: V3, nb: V3, nc: V3): void {
    this.p.push(...a, ...b, ...c);
    this.n.push(...na, ...nb, ...nc);
  }
  /** A finger along `at`, its thickness from `r`, `flat` as deep as it is wide. */
  finger(at: (u: number) => V3, r: (u: number) => number, flat: number, rows = 10, seg = 7): void {
    const ring = (k: number): { p: V3[]; n: V3[] } => {
      const u = k / rows, c = at(u), a = at(Math.max(0, u - 0.02)), b = at(Math.min(1, u + 0.02)), d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      const x = unit(cross(d, [0, 0, 1])), z = cross(x, d), w = r(u), p: V3[] = [], n: V3[] = [];
      for (let j = 0; j <= seg; j++) {
        const t = (j / seg) * Math.PI * 2, s = Math.sin(t), q = Math.cos(t);
        p.push([c[0] + (x[0] * q + z[0] * s * flat) * w, c[1] + (x[1] * q + z[1] * s * flat) * w, c[2] + (x[2] * q + z[2] * s * flat) * w]);
        n.push(unit([x[0] * q + z[0] * s / flat, x[1] * q + z[1] * s / flat, x[2] * q + z[2] * s / flat]));
      }
      return { p, n };
    };
    let was = ring(0);
    for (let k = 1; k <= rows; k++) {
      const now = ring(k);
      for (let j = 0; j < seg; j++) {
        this.tri(was.p[j]!, now.p[j]!, now.p[j + 1]!, was.n[j]!, now.n[j]!, now.n[j + 1]!);
        this.tri(was.p[j]!, now.p[j + 1]!, was.p[j + 1]!, was.n[j]!, now.n[j + 1]!, was.n[j + 1]!);
      }
      was = now;
    }
  }
  done(): Shape {
    return { position: new Float32Array(this.p), normal: new Float32Array(this.n) };
  }
}

/** A claw of white water: a wrist, and four to six hooked fingers curling the one way (down and forward: −Y, bent to +X). About 1 long. */
export function claw(look: number): Shape {
  const s = new Soup(), n = 4 + (look % 3);
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1), a = -1.15 + 1.75 * k + (hash(look, i) - 0.5) * 0.25, l = 0.55 + 0.5 * hash(look + 7, i), bend = 1.5 + 1.1 * hash(look + 13, i), w = 0.13 + 0.05 * hash(look + 17, i);
    const root: V3 = [-0.22 + 0.44 * k, 0.1 - 0.12 * Math.abs(k - 0.5), (hash(look + 3, i) - 0.5) * 0.18];
    s.finger((u) => {
      // (An arc whose bend tightens to its tip.)
      let x = root[0], y = root[1];
      const m = 12;
      for (let j = 0; j < m; j++) {
        const q = (j / m) * u, t = a + bend * q * q * 1.35;
        x += (Math.sin(t) * l * u) / m;
        y -= (Math.cos(t) * l * u) / m;
      }
      return [x, y, root[2] * (1 - u * 0.4)];
    }, (u) => w * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, 0.28 + u * 0.34))) * Math.max(0.03, (1 - u) ** 0.55) * 1.25, 0.6);
  }
  s.finger((u) => [-0.36 + 0.72 * u, 0.13 - 0.05 * Math.cos((u - 0.5) * 3), 0], (u) => 0.2 * Math.max(0.05, Math.sin(Math.PI * u) ** 0.5), 0.75, 8, 8);
  return s.done();
}

/** A gull: two bent wings and a body, 1 from wing to wing; the shader flaps it. */
export function gull(): Shape {
  const s = new Soup();
  for (const w of [-1, 1]) s.finger((u) => [w * u * 0.5, 0.06 * Math.sin(u * 3) , -0.05 * u + 0.16 * u * u], (u) => 0.075 * (1 - u) ** 0.7 + 0.004, 0.22, 6, 5);
  s.finger((u) => [0, 0, -0.16 + 0.34 * u], (u) => 0.045 * Math.sin(Math.PI * (0.12 + 0.85 * u)), 1, 6, 6);
  return s.done();
}

/** One stack of rock out of the sea, 1 high: leaning, ledged, greener at its crown (./pack.ts colours are the caller's). */
export function stackRadius(look: number, y: number, a: number): number {
  const ledge = Math.floor(y * 7) + 0.6 * hash(look, Math.floor(y * 7));
  return 0.13 * (1.5 - 0.75 * y + 0.35 * Math.max(0, y - 0.8) * 4) * (0.86 + 0.2 * hash(look + 3, ledge)) * (1 + 0.16 * Math.sin(a * 3 + look + y * 4) + 0.09 * Math.sin(a * 7 + look * 2 - y * 9));
}
