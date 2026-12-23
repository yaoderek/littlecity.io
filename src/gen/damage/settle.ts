// Where broken pieces come to rest (Look 06). Owner: Mischief. Pure.
//
// The ground round a ruin as a small height map: the terrain, the heap, the broken wall. Pieces are laid on it one by
// one, each on the highest thing under it, leaning with what it lies on; then it is part of what the next one lies
// on. So nothing hangs in the air, nothing is in the ground, and a pile is a pile.

import type { Mat4 } from '@/core/mat4';
import { bounds, type Poly } from './poly';
import { about, multiplyRot, tiltTo, type Rot } from './turn';

const G = 0.1;
/** A piece settles this far into what it lies on (rubble gives a little). */
const SINK = 0.02;
/** The most points a piece is laid by. */
const MOST = 64;

export class Ground {
  private readonly w: number;
  private readonly d: number;
  /** World y of what a piece would lie on, NaN where none may lie. */
  private readonly h: Float32Array;
  /** The same before any piece was laid. */
  private readonly bare: Float32Array;
  /** The lowest open ground here. */
  private low = Infinity;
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
      this.low = Math.min(this.low, this.h[j * this.w + i]!);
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

  /** A piece's points turned, and how high its middle must be to touch (its points off the ground's edge are counted). */
  private rest(pts: Float32Array, turn: Rot, x: number, z: number, q: Float32Array): { y: number; off: number } {
    const [t0, t1, t2, t3, t4, t5, t6, t7, t8] = turn as unknown as [number, number, number, number, number, number, number, number, number];
    const { h, w, d, x0, z0 } = this;
    let y = -Infinity, off = 0;
    for (let p = 0; p < pts.length; p += 3) {
      const a = pts[p]!, b = pts[p + 1]!, c = pts[p + 2]!;
      const qx = t0 * a + t3 * b + t6 * c, qy = t1 * a + t4 * b + t7 * c, qz = t2 * a + t5 * b + t8 * c;
      q[p] = qx;
      q[p + 1] = qy;
      q[p + 2] = qz;
      const i = Math.floor((x + qx - x0) / G), j = Math.floor((z + qz - z0) / G);
      const g = i < 0 || j < 0 || i >= w || j >= d ? NaN : h[j * w + i]!;
      if (g !== g) off++;
      else if (g - qy > y) y = g - qy;
    }
    return { y, off: off / (pts.length / 3) };
  }

  /**
   * Lays a piece (its points about its middle) turned `turn`, at the best of the places offered: the one it comes to
   * lie closest on. There it tips whichever way lets it down, until nothing lets it lower: a slab on the edge of a heap
   * leans on it. Null if none will take it (all built on, or the pile there is `tall` already).
   */
  lay(all: Float32Array, turn: Rot, places: readonly (readonly [number, number])[], tall: number): { at: [number, number, number]; turn: Rot; gap: number } | null {
    const pts = fewOf(all);
    let r = 0;
    for (let i = 0; i < pts.length; i += 3) r = Math.max(r, Math.hypot(pts[i]!, pts[i + 1]!, pts[i + 2]!));
    const q = new Float32Array(all.length);
    const tries: { x: number; z: number; y: number; under: number; turn: Rot; score: number }[] = [];
    for (const [i, [x, z]] of places.entries()) {
      const under = this.at(x, z);
      if (Number.isNaN(under)) continue;
      const lean = multiplyRot(tiltTo(this.slope(x, z, Math.max(0.12, r * 0.6))), turn);
      const { y, off } = this.rest(pts, lean, x, z, q);
      // Over the edge of where it may lie (into a house beside it): not here.
      if (off > 0.12 || y === -Infinity || y - this.bareAt(x, z) > tall) continue;
      // Close on what is under it, and low rather than on top of the pile: big pieces slide off it.
      tries.push({ x, z, y, under, turn: lean, score: y - under + (y - this.low) * 0.45 + i * 0.03 });
    }
    tries.sort((a, b) => a.score - b.score);
    let best: (typeof tries)[number] | null = null;
    for (const at of tries) {
      const { x, z } = at;
      // It tips down.
      for (let step = 0.2; step > 0.05; ) {
        let to: { y: number; turn: Rot } | null = null;
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          const t = multiplyRot(about([Math.cos(a), 0, Math.sin(a)], step), at.turn);
          const { y, off } = this.rest(pts, t, x, z, q);
          if (off <= 0.12 && y < (to?.y ?? at.y) - 0.004) to = { y, turn: t };
        }
        if (to) Object.assign(at, to);
        else step /= 2;
      }
      at.y = this.rest(all, at.turn, x, z, q).y;
      // Held up by an edge alone, with nothing under its middle (hung on the lip of a broken wall), it would not stay.
      if (at.y - at.under <= r + 0.1) {
        best = at;
        break;
      }
    }
    if (!best) return null;
    const { x, z } = best;
    // How far its underside stands off what is under it, on the whole; and it is part of the ground now.
    let gap = 0, n = 0;
    for (let p = 0; p < q.length; p += 3) {
      const c = this.cell(x + q[p]!, z + q[p + 2]!);
      if (c < 0 || Number.isNaN(this.h[c]!)) continue;
      if (q[p + 1]! <= 0) {
        gap += best.y + q[p + 1]! - this.h[c]!;
        n++;
      }
    }
    for (let p = 0; p < q.length; p += 3) {
      const c = this.cell(x + q[p]!, z + q[p + 2]!);
      if (c < 0 || Number.isNaN(this.h[c]!)) continue;
      this.h[c] = Math.max(this.h[c]!, best.y - SINK + q[p + 1]!);
    }
    return { at: [x, best.y - SINK, z], turn: best.turn, gap: gap / Math.max(1, n) };
  }
}

/** Points over a piece's faces, about its middle, close enough together that nothing pokes between them. */
export function pointsOf(polys: readonly Poly[], from: readonly [number, number, number]): Float32Array {
  const out: number[] = [];
  // (Faces share corners and edges: each spot once.)
  const seen = new Set<number>();
  const push = (x: number, y: number, z: number): void => {
    const a = x - from[0], b = y - from[1], c = z - from[2];
    const k = (Math.round(a * 14) + 512) * 1048576 + (Math.round(b * 14) + 512) * 1024 + Math.round(c * 14) + 512;
    if (seen.has(k)) return;
    seen.add(k);
    out.push(a, b, c);
  };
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

/** Some of a big piece's points, evenly taken: enough to try places and turns by (its rest is by all of them). */
function fewOf(out: Float32Array): Float32Array {
  const n = out.length / 3, step = Math.ceil(n / MOST);
  if (step <= 1) return out;
  const few = new Float32Array(Math.ceil(n / step) * 3);
  for (let i = 0, k = 0; i < n; i += step, k += 3) {
    few[k] = out[i * 3]!;
    few[k + 1] = out[i * 3 + 1]!;
    few[k + 2] = out[i * 3 + 2]!;
  }
  return few;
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
