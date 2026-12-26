// The World Tree's leaves as they are seen (World 20). Owner: World. Pure.
//
// Great soft heaps: a heap is a few round masses, each knobbled all over with smaller ones, as a wood is seen from across a valley.
// Pale where the sun lies on them, deep and blue beneath; what of a mass lies inside another is never made.

import { CELL_H } from '@/core/grid';
import { rand } from '@/core/rand';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { SUN } from '@/parts/ground/kit';
import { C, deckOf, type Limb, type P3 } from './shape';

type Rgb = readonly [number, number, number];
const LEAF: readonly Rgb[] = [[112, 156, 124], [118, 170, 114], [148, 198, 116], [186, 222, 134], [224, 240, 162]];
const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
const unit = (x: number, y: number, z: number): P3 => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
function leafAt(t: number): Rgb {
  const v = clamp(t) * (LEAF.length - 1), i = Math.min(LEAF.length - 2, Math.floor(v)), f = v - i, a = LEAF[i]!, b = LEAF[i + 1]!;
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

/** A round mass: its middle, how wide and how high. */
export interface Mass3 { x: number; y: number; z: number; w: number; h: number }

/** An even ball of points, cut from an eight-sided one: 8 n² faces. */
const balls = new Map<number, { p: P3[]; f: [number, number, number][] }>();
function ball(n: number): { p: P3[]; f: [number, number, number][] } {
  const hit = balls.get(n);
  if (hit) return hit;
  const p: P3[] = [], f: [number, number, number][] = [], id = new Map<string, number>();
  const at = (x: number, y: number, z: number): number => {
    const k = `${x},${y},${z}`;
    let i = id.get(k);
    if (i === undefined) id.set(k, (i = p.push(unit(Math.sin((x / n) * Math.PI / 2), Math.sin((y / n) * Math.PI / 2), Math.sin((z / n) * Math.PI / 2))) - 1));
    return i;
  };
  for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) {
    const q = (a: number, b: number): number => at(sx * a, sy * b, sz * (n - a - b)), out = sx * sy * sz > 0;
    const tri = (a: number, b: number, c: number): void => void f.push(out ? [a, b, c] : [a, c, b]);
    tri(q(i, j), q(i + 1, j), q(i, j + 1));
    if (i + j + 1 < n) tri(q(i + 1, j), q(i + 1, j + 1), q(i, j + 1));
  }
  const b = { p, f };
  balls.set(n, b);
  return b;
}

/** How finely it is drawn: near by, on a phone, from afar. */
export interface Fine { tuft: number; seg: number; core: number; /** Of the wood: how long a length of a bough is, and how many of its plates. */ long: number; plates: number; hung: boolean }
export const FINE = {
  near: { tuft: 1, seg: 8, core: 5, long: 1, plates: 1, hung: true },
  phone: { tuft: 1.3, seg: 6, core: 4, long: 1.5, plates: 0.75, hung: true },
  far: { tuft: 1.6, seg: 5, core: 3, long: 2.4, plates: 0.6, hung: false },
} as const satisfies Record<string, Fine>;

/** Which way a tuft hangs: out of its mass, and drooping. */
const DROOP = 0.55;
/** How far a tuft stands out of its mass, and how far it looks its own way and not its mass's: more of either, and the pen draws more of its edge. */
const DEEP = 0.66, SOFT = 0.62;
/**
 * Draws masses that lie in one another as one heap: a plain ball inside each, and all over it tufts, round and flattened, the upper
 * lying over the lower. Where one lies over another the pen follows its edge. `low`, `high`: from where to where it goes from dark to light.
 */
