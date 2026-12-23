// Where broken pieces come to rest (Look 06). Owner: Mischief. Pure.
//
// The ground round a ruin as a small height map: the terrain, the heap, the broken wall. Pieces are laid on it one by
// one, each on the highest thing under it, leaning with what it lies on; then it is part of what the next one lies
// on. So nothing hangs in the air, nothing is in the ground, and a pile is a pile.

import type { Mat4 } from '@/core/mat4';
import { bounds, type Poly } from './poly';
import { multiplyRot, tiltTo, type Rot } from './turn';

const G = 0.1;
/** A piece settles this far into what it lies on (rubble gives a little). */
const SINK = 0.02;

export class Ground {
  private readonly w: number;
  private readonly d: number;
  /** World y of what a piece would lie on, NaN where none may lie. */
  private readonly h: Float32Array;
  /** The same before any piece was laid. */
  private readonly bare: Float32Array;
  constructor(private readonly x0: number, private readonly z0: number, x1: number, z1: number) {
    this.w = Math.round((x1 - x0) / G);
    this.d = Math.round((z1 - z0) / G);
    this.h = new Float32Array(this.w * this.d).fill(NaN);
    this.bare = new Float32Array(this.h);
  }
  /** A column's surface, by a function of the point. */
  column(x: number, z: number, y: (x: number, z: number) => number): void {
    const n = Math.round(1 / G);
    const i0 = Math.round((x - this.x0) / G), j0 = Math.round((z - this.z0) / G);
    for (let j = j0; j < j0 + n; j++) for (let i = i0; i < i0 + n; i++) {
      if (i < 0 || j < 0 || i >= this.w || j >= this.d) continue;
      this.h[j * this.w + i] = this.bare[j * this.w + i] = y(this.x0 + (i + 0.5) * G, this.z0 + (j + 0.5) * G);
    }
  }
  private cell(x: number, z: number): number {
    const i = Math.floor((x - this.x0) / G), j = Math.floor((z - this.z0) / G);
    return i < 0 || j < 0 || i >= this.w || j >= this.d ? -1 : j * this.w + i;
  }
  at(x: number, z: number): number {
    const c = this.cell(x, z);
    return c < 0 ? NaN : this.h[c]!;
  }
  bareAt(x: number, z: number): number {
    const c = this.cell(x, z);
    return c < 0 ? NaN : this.bare[c]!;
  }

  /** The way the surface leans under a piece of radius r. */
  private slope(x: number, z: number, r: number): [number, number, number] {
    const y = this.at(x, z);
    const s = (dx: number, dz: number): number => {
      const v = this.at(x + dx, z + dz);
      return Number.isNaN(v) ? y : v;
    };
    const lim = (v: number): number => Math.max(-0.55, Math.min(0.55, v));
    const gx = lim((s(r, 0) - s(-r, 0)) / (2 * r)), gz = lim((s(0, r) - s(0, -r)) / (2 * r));
    const l = Math.hypot(gx, 1, gz);
    return [-gx / l, 1 / l, -gz / l];
  }

