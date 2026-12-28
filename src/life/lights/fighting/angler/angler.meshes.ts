// (Fighting 50) The Angler, meshes only: ./angler.body.ts puts them together and moves them.
//
// Great, old and barnacled, comic and dreadful: a head that is mostly mouth, an underbite, teeth like broken masts (some are),
// two small mismatched eyes that cannot help looking at its own lamp, and behind it a sagging body, ragged fins, a wreck it
// has forgotten on its back.
//
// Frame, in world units: the head's middle (its jaw's hinge) at the origin, its face toward +Z, up +Y. The head is a ball
// drawn wide, turned round the hinge's axis (X), so that the jaw, a slice of the same ball a little larger, slides shut and
// open round it with never a gap. The body is the ball's back half drawn out long.

import type { Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { airborne, MIST } from '@/gen/airborne';
import { lump, mixColor, tube, type Rgb } from '@/parts/ground/kit';
import { cached, lyingSoft } from '@/parts/lights/art';
import { PALETTE } from '@/style/palette';

/** The head: half its width, its radius round the hinge; the body's length behind the hinge; where the lips meet, shut (degrees over the level). */
export const HEAD = { wide: 11, r: 9.4, back: 23, lip: 6 } as const;
/** Its eyes: where on the head (degrees up from the face, degrees to the side), how big. The left (+X) is the greater. */
export const EYES = [
  { up: 47, side: 34, r: 1.9 },
  { up: 50, side: -36, r: 1.45 },
] as const;
/** Where the stalk of its lure is rooted, and its two side fins and tail. */
export const ROOT: Vec3 = [0, 9.2, 3.2];
export const FIN: Vec3 = [10.3, -1.6, -5.5];
export const TAIL: Vec3 = [0, 1.2, -19.5];

export const HUE = {
  deep: '#3f4a4b',
  back: '#57634c',
  skin: '#7a7d5e',
  flank: '#9f966e',
  belly: '#d6c596',
  spot: '#b7a65f',
  lip: '#a3654f',
  gum: '#c8615a',
  maw: '#7a2436',
  throat: '#2c0f1c',
  tooth: '#f3e6c2',
  root: '#b9a06a',
  wood: '#8a6144',
  iron: '#4a4a50',
  shell: '#e4d9c0',
  weed: '#5d7a45',
  weedDark: '#41603f',
  lamp: '#ffd36b',
  rag: '#e9ddc4',
  hot: '#c4152c',
} as const;
const NONE = airborne(PATTERN.none), GLOW = airborne(PATTERN.glow);
const RAD = Math.PI / 180, TAU = Math.PI * 2;

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const hash = (a: number, b: number, c = 0): number => {
  const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return x - Math.floor(x);
};
/** Soft noise, −1 to 1, about `s` world units a wave. */
const wave = (p: Vec3, s: number, k: number): number => (Math.sin(p[0] / s + k + 1.7 * Math.sin(p[1] / s / 1.4 + k)) + Math.sin(p[1] / s * 1.2 - k * 2 + Math.sin(p[2] / s)) + Math.sin(p[2] / s * 0.9 + k * 3 + Math.sin(p[0] / s))) / 3;
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const unit = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

type Shape = (u: number, v: number) => Vec3;
/** A smooth surface over (u, v), each 0 to 1, seen from the side `away` from the origin (−1: from within). */
function skin(b: MeshBuilder, f: Shape, nu: number, nv: number, away: 1 | -1, colour: (p: Vec3, u: number, v: number) => Rgb | string): void {
  const e = 1e-3, pts: Vec3[][] = [], nor: Vec3[][] = [], col: (Rgb | string)[][] = [];
  const mid = f(0.5, 0.5), n0 = cross(sub(f(0.5 + e, 0.5), f(0.5 - e, 0.5)), sub(f(0.5, 0.5 + e), f(0.5, 0.5 - e)));
  const turn = Math.sign(n0[0] * mid[0] + n0[1] * mid[1] + n0[2] * mid[2]) * away || 1;
  for (let i = 0; i <= nu; i++) {
    pts.push([]);
    nor.push([]);
    col.push([]);
    for (let j = 0; j <= nv; j++) {
      // (At a pole the normal is taken a little way in.)
      const u = i / nu, v = j / nv, uu = Math.max(0.02, Math.min(0.98, u)), vv = Math.max(0.02, Math.min(0.98, v)), p = f(u, v);
      const n = unit(cross(sub(f(uu + e, vv), f(uu - e, vv)), sub(f(uu, vv + e), f(uu, vv - e))));
      pts[i]!.push(p);
      nor[i]!.push([n[0] * turn, n[1] * turn, n[2] * turn]);
      col[i]!.push(colour(p, u, v));
    }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as [number, number][];
    if (turn < 0) q.reverse();
    const keep = q.filter(([a, c], k) => {
      const p = pts[a]![c]!, r = q[(k + 1) % 4]!, w = pts[r[0]]![r[1]]!;
      return Math.hypot(p[0] - w[0], p[1] - w[1], p[2] - w[2]) > 1e-4;
    });
    const at = keep.map(([a, c]) => pts[a]![c]!), n = keep.map(([a, c]) => nor[a]![c]!), c = keep.map(([a, k]) => col[a]![k]!);
    if (keep.length === 4) b.quad(at[0]!, at[1]!, at[2]!, at[3]!, { normals: n, colors: c });
    else if (keep.length === 3) b.tri(at[0]!, at[1]!, at[2]!, { normals: n, colors: c });
  }
}

/** A round, bending length of one smooth piece through `pts`, with a radius and a colour at each. */
function rod(b: MeshBuilder, pts: readonly Vec3[], rad: readonly number[], seg: number, colour: (i: number, a: number) => Rgb | string): void {
  const n = pts.length, rows: { p: Vec3[]; n: Vec3[]; c: (Rgb | string)[] }[] = [];
  let side: Vec3 | null = null;
  for (let i = 0; i < n; i++) {
    const t = unit(sub(pts[Math.min(n - 1, i + 1)]!, pts[Math.max(0, i - 1)]!));
    const ref: Vec3 = side ?? (Math.abs(t[1]) > 0.85 ? [1, 0, 0] : [0, 1, 0]), d = ref[0] * t[0] + ref[1] * t[1] + ref[2] * t[2];
    side = unit([ref[0] - t[0] * d, ref[1] - t[1] * d, ref[2] - t[2] * d]);
    const up = cross(t, side), row = { p: [] as Vec3[], n: [] as Vec3[], c: [] as (Rgb | string)[] };
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * TAU, c = Math.cos(a), h = Math.sin(a), q: Vec3 = [side[0] * c + up[0] * h, side[1] * c + up[1] * h, side[2] * c + up[2] * h];
      row.p.push([pts[i]![0] + q[0] * rad[i]!, pts[i]![1] + q[1] * rad[i]!, pts[i]![2] + q[2] * rad[i]!]);
      row.n.push(q);
      row.c.push(colour(i, a));
    }
    rows.push(row);
  }
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j < seg; j++) {
    const a = rows[i]!, c = rows[i + 1]!;
    b.quad(a.p[j]!, a.p[j + 1]!, c.p[j + 1]!, c.p[j]!, { normals: [a.n[j]!, a.n[j + 1]!, c.n[j + 1]!, c.n[j]!], colors: [a.c[j]!, a.c[j + 1]!, c.c[j + 1]!, c.c[j]!] });
  }
}