export function heap(b: MeshBuilder, list: readonly Mass3[], seed: number, low: number, high: number, tuft: number, fine: Fine, away: (p: P3) => boolean = () => false): void {
  tuft *= fine.tuft;
  const inside = (q: P3, k: number, by: number): boolean => list.some((o, j) => j !== k && ((q[0] - o.x) / o.w) ** 2 + ((q[1] - o.y) / o.h) ** 2 + ((q[2] - o.z) / o.w) ** 2 < by);
  const tone = (y: number, uy: number, sun: number): number => 0.04 + 0.36 * clamp((y - low) / (high - low)) + 0.46 * clamp(0.5 + 0.5 * uy + 0.22 * sun);
  list.forEach((m, k) => {
    const size = (m.w * 2 + m.h) / 3, hue = (rand(seed, k, 'hue') - 0.5) * 0.18;
    b.setInk(`leaf${seed}-${k}`);
    const core = ball(size > 2.2 ? fine.core : Math.min(4, fine.core)), at = core.p.map((d): P3 => [m.x + d[0] * m.w * 0.97, m.y + d[1] * m.h * 0.97, m.z + d[2] * m.w * 0.97]), hid = at.map((q) => inside(q, k, 0.8) || away(q));
    for (const t of core.f) {
      if (hid[t[0]] && hid[t[1]] && hid[t[2]]) continue;
      const n = t.map((i): P3 => { const d = core.p[i]!; return unit(d[0] / m.w, d[1] / m.h, d[2] / m.w); });
      b.tri(at[t[0]]!, at[t[1]]!, at[t[2]]!, { normals: n, colors: t.map((i) => leafAt(tone(at[i]![1], core.p[i]![1], 0) - 0.16 + hue)) });
    }
    const count = Math.round((12.6 * ((m.w * m.w + 2 * m.w * m.h) / 3)) / (tuft * tuft * 1.9));
    for (let i = 0; i < count; i++) {
      const y = 1 - (2 * (i + 0.5)) / count, a = i * 2.39996 + seed + k, q = Math.sqrt(1 - y * y);
      const d = unit(Math.cos(a) * q + (rand(seed, k, i, 1) - 0.5) * 0.22, y + (rand(seed, k, i, 2) - 0.5) * 0.22, Math.sin(a) * q + (rand(seed, k, i, 3) - 0.5) * 0.22);
      const o: P3 = [m.x + d[0] * m.w, m.y + d[1] * m.h, m.z + d[2] * m.w];
      if (inside(o, k, 1.02) || away(o)) continue;
      const N = unit(d[0] / m.w, d[1] / m.h, d[2] / m.w), sun = N[0] * SUN[0] + N[2] * SUN[1], s = tuft * (0.8 + 0.62 * rand(seed, k, i, 's') ** 1.6), base = tone(o[1], N[1], sun) + hue + (rand(seed, k, i, 'tone') - 0.5) * 0.06;
      // Its own frame: out (Z), across (X), and up along the mass (Y).
      const Z = unit(N[0], N[1] - DROOP * (1 - Math.abs(N[1])), N[2]), X = Math.abs(Z[1]) > 0.97 ? unit(1, 0, 0) : unit(Z[2], 0, -Z[0]), Y: P3 = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]];
      const SEG = fine.seg, turn = rand(seed, k, i, 't') * 6.28;
      const point = (r: number, j: number): { p: P3; n: P3; c: Rgb } => {
        const w = (j / SEG) * Math.PI * 2 + turn, e = (r / 2) * 1.62, x = Math.sin(e) * Math.cos(w), v = Math.sin(e) * Math.sin(w), z = Math.cos(e);
        const p: P3 = [0, 1, 2].map((c) => o[c]! + (X[c]! * x + Y[c]! * v) * s + Z[c]! * (z * DEEP - 0.4 * DEEP) * s) as P3;
        const own = [0, 1, 2].map((c) => X[c]! * x + Y[c]! * v + Z[c]! * z * 1.3) as P3;
        return { p, n: unit(N[0] + own[0] * SOFT, N[1] + own[1] * SOFT, N[2] + own[2] * SOFT), c: leafAt(base + 0.13 * v + 0.05 * z - 0.03) };
      };
      const top = point(0, 0);
      const r1 = Array.from({ length: SEG }, (_, j) => point(1, j)), r2 = Array.from({ length: SEG }, (_, j) => point(2, j));
      for (let j = 0; j < SEG; j++) {
        const g = (j + 1) % SEG, [p, q2, v, w] = [r1[j]!, r1[g]!, r2[g]!, r2[j]!];
        b.tri(top.p, p.p, q2.p, { normals: [top.n, p.n, q2.n], colors: [top.c, p.c, q2.c] });
        b.quad(p.p, w.p, v.p, q2.p, { normals: [p.n, w.n, v.n, q2.n], colors: [p.c, w.c, v.c, q2.c] });
      }
    }
  });
}

