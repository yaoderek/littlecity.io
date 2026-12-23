// A tower's wall broken as masonry (Look 06). Owner: Mischief. Pure.
//
// A round tower's wall is drawn as a ring of narrow faces, each as tall as the whole tower: broken along those
// faces it flew apart as needles. Here a shaft's wall is cut the way stone breaks, along its courses: into blocks a
// few courses high and a third or a quarter of the way round, with toothed joints, each closed to the thickness of a
// real wall, its broken faces showing. What was fixed on the wall (a window, a band) goes with the block it was on;
// the cap (the roof, a belfry, a lantern room) stays one piece.

import { CELL_H, keyY } from '@/core/grid';
import { hashCombine, rand } from '@/core/rand';
import { SHAFT_KINDS } from '@/world/rubble';
import { STONE_KINDS, type Column, type Profile } from './field';
import { area, backOf, bounds, centroid, clip, normalOf, vert, type Poly, type Vert } from './poly';
import { PATTERN } from '@/gen/mesh';

/** Height of a course of stone, and how thick a shaft's wall is. */
export const COURSE = CELL_H / 4;
export const SHAFT_WALL = 0.11;

export interface Shaft {
  col: Column;
  cx: number;
  cz: number;
  /** Where its cap begins: above this it is one piece. */
  capY: number;
}

/** The structure as a hollow shaft on one column, or null. */
export function shaftOf(prof: Profile): Shaft | null {
  const { s, plan } = prof;
  if (!SHAFT_KINDS.has(s.kind) || prof.columns.size !== 1) return null;
  const col = [...prof.columns.values()][0]!;
  let capY = col.top - 0.02;
  for (const f of plan.featuresByStructure.get(s.id) ?? []) {
    // An open belfry and its roof come down together; a lantern room with its gallery.
    if (f.type === 'belfry' && f.cell !== undefined) capY = Math.min(capY, keyY(f.cell) * CELL_H + 0.14);
    if (f.type === 'cap' && (f.variant === 'lantern-room' || f.variant === 'belvedere') && s.cells.length > 1) capY = Math.min(capY, col.top - CELL_H - 0.17);
  }
  return { col, cx: col.x + 0.5, cz: col.z + 0.5, capY };
}

/** Flat four-sided faces drawn as two triangles, put back together (half the cutting, and no seam across a stone). */
export function mergeQuads(polys: readonly Poly[]): Poly[] {
  const same = (a: Vert, b: Vert): boolean => Math.abs(a[0]! - b[0]!) + Math.abs(a[1]! - b[1]!) + Math.abs(a[2]! - b[2]!) < 1e-6;
  const out: Poly[] = [];
  for (let i = 0; i < polys.length; i++) {
    const p = polys[i]!, q = polys[i + 1];
    if (q && p.v.length === 3 && q.v.length === 3 && p.ink === q.ink && p.pattern === q.pattern && same(p.v[0]!, q.v[0]!) && same(p.v[2]!, q.v[1]!)) {
      const [a, b, c] = p.v as [Vert, Vert, Vert];
      const d = q.v[2]!;
      const ux = b[0]! - a[0]!, uy = b[1]! - a[1]!, uz = b[2]! - a[2]!, wx = c[0]! - a[0]!, wy = c[1]! - a[1]!, wz = c[2]! - a[2]!;
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      const off = nx * (d[0]! - a[0]!) + ny * (d[1]! - a[1]!) + nz * (d[2]! - a[2]!);
      if (Math.abs(off) < 1e-5 * (Math.hypot(nx, ny, nz) || 1)) {
        out.push({ v: [a, b, c, d], pattern: p.pattern, ink: p.ink });
        i++;
        continue;
      }
    }
    out.push(p);
  }
  return out;
}

interface Span {
  a0: number;
  a1: number;
  id: string;
}