/** A point of the head's ball: `up` degrees round the hinge from the face over the top, `side` degrees toward +X, `k` times its size. */
export function onHead(up: number, side: number, k = 1): Vec3 {
  const a = up * RAD, s = side * RAD, r = HEAD.r * k;
  return [HEAD.wide * k * Math.sin(s), r * Math.cos(s) * Math.sin(a), r * Math.cos(s) * Math.cos(a)];
}
/** The lips' line: level in front, drawn down at its corners. */
const lipAt = (side: number): number => HEAD.lip - 15 * Math.sin(side * RAD) ** 2 + 2.4 * Math.sin(side * 0.13) + 1.2 * Math.sin(side * 0.31 + 1);

/** The outside of its head and body at (up, side), `k` times the ball: the brows, the hump, the long back drawn out behind. */
function hide(up: number, side: number, k = 1): Vec3 {
  const p: [number, number, number] = [...onHead(up, side, k)], a = up * RAD;
  // The back drawn out long, and flatter as it goes.
  if (p[2] < 0) {
    const t = -p[2] / (HEAD.r * k);
    p[2] = -HEAD.back * k * (0.28 * t + 0.72 * t * t) ;
    const thin = 1 - 0.34 * smooth(0.2, 1, t);
    p[0] *= thin;
    p[1] *= 1 - 0.1 * t;
  }
  // Brows over its eyes, a hump behind the stalk's root, a snout.
  let out = 0;
  for (const e of EYES) out += 1.35 * (e.r / 1.9) * Math.exp(-(((up - e.up - 3) / 13) ** 2) - (((side - e.side) / 13) ** 2));
  out += 0.9 * Math.exp(-(((up - 78) / 15) ** 2) - ((side / 15) ** 2));
  out += 0.8 * Math.exp(-(((up - 16) / 12) ** 2) - ((side / 30) ** 2));
  out += 0.24 * wave(p, 2.6, 1) * smooth(8, 26, up) * smooth(275, 240, up);
  out += 0.55 * Math.max(0, Math.sin(p[2] * 0.62)) * smooth(-2, -8, p[2]) * Math.max(0, Math.sin(a)) * 0.6;
  const n = unit([p[0] / HEAD.wide ** 2, p[1] / HEAD.r ** 2, p[2] / (p[2] < 0 ? HEAD.back ** 2 : HEAD.r ** 2)]);
  return [p[0] + n[0] * out, p[1] + n[1] * out, p[2] + n[2] * out];
}

/** Its hide's colour at a point: dark over the back, pale under, blotched, worn at the lips. */
function hideColour(p: Vec3, lip: number): Rgb {
  const h = p[1] + 1.2 * wave(p, 3.4, 4);
  let c = mixColor(HUE.belly, HUE.flank, smooth(-7.5, -2.5, h));
  c = mixColor(c, HUE.skin, smooth(-3, 2.5, h));
  c = mixColor(c, HUE.back, smooth(3, 8.5, h));
  const blot = wave(p, 1.5, 9);
  c = mixColor(c, HUE.deep, 0.42 * smooth(0.32, 0.5, blot) * smooth(-5, 2, h));
  c = mixColor(c, HUE.spot, 0.34 * smooth(0.3, 0.6, wave(p, 0.62, 2.5)) * smooth(-6, 0, h));
  return mixColor(c, HUE.lip, 0.8 * (1 - smooth(0, 5, lip)));
}
/** Its mouth's inside, from the gums (0) to the throat (1). */
const mawColour = (d: number): Rgb => (d < 0.25 ? mixColor(HUE.gum, HUE.maw, smooth(0.03, 0.25, d)) : mixColor(HUE.maw, HUE.throat, smooth(0.3, 0.8, d)));

