// What the ruins' drawings share (Home 35): walls of revolution whole and broken, framed windows, columns, and what the
// years bring: rubble, ivy, moss, a tree through the floor. Meshes only. Owner: Home.
//
// Frame of a ruin: its middle on the ground at the origin, its door on +Z. An angle `t` goes round from the door (0)
// toward +X. What stands is drawn in the Free game's hand: big plain forms, pale stone, one strong colour, soft ink.

import { compose, rotationX, rotationY, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { PATTERN, type MeshBuilder, type ColorInput, type PatternId } from '@/gen/mesh';
import { mound, tube, tuft } from '@/parts/ground/kit';
import { ball, ring, TAU } from '@/parts/monuments/kit';
import { PALETTE } from '@/style/palette';
import { FINDS_LOOK } from '../finds';

/** The colours of what has been mended and of what the years have done to it (read when a mesh is first built). */
export const RUIN_LOOK = {
  stone: '#f6efe2',
  trim: '#fffaf0',
  shade: '#ddd0bb',
  gold: '#f2c23a',
  brass: '#dca63c',
  brassDark: '#a9762a',
  pane: '#7b96cf',
  dark: '#3d3a44',
  /** The same, weathered. */
  old: '#d6d0bf',
  oldShade: '#bdb7a4',
  oldDark: '#8f8a7c',
  hollow: '#4a4640',
  iron: '#6d5a4e',
  rust: '#9a6448',
} as const;
const R = RUIN_LOOK;

/** A steady chance, 0 to 1, for the i-th of a thing's k-th trait. */
export const chance = (i: number, k: number): number => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
/** A point at angle `t` from the door, `r` out, `y` up. */
export const on = (t: number, r: number, y: number): Vec3 => [r * Math.sin(t), y, r * Math.cos(t)];
/** Draws in the frame of the wall at angle `t`, `r` out and `y` up: +Z out of the wall, +X to the right. */
export const facing = (b: MeshBuilder, t: number, r: number, y: number, draw: () => void): void => void b.at(compose(rotationY(t), translation(0, y, r)), draw);
export const look = (b: MeshBuilder, color: ColorInput, pattern: PatternId, ink: string, draw: () => void): void => void b.with({ color, pattern, ink }, draw);

/** A surface of revolution from angle t0 to t1: `profile` as MeshBuilder.lathe's, [radius, y] from the bottom up. `inside`: seen from the axis. */
export function sweep(b: MeshBuilder, profile: readonly (readonly [number, number])[], t0: number, t1: number, seg: number, inside = false): void {
  for (let i = 0; i + 1 < profile.length; i++) {
    const [r0, y0] = profile[i]!, [r1, y1] = profile[i + 1]!;
    const len = Math.hypot(r1 - r0, y1 - y0) || 1, k = inside ? -1 : 1;
    const nr = (k * (y1 - y0)) / len, ny = (-k * (r1 - r0)) / len;
    for (let j = 0; j < seg; j++) {
      const a = t0 + ((t1 - t0) * j) / seg, c = t0 + ((t1 - t0) * (j + 1)) / seg;
      const na = on(a, nr, ny), nc = on(c, nr, ny);
      if (inside) b.quad(on(c, r0, y0), on(a, r0, y0), on(a, r1, y1), on(c, r1, y1), { normals: [nc, na, na, nc] });
      else b.quad(on(a, r0, y0), on(c, r0, y0), on(c, r1, y1), on(a, r1, y1), { normals: [na, nc, nc, na] });
    }
  }
}

/**
 * A round wall broken off: its height at each of `n` stretches is `top(i)`, cut to whole courses, so it ends in steps of
 * stone; its thickness, its hollow side and its broken ends drawn.
 */
export function brokenWall(b: MeshBuilder, r: number, thick: number, y0: number, n: number, top: (i: number) => number, ink: string, course = 0.2): void {
  const h = Array.from({ length: n }, (_, i) => Math.max(y0, y0 + Math.round((top(i) - y0) / course) * course));
  const q = r - thick;
  for (let i = 0; i < n; i++) {
    const y = h[i]!;
    if (y <= y0) continue;
    const a = (i / n) * TAU, c = ((i + 1) / n) * TAU;
    look(b, R.old, PATTERN.stone, ink, () => sweep(b, [[r, y0], [r, y]], a, c, 1));
    look(b, R.oldDark, PATTERN.stone, `${ink}-in`, () => sweep(b, [[q, y0], [q, y]], a, c, 1, true));
    look(b, '#e6e1d2', PATTERN.none, `${ink}-top`, () => b.quad(on(a, r, y), on(c, r, y), on(c, q, y), on(a, q, y)));
    for (const [j, t, s] of [[(i + 1) % n, c, 1], [(i + n - 1) % n, a, -1]] as const) {
      const lo = Math.max(y0, h[j]!);
      if (lo >= y) continue;
      look(b, R.oldShade, PATTERN.none, `${ink}-end`, () => {
        if (s > 0) b.quad(on(t, r, lo), on(t, q, lo), on(t, q, y), on(t, r, y));
        else b.quad(on(t, q, lo), on(t, r, lo), on(t, r, y), on(t, q, y));
      });
    }
  }
}

/** A round-headed outline, its sill at y 0. */
export function headed(w: number, h: number, z: number, n = 8): Vec3[] {
  const r = w / 2, pts: Vec3[] = [[-r, 0, z], [r, 0, z]];
  for (let i = 0; i <= n; i++) pts.push([r * Math.cos((i / n) * Math.PI), h - r + r * Math.sin((i / n) * Math.PI), z]);
  return pts;
}

/** A tall round-headed window on a wall facing +Z, its sill at y 0: a pale frame, blue panes that light up at dusk, its bars. */
export function window(b: MeshBuilder, id: string, w: number, h: number, frame: ColorInput = R.trim): void {
  look(b, frame, PATTERN.none, id, () => {
    b.polygon(headed(w + 0.12, h + 0.07, 0.03));
    b.box([-w / 2 - 0.1, -0.08, -0.02], [w / 2 + 0.1, 0, 0.1]);
  });
  look(b, R.pane, PATTERN.glass, id, () => b.polygon(headed(w, h, 0.036)));
  look(b, frame, PATTERN.none, id, () => {
    b.box([-0.014, 0, 0.03], [0.014, h, 0.046], { skip: ['bottom', 'top', 'n'] });
    for (const u of [0.36, 0.7]) b.box([-w / 2, h * u - 0.012, 0.03], [w / 2, h * u + 0.012, 0.045], { skip: ['n', 'e', 'w'] });
  });
}

/** A round column on a square foot, `h` tall in all, its cap `cap` wide. */
export function column(b: MeshBuilder, h: number, r: number, colour: ColorInput = R.trim, shade: ColorInput = R.shade, ink = 'column'): void {
  look(b, shade, PATTERN.none, `${ink}-foot`, () => b.boxAt([0, 0, 0], [r * 3, 0.1, r * 3], { skip: ['bottom'] }));
  look(b, colour, PATTERN.none, ink, () => b.lathe([[r * 1.25, 0.1], [r, 0.17], [r * 0.86, h - 0.16], [r * 1.3, h - 0.09]], { segments: 12 }));
  look(b, shade, PATTERN.none, `${ink}-cap`, () => b.boxAt([0, h - 0.09, 0], [r * 3, 0.09, r * 3]));
}

/** A cut stone lying where it fell. */
export function block(b: MeshBuilder, x: number, y: number, z: number, s: number, i: number, colour: ColorInput = R.old): void {
  b.at(compose(translation(x, y, z), rotationY(chance(i, 1) * TAU), rotationX((chance(i, 2) - 0.5) * 0.7), rotationZ((chance(i, 3) - 0.5) * 0.6)), () =>
    look(b, colour, PATTERN.none, `fallen${i % 3}`, () => b.boxAt([0, -0.05, 0], [s * (1 + 0.5 * chance(i, 4)), s * 0.72, s * (0.8 + 0.3 * chance(i, 5))])),
  );
}

/** Ivy climbing a wall: along a path of points on it (`at(u)`: the place, and the way out of the wall), thick at the foot. */
export function ivy(b: MeshBuilder, n: number, size: number, at: (u: number, i: number) => { p: Vec3; t: number }, seed = 0): void {
  for (let i = 0; i < n; i++) {
    const u = i / n, { p, t } = at(u, i), k = size * (1.1 - 0.55 * u) * (0.75 + 0.5 * chance(i, seed + 5)), dark = i % 3 === 0;
    look(b, dark ? FINDS_LOOK.ivyDark : FINDS_LOOK.ivy, PATTERN.leaves, dark ? 'ivy-dark' : 'ivy', () => b.at(compose(translation(...p), rotationY(t)), () => ball(b, 0, 0, 0, k, k * 0.82, 6)));
  }
}

/** Moss lying on a ledge. */
export function moss(b: MeshBuilder, x: number, y: number, z: number, r: number, i = 0): void {
  look(b, i % 2 ? FINDS_LOOK.moss : '#94b56c', PATTERN.grass, 'moss', () => mound(b, x, y - 0.01, z, r, r * 0.32, r * (0.7 + 0.3 * chance(i, 2)), { seg: 8, rings: 2, twist: i }));
}

/** Grass come up between the stones. */
export function weeds(b: MeshBuilder, x: number, y: number, z: number, h: number, i: number): void {
  look(b, i % 2 ? PALETTE.bush : PALETTE.leafDark, PATTERN.none, 'weeds', () => b.with({ sway: (_x, yy) => Math.max(0, yy - y) * 0.7 }, () => tuft(b, x, y, z, h, (...k) => chance(i, k.length + Number(k[k.length - 1] ?? 0) || 1), 4)));
}

/** A young tree that has come up where a floor was. */
export function sapling(b: MeshBuilder, x: number, y: number, z: number, h: number): void {
  look(b, PALETTE.trunk, PATTERN.bark, 'sapling', () => {
    tube(b, [[x, y, z], [x + 0.06, y + h * 0.35, z + 0.03], [x - 0.02, y + h * 0.7, z]], [0.07, 0.055, 0.035], { seg: 7 });
    tube(b, [[x + 0.04, y + h * 0.4, z], [x + 0.24, y + h * 0.62, z + 0.1]], [0.035, 0.02], { seg: 5 });
  });
  const crown: readonly (readonly [number, number, number, number])[] = [[0, 0.86, 0, 0.3], [0.24, 0.7, 0.1, 0.22], [-0.2, 0.7, -0.06, 0.23], [0.03, 0.66, 0.2, 0.2], [0.02, 1.02, -0.02, 0.2]];
  crown.forEach(([dx, u, dz, r], i) => look(b, i % 2 ? PALETTE.leaf : PALETTE.bush, PATTERN.leaves, 'crown', () => b.with({ sway: 0.12 }, () => ball(b, x + dx * h * 0.8, y + h * u, z + dz * h * 0.8, r * h * 0.85, r * h * 0.72, 10))));
}

/** Small wild flowers, white and yellow, in twos and threes. */
export function flowers(b: MeshBuilder, at: readonly (readonly [number, number, number])[]): void {
  at.forEach(([x, y, z], i) => {
    for (let k = 0; k < 3; k++) {
      const fx = x + (chance(i, k + 3) - 0.5) * 0.3, fz = z + (chance(i, k + 7) - 0.5) * 0.3, h = 0.1 + 0.1 * chance(i, k + 11);
      look(b, PALETTE.leafDark, PATTERN.none, 'stem', () => b.boxAt([fx, y, fz], [0.02, h, 0.02], { skip: ['bottom', 'top'] }));
      look(b, (i + k) % 3 ? PALETTE.white : PALETTE.yellow, PATTERN.none, 'flower', () => ball(b, fx, y + h, fz, 0.048, 0.03, 6));
    }
  });
}

/**
 * A straight wall broken off, from `from` to `to` along the ground: its height at each of `n` stretches is `h(u)`, cut to
 * whole courses; a stretch inside a `gap` is left out.
 */
export function brokenRun(b: MeshBuilder, from: Vec3, to: Vec3, n: number, h: (u: number) => number, gaps: readonly (readonly [number, number])[] = [], colour: ColorInput = R.old, thick = 0.22): void {
  const len = Math.hypot(to[0] - from[0], to[2] - from[2]), yaw = Math.atan2(to[0] - from[0], to[2] - from[2]) - Math.PI / 2, w = thick / 2;
  b.at(compose(translation(...from), rotationY(yaw)), () => {
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, y = Math.round(h(u) / 0.2) * 0.2;
      if (y <= 0 || gaps.some((g) => u > g[0] && u < g[1])) continue;
      look(b, colour, PATTERN.stone, 'wall', () => b.box([(i / n) * len, 0, -w], [((i + 1) / n) * len, y, w], { skip: ['bottom', 'top'] }));
      look(b, '#e6e1d2', PATTERN.none, 'wall-top', () => b.box([(i / n) * len, y - 0.02, -w - 0.002], [((i + 1) / n) * len, y, w + 0.002], { skip: ['bottom'] }));
    }
  });
}