const TAU = Math.PI * 2;
/** The blocks of a shaft, course by course: which block each stretch of the ring belongs to. Fixed by the structure's seed, whatever broke. */
function blocksOf(seed: number, courses: number): Span[][] {
  // A very tall one breaks into bigger blocks, not more of them.
  const big = Math.max(1, courses / 44);
  const tiers: { from: number; to: number; n: number; at: number[] }[] = [];
  for (let k = 0, t = 0; k < courses; t++) {
    const size = Math.round((2 + Math.floor(rand(seed, 'tier', t) * 3)) * big);
    const n = rand(seed, 'tier-n', t) < 0.3 ? 2 : rand(seed, 'tier-n2', t) < 0.6 ? 3 : 4;
    const turn = rand(seed, 'tier-a', t) * TAU;
    tiers.push({ from: k, to: Math.min(courses, k + size), n, at: Array.from({ length: n }, (_, j) => turn + (j / n) * TAU + (rand(seed, 'joint', t, j) - 0.5) * (0.9 / n)) });
    k += size;
  }
  const out: Span[][] = [];
  tiers.forEach((tier, t) => {
    const up = tiers[t + 1];
    for (let k = tier.from; k < tier.to; k++) {
      // The joints step from course to course, as bonded stone does.
      const edge = (j: number): number => {
        const i = ((j % tier.n) + tier.n) % tier.n;
        return tier.at[i]! + (j >= tier.n ? TAU : 0) + (k % 2 ? 0.13 : -0.13) + (rand(seed, 'jog', k, i) - 0.5) * 0.12;
      };
      const row: Span[] = [];
      for (let j = 0; j < tier.n; j++) {
        const a0 = edge(j), a1 = edge(j + 1);
        // Along the top of a tier some stones stay with the block above.
        if (up && k === tier.to - 1 && rand(seed, 'bond', t, j) < 0.7) {
          const f = 0.35 + rand(seed, 'bond-f', t, j) * 0.3;
          const m = a0 + (a1 - a0) * f;
          const mid = (m + a1) / 2;
          let owner = 0;
          for (let i = 0; i < up.n; i++) {
            const lo = up.at[i]!, hi = i + 1 < up.n ? up.at[i + 1]! : up.at[0]! + TAU;
            if ((((mid - lo) % TAU) + TAU) % TAU < hi - lo) owner = i;
          }
          row.push({ a0, a1: m, id: `${t}:${j}` }, { a0: m, a1, id: `${t + 1}:${owner}` });
        } else row.push({ a0, a1, id: `${t}:${j}` });
      }
      // No stretch reaches half way round (it is cut out by two planes through the middle).
      out.push(row.flatMap((s) => (s.a1 - s.a0 > 2.4 ? [{ ...s, a1: (s.a0 + s.a1) / 2 }, { ...s, a0: (s.a0 + s.a1) / 2 }] : [s])));
    }
  });
  return out;
}

export interface Piece {
  id: string;
  polys: Poly[];
  /** The way the wall it came from faced (the thin way through it), or straight up for a cap. */
  thin: [number, number, number];
  kind: 'wall' | 'cap' | 'crumb';
}

/** Is this one of the shaft's wall faces (not a band, a sill, a floor)? */
export function isWall(p: Poly, sh: { cx: number; cz: number }, walls: ReadonlySet<number>): boolean {
  if (!walls.has(p.ink)) return false;
  const [nx, ny, nz] = normalOf(p);
  if (Math.abs(ny) > 0.35) return false;
  const c = centroid(p);
  const rx = c[0] - sh.cx, rz = c[2] - sh.cz;
  const r = Math.hypot(rx, rz);
  return r > 0.15 && (nx * rx + nz * rz) / r > 0.6;
}