/** A tooth from `at`, its root's radius `r`, along `way`, `long`, bending toward `bend`: an old one of bone, or a ship's mast that broke off in its gum. */
function tooth(b: MeshBuilder, at: Vec3, way: Vec3, bend: Vec3, long: number, r: number, kind: 'bone' | 'split' | 'mast', seed: number): void {
  const w = unit(way), p = (u: number): Vec3 => [at[0] + w[0] * long * u + bend[0] * u * u * long, at[1] + w[1] * long * u + bend[1] * u * u * long, at[2] + w[2] * long * u + bend[2] * u * u * long];
  b.setPattern(NONE);
  if (kind === 'mast') {
    b.setInk(`mast${seed % 5}`).setColor(HUE.wood);
    const top = 0.86;
    tube(b, [p(-0.12), p(0.3), p(0.6), p(top)], [r * 0.62, r * 0.58, r * 0.5, r * 0.42], { seg: 9 });
    // Splintered where it broke.
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + seed, o: Vec3 = [Math.cos(a) * r * 0.26, 0, Math.sin(a) * r * 0.26], q = p(top), e = p(top + 0.1 + 0.16 * hash(i, seed));
      tube(b, [[q[0] + o[0], q[1], q[2] + o[2]], [e[0] + o[0] * 1.2, e[1], e[2] + o[2] * 1.2]], [r * 0.2, 0.01], { seg: 4 });
    }
    b.setInk('hoop').setColor(HUE.iron);
    for (const u of [0.16, 0.44]) tube(b, [p(u - 0.018), p(u + 0.018)], r * 0.68, { seg: 10, capEnd: true, capStart: true });
    // A yard still slung on it, and a rag of its sail.
    const c = p(0.64), y = 1.5 + 0.5 * hash(seed, 3);
    b.setInk('yard').setColor(HUE.wood);
    tube(b, [[c[0] - y, c[1] + 0.35, c[2] + r * 0.45], [c[0] + y * 0.8, c[1] - 0.25, c[2] + r * 0.45]], [0.1, 0.13], { seg: 6, capEnd: true, capStart: true });
    b.setInk('rag').setColor(HUE.rag);
    const s = Math.sign(w[1]) || 1;
    for (const [x0, x1, l] of [[-y * 0.95, -y * 0.2, 1.1], [-y * 0.1, y * 0.6, 0.7]] as const) {
      const yy = (x: number): number => c[1] + 0.35 - ((x + y) / (1.8 * y)) * 0.6, z = c[2] + r * 0.45 + 0.05, n: Vec3 = [0, 0.3, 0.95];
      const a: Vec3 = [c[0] + x0, yy(x0), z], d: Vec3 = [c[0] + x1, yy(x1), z], e: Vec3 = [c[0] + x1 - 0.12, yy(x1) - l * 0.7, z + 0.12], f: Vec3 = [c[0] + (x0 + x1) / 2, yy(x0) - l * 1.15 * (s > 0 ? 1 : 0.8), z + 0.15], g: Vec3 = [c[0] + x0 + 0.1, yy(x0) - l * 0.8, z + 0.1];
      for (const [i, j, k] of [[a, f, d], [a, g, f], [d, f, e]] as const) {
        b.tri(i, j, k, { normals: [n, n, n] });
        b.tri(k, j, i, { normals: [n, n, n] });
      }
    }
    return;
  }
  b.setInk(`tooth${seed % 7}`);
  const rows = 9, split = kind === 'split' ? 0.8 : 1, seg = 10;
  const pts: Vec3[] = [], rad: number[] = [];
  for (let i = 0; i <= rows; i++) {
    const u = -0.12 + (split + 0.12) * (i / rows);
    pts.push(p(u));
    rad.push(kind === 'split' ? r * (1 - 0.72 * Math.max(0, u)) : r * Math.max(0.015, 1 - Math.max(0, u) ** 1.25));
  }
  rod(b, pts, rad, seg, (i) => mixColor(HUE.root, HUE.tooth, smooth(0, 0.42, i / rows)));
  if (kind === 'split') for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + seed, k = rad[rows]! * 0.45, q = pts[rows]!, e = p(split + 0.08 + 0.17 * hash(i, seed, 1));
    b.setColor(HUE.tooth);
    tube(b, [[q[0] + Math.cos(a) * k, q[1], q[2] + Math.sin(a) * k], [e[0] + Math.cos(a) * k, e[1], e[2] + Math.sin(a) * k]], [k * 1.15, 0.015], { seg: 5 });
  }
}

/** A cluster of barnacles on a place of its hide, standing along `n`. */
function barnacles(b: MeshBuilder, at: Vec3, n: Vec3, size: number, many: number, seed: number): void {
  const w = unit(n), s = unit(cross(Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], w)), t = cross(w, s);
  for (let i = 0; i < many; i++) {
    const a = i * 2.4 + seed, d = i === 0 ? 0 : size * (0.75 + 0.55 * Math.sqrt(i / many)), r = size * (0.62 - 0.32 * hash(i, seed)), h = r * (0.85 + 0.5 * hash(i, seed, 2));
    const c: Vec3 = [at[0] + (s[0] * Math.cos(a) + t[0] * Math.sin(a)) * d, at[1] + (s[1] * Math.cos(a) + t[1] * Math.sin(a)) * d, at[2] + (s[2] * Math.cos(a) + t[2] * Math.sin(a)) * d];
    const e = (k: number): Vec3 => [c[0] + w[0] * k, c[1] + w[1] * k, c[2] + w[2] * k];
    b.setPattern(NONE).setInk(`barn${(i + seed) % 4}`).setColor(mixColor(HUE.shell, HUE.root, 0.35 * hash(i, seed, 4)));
    tube(b, [e(-0.25 * r), e(h)], [r, r * 0.56], { seg: 8 });
    b.setInk('hole').setColor(HUE.deep);
    tube(b, [e(h * 0.93), e(h * 0.94)], r * 0.55, { seg: 8, capEnd: true });
  }
}

