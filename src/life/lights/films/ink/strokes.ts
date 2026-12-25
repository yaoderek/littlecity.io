// Strokes of light (Slice 07): lightning as thick as a brush, beams, rings of lamplight; laid out here, drawn by ./stage.ts `light`. Pure.

import { cross, hash, unit, type V3 } from './maths';

const FLOATS = 14;

export class Strokes {
  data = new Float32Array(FLOATS * 6 * 256);
  corners = 0;

  clear(): this {
    this.corners = 0;
    return this;
  }
  private put(p: V3, half: number, d: V3, side: number, c: V3, a: number, u: number, v: number): void {
    if ((this.corners + 1) * FLOATS > this.data.length) {
      const more = new Float32Array(this.data.length * 2);
      more.set(this.data);
      this.data = more;
    }
    this.data.set([p[0], p[1], p[2], half, d[0], d[1], d[2], side, c[0], c[1], c[2], a, u, v], this.corners++ * FLOATS);
  }
  /** One length of a stroke, from `a` to `b`, so wide at each end. */
  line(a: V3, b: V3, wa: number, wb: number, c: V3, k = 1, ua = 0, ub = 1): void {
    const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    this.put(a, wa, d, -1, c, k, ua, -1);
    this.put(b, wb, d, -1, c, k, ub, -1);
    this.put(b, wb, d, 1, c, k, ub, 1);
    this.put(a, wa, d, -1, c, k, ua, -1);
    this.put(b, wb, d, 1, c, k, ub, 1);
    this.put(a, wa, d, 1, c, k, ua, 1);
  }
  /** A disc of light turned to the eye, drawn a little toward it. */
  halo(p: V3, r: number, c: V3, k = 1, toward = 0): void {
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] as const) this.put(p, r, [0, 0, 0], toward, c, k, u, v);
  }
  /**
   * Forked lightning from `a` to `b`: a brush stroke, not a wire. Few kinks, each length its own; thick where the hand pressed, thin
   * where it turned. `age` 0 to 1: how much of it has gone. `swell`: more on every width (its edge's colour drawn under it).
   */
  bolt(a: V3, b: V3, wide: number, c: V3, seed: number, age = 0, forks = 2, swell = 0): void {
    const n = 7 + Math.floor(hash(seed, 77) * 4), d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(...d), s = unit(cross(d, [0, 0, 1])), at: number[] = [0];
    for (let i = 1; i <= n; i++) at.push(at[i - 1]! + 0.35 + hash(seed, i));
    let p = a, side = 0;
    for (let i = 1; i <= n; i++) {
      const k = at[i]! / at[n]!, k0 = at[i - 1]! / at[n]!;
      side = i === n ? 0 : side * 0.35 + (hash(seed + 5, i) - 0.5 + (i % 2 ? 0.28 : -0.28)) * len * 0.13;
      const q: V3 = [a[0] + d[0] * k + s[0] * side, a[1] + d[1] * k + s[1] * side, a[2] + d[2] * k];
      const w = (j: number, u: number): number => (wide * (1 - 0.86 * u) * (0.35 + 0.95 * hash(seed + 9, j)) + swell * (1 - 0.7 * u)) * (1 - age);
      const over = 0.35 * wide / Math.max(1, Math.hypot(q[0] - p[0], q[1] - p[1])), m: V3 = [q[0] + (q[0] - p[0]) * over, q[1] + (q[1] - p[1]) * over, q[2]];
      this.line(p, m, w(i - 1, k0), w(i, k), c);
      if (forks > 0 && i < n && hash(seed + 21, i) > 0.48) {
        const o = side >= 0 ? 1 : -1, l = len * (0.2 + 0.28 * hash(seed + 41, i)) * (1 - 0.5 * k);
        this.bolt(q, [q[0] + (s[0] * o * 0.75 + (d[0] / len) * 0.8) * l, q[1] + (s[1] * o * 0.75 + (d[1] / len) * 0.8) * l, q[2]], wide * 0.4 * (1 - k * 0.5), c, seed * 3 + i, age, forks - 1, swell * 0.6);
      }
      p = q;
    }
  }
}
