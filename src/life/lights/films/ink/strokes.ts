// Strokes of light (Slice 07): lightning as thick as a brush, beams, rings of lamplight; laid out here, drawn by ./stage.ts `light`. Pure.

import { hash, type V3 } from './maths';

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
  /** Forked lightning from `a` to `b`: a living stroke, thick and thin, its branches thinner. `age` 0 to 1: how much of it is left. */
  bolt(a: V3, b: V3, wide: number, c: V3, seed: number, age = 0, forks = 2): void {
    const n = 11, len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    let p = a;
    for (let i = 1; i <= n; i++) {
      const k = i / n, off = i === n ? 0 : len * 0.075 * (i % 2 ? 1 : -1) * (0.35 + hash(seed, i));
      const q: V3 = [a[0] + (b[0] - a[0]) * k + off, a[1] + (b[1] - a[1]) * k + (hash(seed + 3, i) - 0.5) * len * 0.05, a[2] + (b[2] - a[2]) * k + off * 0.4 * (hash(seed + 5, i) - 0.5)];
      const w = wide * (1 - 0.72 * k) * (0.55 + 0.9 * hash(seed + 9, i)) * (1 - age), w0 = wide * (1 - 0.72 * (k - 1 / n)) * (0.55 + 0.9 * hash(seed + 9, i - 1)) * (1 - age);
      this.line(p, q, w0, w, c);
      if (forks > 0 && i > 1 && i < n - 1 && hash(seed + 21, i) > 0.52) {
        const s = hash(seed + 31, i) > 0.5 ? 1 : -1, l = len * (0.16 + 0.2 * hash(seed + 41, i));
        this.bolt(q, [q[0] + s * l, q[1] - l * (0.55 + 0.5 * hash(seed + 51, i)), q[2]], wide * 0.42 * (1 - k * 0.5), c, seed * 3 + i, age, forks - 1);
      }
      p = q;
    }
  }
}