/** What came off a shaft, as the blocks it breaks into. */
export function* breakShaft(removed: readonly Poly[], prof: Profile, sh: Shaft, walls: ReadonlySet<number>, colors: { broken: readonly number[]; inside: readonly number[] }, inkOf: (name: string) => number): Generator<void, Piece[]> {
  const seed = prof.s.seed;
  const base = sh.col.base;
  const courses = Math.max(1, Math.ceil((sh.capY - base) / COURSE));
  const spans = blocksOf(seed, courses);
  const groups = new Map<string, Poly[]>();
  const add = (id: string, p: Poly): void => {
    const l = groups.get(id);
    if (l) l.push(p);
    else groups.set(id, [p]);
  };
  const idAt = (x: number, y: number, z: number): string => {
    const k = Math.max(0, Math.min(courses - 1, Math.floor((y - base) / COURSE)));
    const a = Math.atan2(z - sh.cz, x - sh.cx);
    for (const s of spans[k]!) if ((((a - s.a0) % TAU) + TAU) % TAU <= s.a1 - s.a0) return s.id;
    return spans[k]![0]!.id;
  };
  const cut = (poly: Poly): void => {
    const b = bounds(poly);
    if (Math.max(b[3] - b[0], b[4] - b[1], b[5] - b[2]) < 0.2 && !walls.has(poly.ink)) {
      add(idAt(...centroid(poly)), poly);
      return;
    }
    const k0 = Math.max(0, Math.min(courses - 1, Math.floor((b[1] - base + 1e-6) / COURSE)));
    const k1 = Math.max(k0, Math.min(courses - 1, Math.floor((b[4] - base - 1e-6) / COURSE)));
    for (let k = k0; k <= k1; k++) {
      let row: Poly | null = poly;
      if (k > k0) row = clip(row, 0, -1, 0, base + k * COURSE);
      if (row && k < k1) row = clip(row, 0, 1, 0, -(base + (k + 1) * COURSE));
      if (!row) continue;
      for (const s of spans[k]!) {
        // Between two planes through the shaft's middle.
        const c0 = Math.cos(s.a0), s0 = Math.sin(s.a0), c1 = Math.cos(s.a1), s1 = Math.sin(s.a1);
        const q = clip(row, s0, 0, -c0, -(s0 * sh.cx - c0 * sh.cz));
        const r = q && clip(q, -s1, 0, c1, s1 * sh.cx - c1 * sh.cz);
        if (r && area(r) > 1e-6) add(s.id, r);
      }
    }
  };
  const cap: Poly[] = [];
  for (const p of removed) {
    const b = bounds(p);
    if (b[1] >= sh.capY - 0.01 || centroid(p)[1] > sh.capY + 0.12) cap.push(p);
    else if (b[4] > sh.capY + 0.01 && walls.has(p.ink)) {
      const lo = clip(p, 0, 1, 0, -sh.capY), hi = clip(p, 0, -1, 0, sh.capY);
      if (lo) cut(lo);
      if (hi) cap.push(hi);
    } else cut(p);
  }
  const out: Piece[] = [];
  let n0 = 0;
  for (const [id, polys] of groups) {
    if (n0++ % 8 === 0) yield;
    const ink = inkOf(`block:${id}`);
    const wall = polys.filter((p) => isWall(p, sh, walls));
    if (wall.length === 0) continue; // a sliver of trim with no stone behind it
    const n: [number, number, number] = [0, 0, 0];
    for (const p of wall) {
      const a = area(p), m = normalOf(p);
      for (let i = 0; i < 3; i++) n[i]! += m[i]! * a;
      p.ink = ink;
    }
    const l = Math.hypot(...n) || 1;
    out.push({ id, kind: 'wall', polys: [...polys, ...solidWall(wall, sh, SHAFT_WALL, colors, ink)], thin: [n[0] / l, n[1] / l, n[2] / l] });
  }
  if (cap.length > 0) {
    const dark = colors.inside;
    out.push({ id: 'cap', kind: 'cap', polys: [...cap, ...cap.map((p) => ({ ...backOf(p, 0.02, dark), pattern: PATTERN.none }))], thin: [0, 1, 0] });
  }
  return out;
}