/** Its head above the mouth and its body, one piece: hide, upper lip and teeth, the roof of its mouth and its throat. */
export function headMesh(): MeshData {
  return cached('angler-head', () => {
    const b = new MeshBuilder({ ink: 'angler' });
    b.setPattern(NONE).setInk('hide');
    // From the upper lip over the top and round behind to under the jaw. (`v`: corner to corner.)
    const end = 262, side = (v: number): number => -90 + 180 * v, upAt = (u: number, v: number): number => lipAt(side(v)) + (end - lipAt(side(v))) * u;
    skin(b, (u, v) => hide(upAt(u, v), side(v)), 84, 60, 1, (p, u, v) => hideColour(p, (upAt(u, v) - lipAt(side(v))) * Math.cos(side(v) * RAD)));
    // Within: the roof of the mouth, back to the throat.
    b.setInk('maw');
    skin(b, (u, v) => onHead(upAt(u, v), side(v), 0.93), 40, 40, -1, (_, u) => mawColour(Math.min(u * 1.75, 1)));
    // Ribs across the roof of it.
    b.setInk('rib').setColor(HUE.gum);
    for (let i = 0; i < 6; i++) {
      const up = 34 + i * 17, reach = 62 - i * 4;
      b.setColor(mixColor(HUE.gum, HUE.maw, 0.25 + i * 0.13));
      tube(b, Array.from({ length: 15 }, (_, j) => onHead(up + 5 * Math.cos(((j - 7) / 7) * 1.5), ((j - 7) / 7) * reach, 0.925)), Array.from({ length: 15 }, (_, j) => 0.34 * Math.sqrt(Math.max(0.02, 1 - ((j - 7) / 7) ** 2))), { seg: 7 });
    }
    // Its throat: a dark way down, ringed.
    b.setInk('throat').setColor('#14060d');
    lump(b, 0, -1.2, -6.9, 3.6, 3.1, 1.2, { seg: 24, rings: 8 });
    // (A sullen glow far down it.)
    b.setPattern(GLOW).setInk('ember').setColor('#a5342c');
    lump(b, 0, -1.5, -6.5, 2.1, 1.6, 0.95, { seg: 20, rings: 8 });
    b.setColor('#e0703a');
    lump(b, 0, -1.7, -6.1, 1.05, 0.75, 0.7, { seg: 16, rings: 7 });
    b.setPattern(NONE);
    b.setInk('throat-ring').setColor(HUE.maw);
    tube(b, Array.from({ length: 27 }, (_, j) => [Math.cos((j / 26) * TAU) * 3.9, -1.2 + Math.sin((j / 26) * TAU) * 3.35, -6.2] as Vec3), 0.45, { seg: 7 });
    lipRound(b, 1, 0.985);
    // The upper teeth, down over the lower lip's inside.
    const n = 13;
    for (let i = 0; i < n; i++) {
      const s = -72 + (144 * i) / (n - 1) + 5 * (hash(i, 1) - 0.5), at = onHead(lipAt(s) + 1.5, s, 0.955), long = (2.2 + 2.5 * hash(i, 7)) * (0.55 + 0.45 * Math.cos(s * RAD)) * (i % 2 ? 1 : 0.8);
      tooth(b, at, [at[0] * 0.012, -1, 0.1 * Math.cos(s * RAD)], [-at[0] * 0.012, 0, -0.12], long, 0.44 + 0.13 * long * 0.5, i === 3 || i === 10 ? 'split' : 'bone', i);
    }
    // Its nose: two small breathing holes.
    b.setPattern(NONE);
    for (const s of [-1, 1]) {
      const p = hide(27, s * 8);
      b.setInk(`nose${s}`).setColor(HUE.deep);
      lump(b, p[0], p[1], p[2] + 0.05, 0.42, 0.3, 0.22, { seg: 12, rings: 6 });
    }
    // Creases: bags under its eyes, folds at the corners of its mouth, wrinkles over its snout, gills.
    const fold = (ink: string, line: readonly (readonly [number, number])[], r: number, dark = 0.3): void => {
      const pts = line.map(([u, v]) => hide(u, v, 0.998));
      b.setInk(ink);
      rod(b, pts, pts.map((_, i) => r * Math.sqrt(Math.max(0.001, 1 - ((2 * i) / (pts.length - 1) - 1) ** 2)) + 0.01), 8, (i) => mixColor(hideColour(pts[i]!, 9), HUE.deep, dark));
    };
    const arc = (n: number, f: (t: number) => readonly [number, number]): (readonly [number, number])[] => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
    for (const [k, e] of EYES.entries()) for (let i = 0; i < 3; i++) fold(`bag${k}${i}`, arc(14, (t) => [e.up - (13 + 4.4 * i) * (e.r / 1.7) * Math.sin(Math.PI * (0.12 + 0.76 * t)), e.side + (t - 0.5) * (27 - 3 * i)]), 0.3 - 0.05 * i, 0.12);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) fold(`fold${s}${i}`, arc(12, (t) => [lipAt(s * (62 - i * 4)) + 7 + i * 5 + 15 * t, s * (66 - i * 3 + 9 * Math.sin(t * 2.4))]), 0.26, 0.2);
      for (let i = 0; i < 4; i++) fold(`gill${s}${i}`, arc(14, (t) => [138 + i * 5 + 50 * t, s * (52 + 8 * Math.sin(t * Math.PI) + i)]), 0.34, 0.45);
    }
    for (let i = 0; i < 4; i++) fold(`snout${i}`, arc(14, (t) => [33 + i * 4.2 + 2.6 * Math.sin(t * Math.PI), (t - 0.5) * (34 - i * 5)]), 0.2, 0.18);
    // Warts.
    for (let i = 0; i < 34; i++) {
      const up = 22 + 130 * hash(i, 11), s = -78 + 156 * hash(i, 12);
      if (EYES.some((e) => Math.hypot(up - e.up, s - e.side) < 17) || (up > 60 && up < 88 && Math.abs(s) < 12)) continue;
      const p = hide(up, s), r = 0.24 + 0.42 * hash(i, 13) ** 2;
      b.setInk(`wart${i % 6}`).setColor(mixColor(hideColour(p, 9), i % 3 ? HUE.spot : HUE.lip, 0.5));
      lump(b, p[0] * 0.99, p[1] * 0.99, p[2] * 0.99, r, r, r, { seg: 10, rings: 6 });
    }
    // Barnacles, in clumps, thickest on its brow and shoulders.
    for (const [up, s, size, many] of [[64, 17, 0.62, 7], [72, -24, 0.5, 6], [36, 58, 0.55, 7], [31, -62, 0.6, 8], [108, 40, 0.75, 9], [118, -34, 0.8, 9], [140, 8, 0.7, 7], [22, -26, 0.36, 5], [150, 52, 0.7, 7], [92, -58, 0.6, 7], [60, 62, 0.45, 5]] as const) {
      const p = hide(up, s), q = hide(up + 1, s), r = hide(up, s + 1), n1 = cross(sub(r, p), sub(q, p)), d = n1[0] * p[0] + n1[1] * p[1] + n1[2] * p[2];
      barnacles(b, p, d < 0 ? [-n1[0], -n1[1], -n1[2]] : n1, size, many, Math.round(up));
    }
    // A row of little lamps down each flank.
    b.setPattern(GLOW).setInk('lamps').setColor(HUE.lamp);
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
      const p = hide(158 - i * 1.5 - 118 * smooth(0, 9, 9 - i) * 0.06, s * (80 - i * 6.5)), r = 0.3 - 0.018 * i;
      lump(b, p[0], p[1], p[2], r, r, r, { seg: 9, rings: 6 });
    }
    // The back fin: old spines and torn web.
    fan(b, 'back', [0, 0, 0], Array.from({ length: 7 }, (_, i) => {
      const p = hide(100 + i * 9.5, 0, 0.98), h = [4.2, 5.4, 5.6, 4.9, 4, 3, 2][i]!;
      return [p, [p[0], p[1] + h, p[2] - h * 0.62] as Vec3] as const;
    }), [1, 0, 0]);
    wreck(b);
    return b.build();
  });
}

/** Its lip: a thick wet roll along the mouth's edge. `k`: whose, the upper's or the jaw's, by how large its ball is. */
function lipRound(b: MeshBuilder, thick: number, k: number): void {
  b.setPattern(NONE).setInk('lip');
  const n = 66, at = (i: number): Vec3 => onHead(lipAt(-88 + (176 * i) / n), -88 + (176 * i) / n, k);
  const pts = Array.from({ length: n + 1 }, (_, i) => at(i));
  rod(b, pts, pts.map((_, j) => thick * (0.42 + 0.3 * Math.cos((-88 + (176 * j) / n) * RAD)) * (1 + 0.13 * Math.sin(j * 1.9) + 0.08 * Math.sin(j * 0.83))), 14, (i) => mixColor(HUE.lip, HUE.gum, 0.22 + 0.2 * Math.sin(i * 1.3)));
}