const begun = (): MeshBuilder => {
  const b = new MeshBuilder({ ink: 'world-tree-leaf' });
  b.setPattern(airborne(PATTERN.leaves)).setSway((_x, _y, _z) => 0.22);
  return b;
};

/** The masses round and under a bough's garden: its homes stand in the top of them. */
export function gardenMasses(l: Limb, k: number): Mass3[] {
  const [cx, dy, cz] = deckOf(l), x = cx - C, z = cz - C, top = (dy + 1) * CELL_H, r = l.r, n = [0, 0, 3, 5, 6, 7][r]!, list: Mass3[] = [];
  list.push({ x, y: top - 0.25 - (0.3 * r + 0.35), z, w: r * 0.86, h: 0.3 * r + 0.35 });
  for (let i = 0; i < n; i++) {
    const a = ((i + (rand(k, i, 'a') - 0.5) * 0.5) / n) * Math.PI * 2 + k, s = (0.68 + 0.25 * r) * (0.8 + 0.4 * rand(k, i, 's')), h = s * 0.8, at = r * 0.8;
    list.push({ x: x + Math.cos(a) * at, y: top - h - 0.3 + 0.4 * rand(k, i, 'y'), z: z + Math.sin(a) * at, w: s, h });
  }
  return list;
}
export function gardenLeaves(l: Limb, k: number, fine: Fine = FINE.near): MeshData {
  const b = begun(), list = gardenMasses(l, k), [cx, dy, cz] = deckOf(l), top = (dy + 1) * CELL_H, high = Math.max(...list.map((m) => m.y + m.h));
  // (Nothing grows up through its floor.)
  heap(b, list, 500 + k, high - 1.4 - l.r * 0.6, high, 0.82 + 0.09 * l.r, fine, (p) => p[1] > top - 0.05 && Math.abs(p[0] - cx + C) + Math.abs(p[2] - cz + C) < l.r - 0.4);
  return b.build();
}

/** The crown's own masses, between and round the crown's gardens; in parts, each to move by itself. */
export function crownParts(): Mass3[][] {
  const parts: Mass3[][] = [];
  const ring = (turns: readonly number[], R: number, y: number, w: number, h: number, seed: number): void => {
    for (let i = 0; i < turns.length; i++) {
      const v = (q: string): number => rand(seed, i, q) - 0.5, a = turns[i]! + v('a') * 0.12, at = R + v('r') * 1.4, s = 1 + v('s') * 0.3;
      const x = Math.cos(a) * at, z = Math.sin(a) * at, Y = y + v('y') * 1.3, W = w * s, H = h * s;
      const list: Mass3[] = [{ x, y: Y, z, w: W, h: H }];
      // Lesser masses about its foot and its shoulder, outward.
      for (let j = 0; j < 4; j++) {
        const c = a + (j - 1.5) * 0.85 + v(`c${j}`) * 0.4, q = W * (0.78 + v(`q${j}`) * 0.2), e = W * (0.5 + v(`e${j}`) * 0.22);
        list.push({ x: x + Math.cos(c) * q, y: Y - H * (0.28 + v(`h${j}`) * 0.7), z: z + Math.sin(c) * q, w: e, h: e * 0.78 });
      }
      parts.push(list);
    }
  };
  // (Not close all round: the sky shows between them, and the light over them.)
  ring([0, 0.82, 1.5, 2.72, 3.5, 4.22, 5.32], 13.7, 36.3, 4.3, 3.1, 71);
  ring([0.4, 2.1, 3.1, 4.8], 7.6, 38, 3.9, 2.6, 72);
  ring([1.2, 5.9, 3.9], 3.7, 39.2, 2.5, 1.9, 73);
  return parts;
}
export function crownLeaves(list: Mass3[], k: number, fine: Fine = FINE.near): MeshData {
  const b = begun();
  heap(b, list, 800 + k, 33, 42, 1.45, fine);
  return b.build();
}