  /**
   * Lays a piece (its points about its middle) turned `turn`, at the best of the places offered: the one it sits
   * closest on. Null if none will take it (all built on, or the pile there is `tall` already).
   */
  lay(pts: Float32Array, turn: Rot, places: readonly (readonly [number, number])[], tall: number): { at: [number, number, number]; turn: Rot; gap: number } | null {
    let r = 0;
    for (let i = 0; i < pts.length; i += 3) r = Math.max(r, Math.hypot(pts[i]!, pts[i + 1]!, pts[i + 2]!));
    let best: { at: [number, number, number]; turn: Rot; gap: number } | null = null;
    let bestScore = Infinity;
    let bestPts: Float32Array | null = null;
    for (const [i, [x, z]] of places.entries()) {
      if (Number.isNaN(this.at(x, z))) continue;
      const lean = multiplyRot(tiltTo(this.slope(x, z, Math.max(0.12, r * 0.6))), turn);
      const q = new Float32Array(pts.length);
      let y = -Infinity;
      let off = 0;
      for (let p = 0; p < pts.length; p += 3) {
        const a = pts[p]!, b = pts[p + 1]!, c = pts[p + 2]!;
        q[p] = lean[0]! * a + lean[3]! * b + lean[6]! * c;
        q[p + 1] = lean[1]! * a + lean[4]! * b + lean[7]! * c;
        q[p + 2] = lean[2]! * a + lean[5]! * b + lean[8]! * c;
        const g = this.at(x + q[p]!, z + q[p + 2]!);
        if (Number.isNaN(g)) off++;
        else if (g - q[p + 1]! > y) y = g - q[p + 1]!;
      }
      // Over the edge of where it may lie (into a house beside it): not here.
      if (off > pts.length / 3 / 8 || y === -Infinity) continue;
      // How far its underside stands off what is under it, on the whole.
      let gap = 0, n = 0, top = -Infinity;
      for (let p = 0; p < q.length; p += 3) {
        top = Math.max(top, q[p + 1]!);
        if (q[p + 1]! > 0) continue;
        const g = this.at(x + q[p]!, z + q[p + 2]!);
        if (Number.isNaN(g)) continue;
        gap += y + q[p + 1]! - g;
        n++;
      }
      gap /= Math.max(1, n);
      if (y + top - this.bareAt(x, z) > tall) continue;
      const score = gap + i * 0.03;
      if (score < bestScore) {
        bestScore = score;
        best = { at: [x, y - SINK, z], turn: lean, gap };
        bestPts = q;
      }
    }
    if (best && bestPts) {
      for (let p = 0; p < bestPts.length; p += 3) {
        const c = this.cell(best.at[0] + bestPts[p]!, best.at[2] + bestPts[p + 2]!);
        if (c < 0 || Number.isNaN(this.h[c]!)) continue;
        this.h[c] = Math.max(this.h[c]!, best.at[1] + bestPts[p + 1]!);
      }
    }
    return best;
  }
}

/** Points over a piece's faces, about its middle, close enough together that nothing pokes between them. */
export function pointsOf(polys: readonly Poly[], from: readonly [number, number, number]): Float32Array {
  const out: number[] = [];
  const push = (x: number, y: number, z: number): void => void out.push(x - from[0], y - from[1], z - from[2]);
  for (const p of polys) {
    const n = p.v.length;
    let cx = 0, cy = 0, cz = 0;
    for (let i = 0; i < n; i++) {
      const a = p.v[i]!, b = p.v[(i + 1) % n]!;
      const m = Math.max(1, Math.ceil(Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!) / 0.16));
      for (let k = 0; k < m; k++) push(a[0]! + ((b[0]! - a[0]!) * k) / m, a[1]! + ((b[1]! - a[1]!) * k) / m, a[2]! + ((b[2]! - a[2]!) * k) / m);
      cx += a[0]!; cy += a[1]!; cz += a[2]!;
    }
    push(cx / n, cy / n, cz / n);
  }
  return Float32Array.from(out);
}

/** The middle of a piece: the middle of the box round it. */
export function middleOf(polys: readonly Poly[]): [number, number, number] {
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (const p of polys) {
    const b = bounds(p);
    x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); z0 = Math.min(z0, b[2]);
    x1 = Math.max(x1, b[3]); y1 = Math.max(y1, b[4]); z1 = Math.max(z1, b[5]);
  }
  return [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
}

/** The world matrix that turns a piece about its middle (`from`) and puts the middle `at`. */
export function placed(turn: Rot, from: readonly number[], at: readonly number[]): Mat4 {
  const [a, b, c, d, e, f, g, h, i] = turn as [number, number, number, number, number, number, number, number, number];
  const [x, y, z] = from as [number, number, number];
  return [a, b, c, 0, d, e, f, 0, g, h, i, 0, at[0]! - (a * x + d * y + g * z), at[1]! - (b * x + e * y + h * z), at[2]! - (c * x + f * y + i * z), 1];
}