/** A torn web between spines, seen from both sides; each spine from its foot to its tip. */
function fan(b: MeshBuilder, ink: string, off: Vec3, spines: readonly (readonly [Vec3, Vec3])[], side: Vec3, tear = 0.34): void {
  const add = (p: Vec3): Vec3 => [p[0] + off[0], p[1] + off[1], p[2] + off[2]];
  for (let i = 0; i + 1 < spines.length; i++) {
    const [a0, a1] = spines[i]!, [c0, c1] = spines[i + 1]!, n = 6, m = 4;
    const web = (u: number, v: number): Vec3 => {
      // (Hung slack between the two, eaten away at its edge.)
      const reach = 0.9 - (tear + 0.16 * hash(i, 5)) * Math.sin(u * Math.PI) - 0.07 * Math.sin(u * 13 + i), q = lerp3(lerp3(a0, a1, v * reach), lerp3(c0, c1, v * reach), u);
      const dip = 0.35 * Math.sin(u * Math.PI) * v;
      return add([q[0] + side[0] * dip, q[1] + side[1] * dip, q[2] + side[2] * dip]);
    };
    b.setPattern(NONE).setInk(`${ink}-web`);
    for (let j = 0; j < n; j++) for (let k = 0; k < m; k++) {
      const q = [web(j / n, k / m), web((j + 1) / n, k / m), web((j + 1) / n, (k + 1) / m), web(j / n, (k + 1) / m)] as const, c = (v: number): Rgb => mixColor(HUE.skin, HUE.lip, 0.15 + 0.55 * v), cs = [c(k / m), c(k / m), c((k + 1) / m), c((k + 1) / m)], back: Vec3 = [-side[0], -side[1], -side[2]];
      b.quad(q[0], q[1], q[2], q[3], { normals: [side, side, side, side], colors: cs });
      b.quad(q[3], q[2], q[1], q[0], { normals: [back, back, back, back], colors: [cs[3]!, cs[2]!, cs[1]!, cs[0]!] });
    }
  }
  b.setInk(`${ink}-spine`);
  for (const [i, [p, q]] of spines.entries()) {
    b.setColor(mixColor(HUE.back, HUE.root, 0.25 + 0.2 * (i % 2)));
    tube(b, [add(p), add(lerp3(p, q, 0.6)), add(q)], [0.42, 0.26, 0.03], { seg: 8 });
  }
}

/** A little ship it lay on once, still stuck in its back. */
function wreck(b: MeshBuilder): void {
  const p = hide(133, -20), at = (x: number, y: number, z: number): Vec3 => {
    // (Heeled over and down by the bow.)
    const c = Math.cos(0.5), s = Math.sin(0.5), X = x * c - y * s, Y = x * s + y * c, c2 = Math.cos(0.35), s2 = Math.sin(0.35);
    return [p[0] + X, p[1] + 0.4 + Y * c2 - z * s2, p[2] + Y * s2 + z * c2];
  };
  b.setPattern(NONE).setInk('wreck');
  const rib = (z: number): number => 1.5 * Math.sqrt(Math.max(0, 1 - (z / 3.4) ** 2)), n = 9;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const z0 = -3.3 + (6.6 * i) / n, z1 = -3.3 + (6.6 * (i + 1)) / n;
    for (let k = 0; k < 3; k++) {
      if (hash(i, k, s + 3) < 0.16) continue;
      const w = (z: number, h: number): Vec3 => at(s * rib(z) * (0.55 + 0.45 * Math.sqrt(h)), -0.6 + 1.7 * h, z), q = [w(z0, k / 3), w(z1, k / 3), w(z1, (k + 1) / 3 - 0.03), w(z0, (k + 1) / 3 - 0.03)] as const;
      b.setColor(mixColor(HUE.wood, HUE.deep, 0.15 + 0.3 * hash(i, k)));
      b.quad(q[0], q[1], q[2], q[3]);
      b.quad(q[3], q[2], q[1], q[0]);
    }
  }
  b.setInk('wreck-mast').setColor(HUE.wood);
  tube(b, [at(0, -0.6, 0.5), at(0.1, 3.6, 0.3)], [0.17, 0.12], { seg: 7, capEnd: true });
  tube(b, [at(-1.2, 2.7, 0.4), at(1.1, 2.9, 0.4)], 0.07, { seg: 5 });
  b.setInk('wreck-rag').setColor(HUE.rag);
  const q = [at(-1, 2.7, 0.5), at(0.9, 2.86, 0.5), at(0.5, 1.5, 0.7), at(-0.7, 1.1, 0.7)] as const;
  b.quad(q[0], q[3], q[2], q[1]);
  b.quad(q[1], q[2], q[3], q[0]);
}

