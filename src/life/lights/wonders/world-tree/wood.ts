// The World Tree's wood as it is seen (World 20): roots, trunk, boughs. Owner: World. Pure.
//
// All of it is one kind of thing: a limb swept along a line, its bark laid in long plates that run with it, a groove between each
// two that deepens and closes again. Where a groove is deep the pen draws it, so the bark is long inked lines that follow the
// twist of the trunk down into the roots and out along the boughs.

import { CELL_H } from '@/core/grid';
import { rand } from '@/core/rand';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { FINE, type Fine } from './leaves';
import { axis, C, deckOf, LIMBS, rootAt, rootLine, ROOTS, T, trunkR, twist, type Limb, type P3 } from './shape';

type Rgb = readonly [number, number, number];
const BARK = { deep: [112, 80, 62], base: [170, 130, 94], pale: [208, 170, 124], moss: [146, 182, 104] } as const;
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
const ease = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: P3): P3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Smooth chance along a line: 0 to 1, a new value every 1. */
function wave(seed: number, k: number, v: number): number {
  const i = Math.floor(v), f = v - i, s = f * f * (3 - 2 * f);
  return rand(seed, k, i) * (1 - s) + rand(seed, k, i + 1) * s;
}

export interface Line {
  /** Middle points, and a radius at each. */
  pts: P3[];
  r: number[];
}
/** A smooth line through points [x, y, z, r], about `step` apart. */
export function smooth(p: readonly (readonly [number, number, number, number])[], step: number): Line {
  const at = (i: number): readonly [number, number, number, number] => p[clamp(i, 0, p.length - 1)]!, pts: P3[] = [], r: number[] = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) / step));
    for (let j = 0; j < n + (i + 2 === p.length ? 1 : 0); j++) {
      const t = j / n, v = [0, 1, 2, 3].map((k) => 0.5 * (2 * b[k]! + (c[k]! - a[k]!) * t + (2 * a[k]! - 5 * b[k]! + 4 * c[k]! - d[k]!) * t * t + (3 * b[k]! - a[k]! - 3 * c[k]! + d[k]!) * t * t * t));
      pts.push([v[0]!, v[1]!, v[2]!]);
      r.push(Math.max(0.03, v[3]!));
    }
  }
  return { pts, r };
}

interface Sweep {
  seed: number;
  /** Plates of bark round it, and columns to a plate. */
  plates: number;
  across?: number;
  /** How deep its grooves go, as a share of its radius; how far it turns about itself a unit. */
  groove: number;
  turn?: number;
  /** Swells of the whole limb: how much wider at angle a (round it), n of the way along. */
  swell?: (a: number, i: number) => number;
  /** Moss on what looks up, 0 to 1, at a height. */
  moss?: (y: number) => number;
  /** Hidden in another limb: left out. */
  hid?: (p: P3) => boolean;
}