/** The inside face and the broken edges that make a stretch of a shaft's outer wall solid. */
export function solidWall(wall: readonly Poly[], sh: { cx: number; cz: number }, t: number, colors: { broken: readonly number[]; inside: readonly number[] }, ink: number, keepOpen: (a: Vert, b: Vert) => boolean = () => false): Poly[] {
  const out: Poly[] = [];
  // In toward the middle by the wall's thickness, square to its face, so the inside of a ring closes on itself.
  const inner = (v: ArrayLike<number>, n: readonly number[]): [number, number, number] => {
    const d = Math.max(0.05, (v[0]! - sh.cx) * n[0]! + (v[2]! - sh.cz) * n[2]!);
    const f = Math.max(0.1, 1 - t / d);
    return [sh.cx + (v[0]! - sh.cx) * f, v[1]!, sh.cz + (v[2]! - sh.cz) * f];
  };
  const flat = (p: Poly): [number, number, number] | null => {
    const [nx, , nz] = faceNormal(p);
    const l = Math.hypot(nx, nz);
    return l < 1e-6 ? null : [nx / l, 0, nz / l]; // (null: cut to nothing)
  };
  for (const p of wall) {
    const n = flat(p);
    if (!n) continue;
    out.push({ v: p.v.slice().reverse().map((v) => vert(inner(v, n), [-n[0], 0, -n[2]], colors.inside)), pattern: PATTERN.none, ink });
  }
  for (const { a, b, poly } of openEdges(wall)) {
    if (keepOpen(a, b)) continue;
    const n = flat(poly);
    if (!n) continue;
    const ring = [[b[0]!, b[1]!, b[2]!], [a[0]!, a[1]!, a[2]!], inner(a, n), inner(b, n)];
    const m = cross(sub(ring[1]!, ring[0]!), sub(ring[2]!, ring[1]!));
    const l = Math.hypot(...m);
    if (l < 1e-7) continue;
    out.push({ v: ring.map((v) => vert(v, [m[0] / l, m[1] / l, m[2] / l], colors.broken)), pattern: PATTERN.none, ink });
  }
  return out;
}

const sub = (a: readonly number[], b: readonly number[]): [number, number, number] => [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
const cross = (a: readonly number[], b: readonly number[]): [number, number, number] => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];

/** A polygon's face normal by its corners (a curved wall's drawn normals turn from corner to corner). */
export function faceNormal(p: Poly): [number, number, number] {
  let x = 0, y = 0, z = 0;
  const o = p.v[0]!;
  for (let i = 1; i + 1 < p.v.length; i++) {
    const c = cross(sub(p.v[i]! as unknown as number[], o as unknown as number[]), sub(p.v[i + 1]! as unknown as number[], o as unknown as number[]));
    x += c[0];
    y += c[1];
    z += c[2];
  }
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
}

/**
 * The edges of a patch of polygons that no other polygon of it meets, wound as their polygon is. Edges are paired
 * along the lines they lie on, not corner to corner, so a long edge against two short ones is still a closed joint.
 */