/** Its jaw, shut: hinged at the origin, turned about X to open. A slice of a ball a little larger than the head's, its lip before the upper one. */
export function jawMesh(): MeshData {
  return cached('angler-jaw', () => {
    const b = new MeshBuilder({ ink: 'angler-jaw' }), K = 1.05, end = -112;
    b.setPattern(NONE).setInk('hide');
    const side = (v: number): number => -90 + 180 * v, upAt = (u: number, v: number): number => lipAt(side(v)) - 2 + (end - lipAt(side(v)) + 2) * u;
    // (A heavy chin.)
    const out: Shape = (u, v) => {
      const up = upAt(u, v), s = side(v), k = K * (1 + 0.1 * Math.exp(-(((up + 30) / 22) ** 2) - ((s / 44) ** 2)) + 0.018 * wave(onHead(up, s), 2.2, 6));
      return onHead(up, s, k);
    };
    skin(b, out, 44, 56, 1, (p, u, v) => hideColour([p[0], p[1] + 2.2, p[2]], u * 118 * Math.cos(side(v) * RAD)));
    b.setInk('maw');
    skin(b, (u, v) => onHead(upAt(u, v), side(v), K * 0.93), 30, 36, -1, (_, u) => mawColour(Math.min(1, u * 1.3)));
    lipRound(b, 1.25, 1.03);
    // Its tongue: fat, spotted, comfortable.
    b.setInk('tongue');
    for (const [z, y, w, h] of [[-2.6, -5.8, 3.4, 1.7], [0.2, -5.4, 3.9, 1.6], [3, -4.6, 3.6, 1.4], [5.2, -3.5, 2.7, 1.1]] as const) {
      b.setColor(mixColor(HUE.gum, '#f0a08c', 0.35));
      lump(b, 0, y, z, w, h, 2.6, { seg: 22, rings: 10, normal: (x, yy, zz) => unit([x * 0.6, yy + 0.7, zz * 0.3]) });
    }
    // The lower teeth: the long ones, up outside the upper lip.
    const n = 12;
    for (let i = 0; i < n; i++) {
      const s = -70 + (140 * i) / (n - 1) + 6 * (hash(i, 21) - 0.5), at = onHead(lipAt(s), s, 1.045), mast = i === 2 || i === 8, long = mast ? 7.6 : (2.9 + 3.4 * hash(i, 27)) * (0.55 + 0.45 * Math.cos(s * RAD));
      tooth(b, at, [at[0] * 0.022, 1, 0.24 * Math.cos(s * RAD)], [-at[0] * 0.008, 0, -0.16], long, mast ? 0.78 : 0.5 + 0.075 * long, mast ? 'mast' : i === 5 || i === 10 ? 'split' : 'bone', i + 20);
    }
    // Barnacles, and an anchor hooked through its lip like a ring.
    for (const [up, s, size, many] of [[-14, 38, 0.5, 6], [-24, -33, 0.62, 8], [-12, -60, 0.5, 6], [-30, 12, 0.45, 6]] as const) barnacles(b, onHead(up, s, 1.07 + 0.08 * Math.exp(-((s / 44) ** 2))), onHead(up, s), size, many, Math.round(s) + 70);
    const h = onHead(lipAt(24) - 4, 24, 1.12);
    b.setPattern(NONE).setInk('anchor').setColor(HUE.iron);
    tube(b, Array.from({ length: 13 }, (_, i) => [h[0] + Math.cos((i / 12) * TAU) * 0.55, h[1] + Math.sin((i / 12) * TAU) * 0.55, h[2] + 0.35] as Vec3), 0.12, { seg: 6 });
    tube(b, [[h[0], h[1] - 0.5, h[2] + 0.4], [h[0], h[1] - 3.3, h[2] + 0.4]], 0.17, { seg: 7 });
    tube(b, [[h[0] - 0.8, h[1] - 1.05, h[2] + 0.4], [h[0] + 0.8, h[1] - 1.05, h[2] + 0.4]], 0.11, { seg: 6, capEnd: true, capStart: true });
    tube(b, Array.from({ length: 11 }, (_, i) => {
      const a = Math.PI * (1.08 + (0.84 * i) / 10);
      return [h[0] + Math.cos(a) * 1.35, h[1] - 2.05 + Math.sin(a) * 1.3, h[2] + 0.4] as Vec3;
    }), [0.03, 0.2, 0.17, 0.17, 0.17, 0.17, 0.17, 0.17, 0.17, 0.2, 0.03], { seg: 7 });
    return b.build();
  });
}

/** The boss its jaw hangs on, at one corner of the mouth: a knot of old hide over the hinge. */
export function hingeMesh(): MeshData {
  return cached('angler-hinge', () => {
    const b = new MeshBuilder({ ink: 'angler-hinge' });
    b.setPattern(NONE).setInk('boss').setColor(mixColor(HUE.skin, HUE.flank, 0.4));
    lump(b, 0, 0, 0, 1.2, 1.7, 1.6, { seg: 20, rings: 12 });
    barnacles(b, [0.95, 0.7, 0.4], [1, 0.4, 0.3], 0.4, 6, 3);
    return b.build();
  });
}

/** One eye at the origin looking along +Z, 1 in radius: a pale lamp of a ball, a pinprick of a pupil. */
export function eyeMesh(angry: boolean): MeshData {
  return cached(`angler-eye-${angry}`, () => {
    const b = new MeshBuilder({ ink: 'angler-eye' }), face: Vec3 = [0, 0.45, 0.89];
    b.setPattern(GLOW).setInk('ball').setColor(angry ? '#ff9a78' : '#f4f0cf');
    lump(b, 0, 0, 0, 1, 1, 1, { seg: 24, rings: 14, normal: face });
    const cap = (reach: number, lift: number, x = 0, y = 0): void => {
      const seg = 22, p = (i: number, j: number): Vec3 => {
        const a = (i / 3) * reach, t = (j / seg) * TAU, q: Vec3 = [Math.sin(a) * Math.cos(t) + x, Math.sin(a) * Math.sin(t) + y, 0];
        return [q[0] * lift, q[1] * lift, Math.sqrt(Math.max(0, 1 - q[0] ** 2 - q[1] ** 2)) * lift];
      };
      for (let i = 0; i < 3; i++) for (let j = 0; j < seg; j++) b.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), { normals: [face, face, face, face] });
    };
    b.setInk('iris').setColor(angry ? HUE.hot : '#7fc3a6');
    cap(0.56, 1.015);
    b.setPattern(NONE).setInk('pupil').setColor('#17131c');
    cap(angry ? 0.17 : 0.3, 1.03);
    b.setPattern(GLOW).setInk('glint').setColor('#ffffff');
    cap(0.1, 1.045, -0.16, 0.2);
    return b.build();
  });
}
/** Its lid: half a cap over an eye at the origin (radius 1) that looks along +Z; turned back about X it is open. */
export function lidMesh(low: boolean): MeshData {
  return cached(`angler-lid-${low}`, () => {
    const b = new MeshBuilder({ ink: 'angler-lid' });
    b.setPattern(NONE).setInk('lid');
    const r = low ? 1.1 : 1.16;
    skin(b, (u, v) => {
      const a = u * 97 * RAD, t = (v * 1.1 - 0.05) * Math.PI;
      return [Math.sin(a) * Math.cos(t) * r, Math.cos(a) * r, Math.sin(a) * Math.sin(t) * r];
    }, 12, 24, 1, (_, u) => mixColor(low ? HUE.flank : HUE.back, HUE.lip, 0.75 * smooth(0.72, 1, u)));
    return b.build();
  });
}