/** A bell hanging from y 0, its mouth `r` wide and open below. */
export function bell(b: MeshBuilder, r: number, colour: ColorInput = R.gold, dark: ColorInput = R.brassDark): void {
  look(b, colour, PATTERN.none, 'bell', () => b.lathe([[r, -r * 1.75], [r * 0.86, -r * 1.6], [r * 0.68, -r * 1.1], [r * 0.6, -r * 0.55], [r * 0.42, -r * 0.22], [0, -r * 0.12]], { segments: 14 }));
  look(b, dark, PATTERN.none, 'bell-in', () => {
    ring(b, r * 0.8, -r * 1.42, r * 0.12, r * 0.1, 14);
    b.lathe([[0, -r * 1.7], [r * 0.99, -r * 1.7]], { segments: 14 });
    b.boxAt([0, -r * 0.16, 0], [r * 0.3, r * 0.2, r * 0.16]);
    ball(b, 0, -r * 1.82, 0, r * 0.2, r * 0.2, 6);
  });
}

/** A round-headed opening in shadow on a wall facing +Z, its frame of stone round it; `lit`: lamplight in it at dusk. */
export function opening(b: MeshBuilder, w: number, h: number, frame: ColorInput = R.trim, inside: ColorInput = R.hollow, ink = 'opening', lit = false): void {
  look(b, frame, PATTERN.none, `${ink}-frame`, () => b.polygon(headed(w + 0.14, h + 0.08, 0.012)));
  look(b, inside, lit ? PATTERN.glass : PATTERN.none, ink, () => b.polygon(headed(w, h, 0.02)));
}

/** Two sloped faces and a gable's thickness: a roof over x0..x1, its ridge along Z, eaves at y `eave`. */
export function saddle(b: MeshBuilder, x0: number, x1: number, z0: number, z1: number, eave: number, ridge: number, thick = 0.1): void {
  const m = (x0 + x1) / 2, dn = (p: Vec3): Vec3 => [p[0], p[1] - thick, p[2]];
  for (const s of [-1, 1]) {
    const e = s > 0 ? x1 : x0, A: Vec3 = [e, eave, z1], B: Vec3 = [e, eave, z0], C: Vec3 = [m, ridge, z0], D: Vec3 = [m, ridge, z1];
    const side = (p: Vec3, q: Vec3): void => void (s > 0 ? b.polygon([dn(p), dn(q), q, p]) : b.polygon([dn(q), dn(p), p, q]));
    if (s > 0) b.quad(A, B, C, D);
    else b.quad(B, A, D, C);
    side(A, B);
    side(D, A);
    side(B, C);
  }
}