export function openEdges(polys: readonly Poly[]): { a: Vert; b: Vert; poly: Poly }[] {
  interface E { t0: number; t1: number; sign: 1 | -1; a: Vert; b: Vert; poly: Poly }
  const lines = new Map<number, E[]>();
  for (const poly of polys) {
    const n = poly.v.length;
    for (let i = 0; i < n; i++) {
      const a = poly.v[i]!, b = poly.v[(i + 1) % n]!;
      let dx = b[0]! - a[0]!, dy = b[1]! - a[1]!, dz = b[2]! - a[2]!;
      const len = Math.hypot(dx, dy, dz);
      if (len < 1e-5) continue;
      dx /= len; dy /= len; dz /= len;
      const main = Math.abs(dy) > 0.5 ? dy : Math.abs(dx) > Math.abs(dz) - 1e-3 ? dx : dz;
      const sign = main < 0 ? -1 : 1;
      dx *= sign; dy *= sign; dz *= sign;
      const ta = a[0]! * dx + a[1]! * dy + a[2]! * dz;
      const tb = b[0]! * dx + b[1]! * dy + b[2]! * dz;
      const key = hashCombine(0x5e, Math.round(dx * 25), Math.round(dy * 25), Math.round(dz * 25), Math.round((a[0]! - dx * ta) * 150), Math.round((a[1]! - dy * ta) * 150), Math.round((a[2]! - dz * ta) * 150));
      const e: E = { t0: Math.min(ta, tb), t1: Math.max(ta, tb), sign, a, b, poly };
      const l = lines.get(key);
      if (l) l.push(e);
      else lines.set(key, [e]);
    }
  }
  const out: { a: Vert; b: Vert; poly: Poly }[] = [];
  const at = (e: E, t: number): Vert => {
    // From the edge's start (a) to its end (b), in its own direction.
    const k = (e.sign > 0 ? t - e.t0 : e.t1 - t) / (e.t1 - e.t0);
    const v = new Float64Array(e.a);
    for (let i = 0; i < 9; i++) v[i] = e.a[i]! + (e.b[i]! - e.a[i]!) * k;
    return v;
  };
  for (const l of lines.values()) {
    if (l.length === 1) {
      out.push({ a: l[0]!.a, b: l[0]!.b, poly: l[0]!.poly });
      continue;
    }
    const ts = [...new Set(l.flatMap((e) => [e.t0, e.t1]))].sort((x, y) => x - y);
    for (let i = 0; i + 1 < ts.length; i++) {
      const t0 = ts[i]!, t1 = ts[i + 1]!;
      if (t1 - t0 < 2e-3) continue;
      const mid = (t0 + t1) / 2;
      let cover = 0;
      let e: E | null = null;
      for (const c of l) if (c.t0 < mid && c.t1 > mid) cover += c.sign;
      if (cover === 0) continue;
      for (const c of l) if (c.t0 < mid && c.t1 > mid && c.sign === Math.sign(cover)) e = c;
      if (e) out.push(e.sign > 0 ? { a: at(e, t0), b: at(e, t1), poly: e.poly } : { a: at(e, t1), b: at(e, t0), poly: e.poly });
    }
  }
  return out;
}

/** A rough stone: a small box, its corners knocked about. */
export function crumb(seed: number, at: readonly [number, number, number], size: number, color: readonly number[], ink: number): Poly[] {
  const c: number[][] = [];
  for (let i = 0; i < 8; i++) {
    const s = [i & 1 ? 1 : -1, i & 2 ? 0.8 : -0.8, i & 4 ? 0.9 : -0.9];
    c.push(s.map((v, k) => at[k]! + v * size * 0.5 * (0.72 + 0.5 * rand(seed, 'corner', i, k))));
  }
  // Each face as two triangles: a knocked corner leaves none of them flat.
  const faces = [[0, 4, 6, 2], [1, 3, 7, 5], [0, 1, 5, 4], [2, 6, 7, 3], [0, 2, 3, 1], [4, 5, 7, 6]];
  return faces.flatMap((f) => [[f[0]!, f[1]!, f[2]!], [f[0]!, f[2]!, f[3]!]].map((t) => {
    const p = t.map((i) => c[i]!);
    const n = cross(sub(p[1]!, p[0]!), sub(p[2]!, p[0]!));
    const l = Math.hypot(...n) || 1;
    return { v: p.map((v) => vert(v, [n[0] / l, n[1] / l, n[2] / l], color)), pattern: PATTERN.none, ink };
  }));
}

/** A shaft or stone: broken in level steps along its courses, never on a slant. */
export const stepped = (prof: Profile): boolean => STONE_KINDS.has(prof.s.kind) || SHAFT_KINDS.has(prof.s.kind);