/** A side fin, rooted at the origin, spread along +X and back: spines and torn web (the other is it mirrored). */
export function finMesh(side: 1 | -1): MeshData {
  return cached(`angler-fin-${side}`, () => {
    const b = new MeshBuilder({ ink: 'angler-fin' });
    b.setPattern(NONE).setInk('root').setColor(mixColor(HUE.skin, HUE.back, 0.4));
    lump(b, side * 0.4, 0, 0, 2.2, 1.5, 2.1, { seg: 16, rings: 9 });
    fan(b, 'fin', [0, 0, 0], Array.from({ length: 7 }, (_, i) => {
      const a = (24 - i * 17) * RAD, l = [7.4, 9, 9.6, 9.3, 8.4, 7, 5.4][i]!;
      return [[side * Math.cos(a) * 1.2, 0, Math.sin(a) * 1.2] as Vec3, [side * Math.cos(a) * l, 0.9 - 0.1 * i, Math.sin(a) * l] as Vec3] as const;
    }), [0, 1, 0], 0.26);
    return b.build();
  });
}
/** Its tail from its root at the origin backward (−Z): a thick stub and a ragged upright fan. */
export function tailMesh(): MeshData {
  return cached('angler-tail', () => {
    const b = new MeshBuilder({ ink: 'angler-tail' });
    b.setPattern(NONE).setInk('hide');
    skin(b, (u, v) => {
      const a = v * TAU, r = 3.9 * (1 - 0.62 * smooth(0, 1, u)), z = 3 - 11 * u;
      return [Math.cos(a) * r * 0.86, Math.sin(a) * r, z];
    }, 18, 30, 1, (p) => hideColour([p[0], p[1] * 1.7 + 1, p[2]], 9));
    fan(b, 'tail', [0, 0, -7.2], Array.from({ length: 8 }, (_, i) => {
      const a = (68 - i * 19.4) * RAD, l = [8.6, 9.4, 8.8, 7.9, 7.6, 7.9, 8.2, 7][i]!;
      return [[0, Math.sin(a) * 1.4, -Math.cos(a) * 0.6] as Vec3, [0, Math.sin(a) * l, -Math.cos(a) * l] as Vec3] as const;
    }), [1, 0, 0], 0.3);
    return b.build();
  });
}

/** A joint of its lure's stalk, a unit long up +Z and 1 in radius at its foot (scaled by its frame): knuckled like cane. */
export function stalkMesh(): MeshData {
  return cached('angler-stalk', () => {
    const b = new MeshBuilder({ ink: 'angler-stalk' });
    b.setPattern(NONE).setInk('stalk').setColor(mixColor(HUE.back, HUE.root, 0.3));
    tube(b, [[0, 0, -0.04], [0, 0, 0.5], [0, 0, 1.04]], [1, 0.8, 0.95], { seg: 12 });
    b.setInk('knuckle').setColor(mixColor(HUE.back, HUE.root, 0.65));
    tube(b, [[0, 0, -0.1], [0, 0, -0.03], [0, 0, 0.05], [0, 0, 0.12]], [0.95, 1.28, 1.28, 0.95], { seg: 12 });
    return b.build();
  });
}
/** What the "rock" is seen to be from below, the sea's line on it at the origin: a ragged root of stone in a fist of old flesh, little lamps and feelers hanging. */
export function cupMesh(r: number): MeshData {
  return cached(`angler-cup-${r}`, () => {
    const b = new MeshBuilder({ ink: 'angler-cup' }), at = (a: number, k: number, y: number): Vec3 => [Math.cos(a) * r * k, y, Math.sin(a) * r * k];
    // The stone: worn sides going in under the shore, in steps, wet and dark lower down.
    b.setPattern(NONE).setInk('stone');
    const deep = r * 0.78, rim = (u: number, a: number): number => (0.97 - 0.62 * u ** 1.5) * (1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7 + u * 5) + 0.045 * Math.sin(u * 19 + 2 * Math.sin(a * 2)));
    skin(b, (u, v) => at(v * TAU, rim(u, v * TAU), 0.35 - deep * u), 22, 56, 1, (p, u, v) => mixColor(mixColor('#b9a184', '#8b7a68', smooth(0, 0.5, u)), v * 60 % 5 < 1.3 ? HUE.weedDark : HUE.deep, 0.2 + 0.4 * smooth(0.3, 1, u) * (0.6 + 0.4 * wave(p, 0.8, 3))));
    // The flesh: a knot under it, and long fingers of it gripping up the sides.
    b.setInk('knot');
    skin(b, (u, v) => {
      const a = v * TAU, k = Math.sin(Math.min(1, u) * Math.PI * 0.5);
      return at(a, 0.1 + 0.5 * k * (1 + 0.12 * Math.sin(a * 7)), -deep - 0.95 + 1.5 * u ** 1.6);
    }, 12, 42, 1, (_, u) => mixColor(HUE.maw, HUE.lip, smooth(0, 0.8, u)));
    for (let i = 0; i < 7; i++) {
      const a0 = (i / 7) * TAU + 0.3 * hash(i, 41), top = 0.1 + 0.5 * hash(i, 42), n = 10;
      const pts = Array.from({ length: n }, (_, q) => {
        const t = q / (n - 1), u = 1 - t * (0.88 + 0.1 * top), a = a0 + 0.35 * Math.sin(t * 3 + i);
        return at(a, rim(Math.max(0, u), a) * 1.0 + 0.02, 0.35 - deep * u);
      });
      b.setInk(`finger${i % 3}`);
      rod(b, pts, pts.map((_, q) => 0.66 - 0.5 * (q / (n - 1)) + 0.08 * Math.sin(q * 2)), 9, (q) => mixColor(HUE.lip, HUE.flank, 0.15 + 0.5 * (q / n)));
      const tip = pts[n - 1]!;
      b.setInk('pad').setColor(mixColor(HUE.lip, HUE.gum, 0.5));
      lump(b, tip[0], tip[1], tip[2], 0.36, 0.3, 0.36, { seg: 12, rings: 7 });
    }
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3 + 0.6, p = at(a, rim(0.3, a), 0.35 - deep * 0.3);
      barnacles(b, p, [p[0], -1.5, p[2]], 0.34, 5, i + 9);
    }
    b.setPattern(GLOW).setInk('lamps').setColor(HUE.lamp);
    for (let i = 0; i < 9; i++) {
      const p = at((i / 9) * TAU + 0.2, 0.5, -deep - 0.2 + 0.3 * hash(i, 8));
      lump(b, p[0], p[1], p[2], 0.2, 0.2, 0.2, { seg: 9, rings: 6 });
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.5, l = 1.8 + 3.2 * hash(i, 43), f = at(a, 0.42, -deep - 0.3), e = at(a, 0.62, -deep - l);
      b.setPattern(NONE).setInk('feeler');
      rod(b, [f, at(a, 0.62, -deep - l * 0.35), at(a + 0.1, 0.56, -deep - l * 0.7), e], [0.15, 0.1, 0.07, 0.05], 7, () => HUE.lip);
      b.setPattern(GLOW).setInk('drop').setColor(HUE.lamp);
      lump(b, e[0], e[1], e[2], 0.2, 0.24, 0.2, { seg: 9, rings: 6 });
    }
    return b.build();
  });
}