/** A limb drawn along a line. */
export function sweep(b: MeshBuilder, { pts, r }: Line, o: Sweep, fine: Fine = FINE.near): void {
  const s = { ...o, plates: Math.max(4, Math.round(o.plates * fine.plates)) }, n = pts.length, across = fine.hung ? (s.across ?? 3) : 1;
  // Its frame, carried along without turning.
  const T3 = pts.map((_, i) => unit(sub(pts[Math.min(n - 1, i + 1)]!, pts[Math.max(0, i - 1)]!)));
  let u = unit(cross(Math.abs(T3[0]![1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], T3[0]!));
  const U: P3[] = [], V: P3[] = [], along: number[] = [0];
  for (let i = 0; i < n; i++) {
    const t = T3[i]!, d = u[0] * t[0] + u[1] * t[1] + u[2] * t[2];
    u = unit([u[0] - t[0] * d, u[1] - t[1] * d, u[2] - t[2] * d]);
    U.push(u);
    V.push(cross(t, u));
    if (i) along.push(along[i - 1]! + Math.hypot(...sub(pts[i]!, pts[i - 1]!)));
  }
  const step = (Math.PI * 2) / s.plates;
  // Each groove wanders, deepens and closes.
  const edgeA = (k: number, i: number): number => (k + (wave(s.seed, (k % s.plates) + 1, along[i]! * 0.22) - 0.5) * 0.62) * step + (s.turn ?? 0) * along[i]!;
  const deep = (k: number, i: number): number => ease(0.22, 0.6, wave(s.seed, (k % s.plates) + 101, along[i]! * 0.3 / Math.max(0.5, Math.sqrt(r[0]!)))) * s.groove;
  const point = (k: number, c: number, i: number): { p: P3; low: number } => {
    const f = c / across, a0 = edgeA(k, i), a1 = edgeA(k + 1, i), a = a0 + (a1 - a0) * f;
    // A plate is round between its grooves.
    const q0 = Math.max(0, 1 - f * across * 0.9), q1 = Math.max(0, 1 - (1 - f) * across * 0.9), low = deep(k, i) * q0 + deep(k + 1, i) * q1;
    const R = r[i]! * (1 + (s.swell?.(a, i) ?? 0)) * (1 - low), x = Math.cos(a) * R, y = Math.sin(a) * R, o = pts[i]!;
    return { p: [o[0] + U[i]![0] * x + V[i]![0] * y, o[1] + U[i]![1] * x + V[i]![1] * y, o[2] + U[i]![2] * x + V[i]![2] * y], low: low / (s.groove || 1) };
  };
  const nor = (g: P3[][], i: number, c: number): P3 => {
    // (Within its own plate: across a groove the way it looks jumps, and the pen marks it.)
    const a = g[i]![Math.max(0, c - 1)]!, d = g[i]![Math.min(across, c + 1)]!, e = g[Math.max(0, i - 1)]![c]!, f = g[Math.min(n - 1, i + 1)]![c]!;
    return unit(cross(sub(d, a), sub(f, e)));
  };
  for (let k = 0; k < s.plates; k++) {
    const g: P3[][] = [], low: number[][] = [], tone = rand(s.seed, k, 'tone');
    for (let i = 0; i < n; i++) {
      const row = Array.from({ length: across + 1 }, (_, c) => point(k, c, i));
      g.push(row.map((q) => q.p));
      low.push(row.map((q) => q.low));
    }
    const N = g.map((row, i) => row.map((_, c) => nor(g, i, c)));
    const col = g.map((row, i) => row.map((p, c): Rgb => {
      let v = mix(BARK.base, BARK.pale, clamp(tone * 0.55 + 0.45 * wave(s.seed, k + 301, along[i]! * 0.35)));
      v = mix(v, BARK.deep, clamp(low[i]![c]! * 0.95));
      const up = N[i]![c]![1], m = (s.moss?.(p[1]) ?? 0) * ease(0.42, 0.62, up + (wave(s.seed, k + 401, along[i]! * 0.7) - 0.5) * 0.9);
      return mix(v, BARK.moss, m);
    }));
    for (let i = 0; i + 1 < n; i++) for (let c = 0; c < across; c++) {
      const [p, q, v, w] = [g[i]![c]!, g[i]![c + 1]!, g[i + 1]![c + 1]!, g[i + 1]![c]!];
      if (s.hid && s.hid(p) && s.hid(q) && s.hid(v) && s.hid(w)) continue;
      b.quad(p, q, v, w, { normals: [N[i]![c]!, N[i]![c + 1]!, N[i + 1]![c + 1]!, N[i + 1]![c]!], colors: [col[i]![c]!, col[i]![c + 1]!, col[i + 1]![c + 1]!, col[i + 1]![c]!] });
    }
  }
}

export const inTrunk = (deep: number) => (p: P3): boolean => {
  const [ax, az] = axis(p[1]);
  return p[1] > 7 && p[1] < 40 && Math.hypot(p[0] - ax, p[2] - az) < trunkR(p[1]) - deep;
};
const begun = (ink: string): MeshBuilder => {
  const b = new MeshBuilder({ ink: 'world-tree' });
  b.setPattern(airborne(PATTERN.bark)).setInk(ink);
  return b;
};

/** The trunk, from the rock to where it is lost in the crown. */
export function trunkMesh(fine: Fine = FINE.near): MeshData {
  const b = begun('wood'), pts: P3[] = [], r: number[] = [];
  for (let y = 6.5; y <= 45.3; y += 0.75 * fine.long) {
    const [x, z] = axis(y);
    pts.push([x, y, z]);
    r.push(trunkR(y));
  }
  // (Great strands in it, one down to each root.)
  const strands = ROOTS.map(([deg]) => (deg * Math.PI) / 180);
  sweep(b, { pts, r }, {
    seed: 11, plates: 26, groove: 0.13, turn: 0.045,
    swell: (a, i) => {
      const y = pts[i]![1];
      let v = 0;
      // (The frame's angle 0 lies along x, and turns with the trunk: a strand keeps its place in the bark.)
      for (const s of strands) {
        const d = Math.atan2(Math.sin(-a + twist(y) + twist(9.6) - s), Math.cos(-a + twist(y) + twist(9.6) - s));
        v += Math.exp(-(d * d) / 0.035);
      }
      return v * (0.06 + 0.16 * (1 - ease(8, 14, y))) - 0.04;
    },
    moss: (y) => 0.75 * (1 - ease(10, 16, y)),
  }, fine);
  return b.build();
}

/** Its roots: down off the trunk, along the ridges, and into the sea. */
export function rootsMesh(fine: Fine = FINE.near): MeshData {
  const b = begun('wood');
  ROOTS.forEach((root, k) => {
    const p = rootLine(root, k), [, len, h0] = root;
    sweep(b, smooth(p, 1.35 * fine.long), { seed: 31 + k, plates: 7, groove: 0.2, turn: 0.05 * (k % 2 ? 1 : -1), across: 2, moss: () => 0.7, hid: inTrunk(0.4) }, fine);
    // A side root off the greatest.
    if (h0 < 10) return;
    const j = 6, q = p[j]!, w = p[j - 1]!, e = rootAt(root, len * 0.9), side = k % 2 ? 1 : -1, dx = e[0] - q[0], dz = e[2] - q[2], ex = q[0] + dx * 0.8 - dz * 0.5 * side, ez = q[2] + dz * 0.8 + dx * 0.5 * side;
    sweep(b, smooth([[w[0], w[1], w[2], 0.5], [q[0], q[1] - 0.1, q[2], 0.55], [(q[0] + ex) / 2 - dz * 0.1 * side, 1.9, (q[2] + ez) / 2 + dx * 0.1 * side, 0.42], [ex, 0.3, ez, 0.3], [ex + dx * 0.15, -0.6, ez + dz * 0.15, 0.2]], 1.1 * fine.long), { seed: 61 + k, plates: 6, groove: 0.2, across: 2, moss: () => 0.7 }, fine);
  });
  return b.build();
}

/** How thick a bough is where it leaves what it grows from. */
const thick = (l: Limb): number => (l.crown ? 1.15 : l.bud ? [0, 0, 0.6, 0.85, 1.15, 1.45][l.r]! : 0.42);

/** A bough's line: out of the trunk's own bark lower down, along its nodes, its back at the level a home stands on. */
export function boughLine(l: Limb): [number, number, number, number][] {
  const n = l.nodes.length, r0 = thick(l), p: [number, number, number, number][] = [];
  const last = deckOf(l), under = (last[1] + 1) * CELL_H;
  l.nodes.forEach((q, i) => {
    const s = (i + (l.bud ? 1 : 0.6)) / (n + 1), r = r0 * (1 - 0.62 * s), [x, y, z] = T(q[0], q[1] + 1, q[2]);
    p.push([x + (rand(7, q[0], q[2], 'x') - 0.5) * 0.5, y - r - 0.05, z + (rand(7, q[0], q[2], 'z') - 0.5) * 0.5, r]);
  });
  // (Its bones go by squares: its line goes evenly between them.)
  for (let n2 = 0; n2 < 2; n2++) for (let i = 1; i + 1 < p.length; i++) for (const d of [0, 2] as const) p[i]![d] = p[i]![d] * 0.5 + (p[i - 1]![d] + p[i + 1]![d]) * 0.25;
  const [x0, y0, z0] = [p[0]![0], p[0]![1], p[0]![2]];
  if (l.bud) {
    const a = Math.atan2(z0, x0), low = l.crown ? 7 : 4.6, R = trunkR(y0 - low), R1 = trunkR(y0 - 1.6);
    p.unshift([Math.cos(a - 0.3) * R * 0.72, y0 - low, Math.sin(a - 0.3) * R * 0.72, r0 * 0.75], [Math.cos(a - 0.1) * R1 * 0.86, y0 - (l.crown ? 3 : 1.7), Math.sin(a - 0.1) * R1 * 0.86, r0 * 1.12]);
  } else {
    const q = LIMBS[l.of]!.nodes[Math.max(0, l.at - 1)]!, [x, y, z] = T(q[0], q[1] + 1, q[2]);
    p.unshift([x, y - 0.5, z, r0 * 0.9]);
  }
  // Its end goes up into the leaves.
  const e = p[p.length - 1]!, f = p[p.length - 2]!;
  p.push([e[0] + (e[0] - f[0]) * 0.35, under - 0.7, e[2] + (e[2] - f[2]) * 0.35, e[3] * 0.6]);
  return p;
}

/** A bough, and the branches it forks into under its garden. */
export function boughMesh(l: Limb, k: number, fine: Fine = FINE.near): MeshData {
  const b = begun('wood'), p = boughLine(l), big = l.r >= 3 || l.crown;
  sweep(b, smooth(p, fine.long), { seed: 101 + k, plates: big ? 9 : 5, across: 2, groove: 0.2, turn: 0.08 * (k % 2 ? 1 : -1), moss: () => 0.75, hid: l.bud ? inTrunk(0.45) : undefined }, fine);
  const [cx, dy, cz] = deckOf(l), at = p[p.length - (big ? 3 : 2)]!, top = (dy + 1) * CELL_H, forks = l.r <= 2 ? 2 : l.r;
  const back = Math.atan2(at[2] - (cz - C), at[0] - (cx - C));
  for (let i = 0; i < forks; i++) {
    const a = back + Math.PI + ((i + 0.5) / forks - 0.5) * 4.4 + (rand(k, i, 'fork') - 0.5) * 0.4, far = l.r * (0.72 + 0.2 * rand(k, i, 'far'));
    const ex = cx - C + Math.cos(a) * far, ez = cz - C + Math.sin(a) * far, r = at[3] * 0.62;
    sweep(b, smooth([[at[0], at[1], at[2], r], [at[0] + (ex - at[0]) * 0.45, at[1] + (top - at[1]) * 0.28, at[2] + (ez - at[2]) * 0.45, r * 0.75], [ex, top - 0.75, ez, r * 0.38]], 1.2 * fine.long), { seed: 401 + k * 9 + i, plates: 6, across: 1, groove: 0.1, moss: () => 0.6 }, fine);
  }
  return b.build();
}
