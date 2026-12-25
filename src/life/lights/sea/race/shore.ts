// The shore as a racing boat meets it (Sea 44): how far a point is from the rock, and which way off it lies, smooth all along. The land
// is drawn with its columns' corners rounded, so the steps of the columns are smoothed out here just as they are in the picture: a boat
// slides along what is seen and catches on nothing. Laid once for a course's waters. Pure. Owner: Sea.

import type { Solid } from '@/empire/voyage/sailing';

/** Points a column is divided into, each way. */
const FINE = 2;

export interface Shore {
  /** Columns to the rock (under 0: in it), at most about 20. */
  off(x: number, z: number): number;
  /** The way off it (a unit), written to `out`. */
  away(x: number, z: number, out: [number, number]): void;
}

/** The squared distance to the nearest point where `f` is 0, along one row (Felzenszwalb's lower envelope). */
function envelope(f: Float32Array, n: number, d: Float32Array, v: Int32Array, z: Float32Array): void {
  let k = 0;
  v[0] = 0;
  z[0] = -1e9;
  z[1] = 1e9;
  for (let q = 1; q < n; q++) {
    let s = (f[q]! + q * q - (f[v[k]!]! + v[k]! * v[k]!)) / (2 * q - 2 * v[k]!);
    while (s <= z[k]!) {
      k--;
      s = (f[q]! + q * q - (f[v[k]!]! + v[k]! * v[k]!)) / (2 * q - 2 * v[k]!);
    }
    v[++k] = q;
    z[k] = s;
    z[k + 1] = 1e9;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1]! < q) k++;
    d[q] = (q - v[k]!) ** 2 + f[v[k]!]!;
  }
}
function distances(on: (i: number) => boolean, w: number, h: number): Float32Array {
  const g = new Float32Array(w * h), n = Math.max(w, h), f = new Float32Array(n), d = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1);
  for (let i = 0; i < g.length; i++) g[i] = on(i) ? 0 : 1e6;
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = g[x + y * w]!;
    envelope(f, h, d, v, z);
    for (let y = 0; y < h; y++) g[x + y * w] = d[y]!;
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = g[x + y * w]!;
    envelope(f, w, d, v, z);
    for (let x = 0; x < w; x++) g[x + y * w] = Math.sqrt(d[x]!);
  }
  return g;
}

/** The shore within a box of columns. */
export function layShore(solid: Solid, x0: number, z0: number, x1: number, z1: number): Shore {
  const w = (x1 - x0) * FINE, h = (z1 - z0) * FINE, land = new Uint8Array(w * h);
  for (let j = 0; j < z1 - z0; j++) for (let i = 0; i < x1 - x0; i++) if (solid(x0 + i + 0.5, z0 + j + 0.5)) {
    const at = i * FINE + j * FINE * w;
    land[at] = land[at + 1] = land[at + w] = land[at + w + 1] = 1;
  }
  const toLand = distances((i) => land[i] === 1, w, h), toSea = distances((i) => land[i] === 0, w, h);
  let d = new Float32Array(w * h), e = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = Math.max(-20, Math.min(20, (land[i] ? 0.5 - toSea[i]! : toLand[i]! - 0.5) / FINE));
  // (The columns' steps smoothed away: three rounds of the nine about each.)
  for (let r = 0; r < 3; r++) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0;
      for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) s += d[Math.max(0, Math.min(w - 1, x + p)) + Math.max(0, Math.min(h - 1, y + q)) * w]!;
      e[x + y * w] = s / 9;
    }
    [d, e] = [e, d];
  }
  const off = (x: number, z: number): number => {
    const u = Math.max(0, Math.min(w - 1.001, (x - x0) * FINE - 0.5)), v = Math.max(0, Math.min(h - 1.001, (z - z0) * FINE - 0.5));
    const i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, k = i + j * w;
    return (d[k]! * (1 - p) + d[k + 1]! * p) * (1 - q) + (d[k + w]! * (1 - p) + d[k + w + 1]! * p) * q;
  };
  return {
    off,
    away(x, z, out) {
      const gx = off(x + 0.6, z) - off(x - 0.6, z), gz = off(x, z + 0.6) - off(x, z - 0.6), l = Math.hypot(gx, gz) || 1;
      out[0] = gx / l;
      out[1] = gz / l;
    },
  };
}