/** The white water where it comes through the sea: a torn ring 1 in radius lying flat, `n` of them no two alike. */
export function foamMesh(n: number): MeshData {
  return cached(`angler-foam-${n}`, () => {
    const b = new MeshBuilder({ ink: 'angler-foam' }), seg = 96, up: Vec3 = [0, 1, 0];
    b.setPattern(airborne(PATTERN.foam)).setInk('foam').setColor(PALETTE.foam);
    const edge = (i: number, out: boolean): Vec3 => {
      const a = (i / seg) * TAU, w = 0.035 + 0.05 * Math.max(0, Math.sin(a * 5 + n * 2) + 0.6 * Math.sin(a * 13 + n)) + 0.02 * Math.sin(a * 23 + n * 3), r = out ? 1 + w : 0.93;
      return [Math.sin(a) * r, 0, Math.cos(a) * r];
    };
    for (let i = 0; i < seg; i++) b.quad(edge(i, true), edge(i + 1, true), edge(i + 1, false), edge(i, false), { normals: [up, up, up, up] });
    // Flecks it has thrown off.
    for (let i = 0; i < 26; i++) {
      const a = hash(i, n, 1) * TAU, r = 1.13 + 0.2 * hash(i, n, 2), q = 0.012 + 0.022 * hash(i, n, 3), c: Vec3 = [Math.sin(a) * r, 0, Math.cos(a) * r];
      for (let j = 0; j < 7; j++) {
        const p = (k: number): Vec3 => [c[0] + Math.sin((k / 7) * TAU) * q * 1.7, 0, c[2] + Math.cos((k / 7) * TAU) * q];
        b.tri(c, p(j), p(j + 1), { normals: [up, up, up] });
      }
    }
    return b.build();
  });
}
/** The water in its open mouth, 1 in radius: black, running round and down into its gullet, white where it goes over the teeth. */
export function gulletMesh(): MeshData {
  return cached('angler-gullet', () => {
    const b = new MeshBuilder({ ink: 'angler-gullet' }), up: Vec3 = [0, 1, 0], seg = 64, rows = 9;
    b.setPattern(NONE).setInk('gullet');
    // A bowl of dark: its rim the sea's own dark green, its middle no colour at all.
    skin(b, (u, v) => {
      const a = v * TAU, r = 1.02 - u;
      return [Math.sin(a) * r, 0.02 - 0.02 * u, Math.cos(a) * r];
    }, rows, seg, -1, (_, u) => mixColor(mixColor('#1d3f48', '#0b1118', smooth(0.02, 0.45, u)), '#040307', smooth(0.4, 0.8, u)));
    // White over the teeth, and in five long arms of foam winding down.
    b.setPattern(airborne(PATTERN.foam)).setInk('foam').setColor(PALETTE.foam);
    const at = (a: number, r: number): Vec3 => [Math.sin(a) * r, 0.045, Math.cos(a) * r];
    for (let i = 0; i < seg; i++) {
      const w = (k: number): number => 0.9 - 0.09 * Math.abs(Math.sin((k / seg) * TAU * 6.5)) - 0.05 * Math.abs(Math.sin((k / seg) * TAU * 15 + 1));
      b.quad(at((i / seg) * TAU, 1.05), at(((i + 1) / seg) * TAU, 1.05), at(((i + 1) / seg) * TAU, w(i + 1)), at((i / seg) * TAU, w(i)), { normals: [up, up, up, up] });
    }
    for (let k = 0; k < 7; k++) for (let i = 0; i < 16; i++) {
      const go = (j: number): [number, number, number] => {
        const u = j / 16;
        return [(k / 7) * TAU + 2.3 * u ** 0.8, 0.92 - 0.72 * u, (0.055 + 0.03 * hash(k, 2)) * (1 - u) ** 0.7];
      };
      const [a0, r0, w0] = go(i), [a1, r1, w1] = go(i + 1);
      b.setColor(mixColor(PALETTE.foam, '#23333c', smooth(0.25, 1, i / 16)));
      b.quad(at(a0, r0 + w0), at(a1, r1 + w1), at(a1, r1 - w1), at(a0, r0 - w0), { normals: [up, up, up, up] });
    }
    return b.build();
  });
}
/** The dark of it under the water, 1 in radius (MIST: param a its strength). */
export function shadeMesh(): MeshData {
  return cached('angler-shade', () => {
    const b = new MeshBuilder({ ink: 'angler-shade' });
    b.setColor('#0d202b').setPattern(MIST).setInk('shade');
    lyingSoft(b, [0, 0], Array.from({ length: 56 }, (_, i) => {
      const a = (i / 56) * TAU, w = 1 + 0.03 * Math.sin(a * 5) + 0.02 * Math.sin(a * 9);
      return [Math.sin(a) * w, Math.cos(a) * w] as const;
    }), 0.5);
    return b.build();
  });
}
/** Water still running off it: a torn white length hanging from the origin, 1 long. */
export function pourMesh(n: number): MeshData {
  return cached(`angler-pour-${n}`, () => {
    const b = new MeshBuilder({ ink: 'angler-pour' });
    b.setPattern(airborne(PATTERN.foam)).setInk('pour');
    const rows = 7;
    rod(b, Array.from({ length: rows + 1 }, (_, i) => [0.018 * Math.sin(i * 2 + n), -i / rows, 0.01 * i] as Vec3), Array.from({ length: rows + 1 }, (_, i) => (0.02 + 0.05 * Math.sin((i / rows) * Math.PI) ** 0.6) * (1 + 0.25 * Math.sin(i * 2.6 + n))), 7, (i) => mixColor(PALETTE.foam, PALETTE.sea, 0.02 + 0.14 * (i % 2)));
    return b.build();
  });
}
