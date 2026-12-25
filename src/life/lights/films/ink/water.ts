// White water and the great wave (Slice 07): one wave with a section of its own, that rises and curls over, clawed with foam; and water
// flung up from a point. Its sums are the shader's own (./glsl.ts WALL_SUM), so a boat can lie on its foot. Owner: Slice.

import { add, clamp, cross, hash, hue, lerp, pose, smooth, sub, unit, type Eye, type V3 } from './maths';
import { ball, claw } from './shapes';
import type { InkStage, Many } from './stage';

const WHITE: V3 = hue('#f4f7ff');

/** The great wave's section as it rises, and as it stands over her: how far out, how high; foot, face, lip. */
const RISE: readonly (readonly [number, number])[] = [[2.2, 0], [1.6, 0.03], [1.15, 0.1], [0.82, 0.22], [0.58, 0.38], [0.42, 0.56], [0.32, 0.74], [0.28, 0.89], [0.27, 0.98], [0.23, 1.0], [0.16, 0.98], [0.08, 0.93], [0, 0.86], [-0.1, 0.77]];
const CURL: readonly (readonly [number, number])[] = [[2.15, 0.002], [1.5, 0.02], [0.98, 0.075], [0.62, 0.19], [0.41, 0.36], [0.3, 0.55], [0.3, 0.73], [0.4, 0.88], [0.58, 0.975], [0.78, 0.985], [0.95, 0.92], [1.05, 0.82], [1.09, 0.72], [1.1, 0.64]];
export const profile = (k: number): number[][] => RISE.map((a, i) => [lerp(a[0], CURL[i]![0], k), lerp(a[1], CURL[i]![1], k)]);
function section(prof: readonly number[][], v: number): [number, number] {
  const s = clamp(v) * 13, i = Math.min(12, Math.floor(s)), f = s - i, a = prof[Math.max(0, i - 1)]!, b = prof[i]!, c = prof[i + 1]!, d = prof[Math.min(13, i + 2)]!;
  const q = (n: 0 | 1): number => 0.5 * (2 * b[n]! + (c[n]! - a[n]!) * f + (2 * a[n]! - 5 * b[n]! + 4 * c[n]! - d[n]!) * f * f + (3 * b[n]! - a[n]! - 3 * c[n]! + d[n]!) * f * f * f);
  return [q(0), q(1)];
}

export interface Wall {
  /** Its foot's middle, the way it faces (yaw: 0 toward +z), how high, how long, how far its ends fall away, how far it leans over. */
  at: V3;
  yaw: number;
  tall: number;
  long: number;
  fall: number;
  curl: number;
  seed: number;
  /** How much white water hangs down it, and an eye in it: u, v, half its breadth, how open; where it looks. */
  foam?: number;
  /** How much of its white water is there at all (1; 0: a bare back, going under). */
  white?: number;
  eye?: { u: number; v: number; r: number; open: number; look?: readonly [number, number]; glow?: number; beast?: number } | null;
}
/** A point of the wall (./../../films/ink/glsl.ts WALL_SUM `wallAt`). */
export function wallAt(w: Wall, prof: readonly number[][], u: number, v: number): V3 {
  const j = 0.5 * Math.sin(u * 3.1 + w.seed) + 0.3 * Math.sin(u * 7.3 + 2 * w.seed), tall = w.tall * (1 - w.fall * smooth(0.1, 1, Math.abs(u))) * (1 + 0.07 * j), q = section(prof, v);
  const x = u * w.long, z = q[0] * w.tall * (1 + 0.12 * j * v) - w.tall * 0.35 * u * u, c = Math.cos(w.yaw), s = Math.sin(w.yaw);
  return [w.at[0] + x * c + z * s, w.at[1] + q[1] * tall, w.at[2] - x * s + z * c];
}

/** Where a boat lies on the wall's foot, and how that runs under her. */
export function onWall(w: Wall, prof: readonly number[][], x: number, z: number): { y: number; pitch: number } {
  const u = (x - w.at[0]) / w.long;
  let a = wallAt(w, prof, u, 0), b = a;
  for (let i = 1; i <= 60 && b[2] > z; i++) [a, b] = [b, wallAt(w, prof, u, i * 0.012)];
  const k = clamp((a[2] - z) / (a[2] - b[2] || 1));
  return { y: lerp(a[1], b[1], k), pitch: Math.atan2(b[1] - a[1], a[2] - b[2]) };
}

/** Draws them: made once for a film (its claws and drops are kept on the card). */
export class Water {
  private readonly claws: Many[];
  private readonly drops: Many;

  constructor(private readonly ink: InkStage) {
    this.claws = [0, 1, 2].map((k) => {
      const s = claw(k);
      return ink.many(s.position, s.normal, 12);
    });
    const b = ball(1);
    this.drops = ink.many(b.position, b.position, 12);
  }

  /** The great wave, its white claws, and the drops that hang about its lip. */
  wall(w: Wall, t: number, dropsAll = 1, bare = false, near = false): void {
    const prof = profile(w.curl), two = Math.floor(t * 12) / 12, e = w.eye, white = w.white ?? 1;
    this.ink.wall(pose(w.at[0], w.at[1], w.at[2], w.yaw), {
      uProf: prof, uWall: [w.tall, w.long, w.fall, w.seed],
      uWallC: [hue('#050916'), hue('#0c1a3c'), hue('#1c4374'), hue('#4f9dbb'), WHITE], uWallK: [bare ? 3 : lerp(1.6, 0.735, white), 1, bare ? 0 : 0.8, (w.foam ?? 0.7) * white],
      uEyeAt: e ? [e.u, e.v, e.r, e.open] : [0, 0, 0, 0], uEyeK: e ? [e.look?.[0] ?? 0, e.look?.[1] ?? 0, e.glow ?? 1, e.beast ?? 1] : [0, 0, 0, 0],
      uNear: near ? 1 : 0, uEyeC: [hue('#fff6b8'), hue('#ffc21f'), hue('#ff5a1a'), hue('#ff7a2a')],
    });
    if (bare || white <= 0) return;
    // Claws along the lip, in three ranks: the great ones at its edge, smaller behind and above.
    // (Always as many, so that each keeps its place from one drawing to the next.)
    const n = near ? 400 : 230, data = [0, 1, 2].map(() => new Float32Array(n * 12)), count = [0, 0, 0];
    for (let i = 0; i < n; i++) {
      const rank = i % 3, k = i % 3 === 0 ? 0 : 1 + (i % 2), u = -1 + (2 * (i + hash(i, w.seed))) / n, v = rank === 0 ? 0.985 : rank === 1 ? 0.9 + 0.06 * hash(i, 5) : 0.74 + 0.14 * hash(i, 6);
      const p = wallAt(w, prof, u, v), near = 1 - 0.55 * Math.abs(u), size = w.tall * (rank === 0 ? 0.15 : rank === 1 ? 0.1 : 0.062) * (0.6 + 0.75 * hash(i, 7)) * near * (0.35 + 0.65 * Math.max(0.45, w.curl)) * white;
      const roll = (hash(i, 8) - 0.5) * 0.9 + 0.06 * Math.sin(two * 5 + i), yaw = w.yaw + (hash(i, 9) - 0.5) * 0.8 + (hash(i, 11) > 0.5 ? Math.PI : 0), pitch = -0.35 + 0.5 * hash(i, 12);
      const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cp = Math.cos(pitch / 2), sp = Math.sin(pitch / 2), cr = Math.cos(roll / 2), sr = Math.sin(roll / 2);
      // (yaw, then pitch, then roll, as a quaternion)
      const x = cy * sp * cr + sy * cp * sr, y = sy * cp * cr - cy * sp * sr, z = cy * cp * sr - sy * sp * cr, q = cy * cp * cr + sy * sp * sr;
      data[k]!.set([p[0], p[1], p[2], size, x, y, z, q, 0, 1 + (i % 7), 0, 0], count[k]!++ * 12);
    }
    const told = { uManyC: WHITE, uManyShade: hue('#6f8fc4'), uManyInk: 1 };
    this.claws.forEach((c, k) => {
      this.ink.place(c, data[k]!, count[k]!, true);
      this.ink.crowd(c, told);
    });
    // Drops flung off it, hung in the air.
    const m = Math.round((near ? 130 : 260) * dropsAll), d = new Float32Array(Math.max(1, m) * 12);
    for (let i = 0; i < m; i++) {
      const u = (hash(i, 21) * 2 - 1) * 0.8, p = wallAt(w, prof, u, 0.99), f = hash(i, 22), far = f * f * w.tall * 0.42, a = hash(i, 23) * 6.283;
      // (None over the eye: nothing comes between it and them.)
      if (e && Math.abs(u - e.u) < 0.2) continue;
      d.set([p[0] + Math.cos(a) * far * 0.8 + Math.sin(w.yaw) * far * 0.7, p[1] - far * (0.15 + 1.05 * hash(i, 24)) + 0.4 * Math.sin(two * 2 + i), p[2] + Math.sin(a) * far * 0.6 + Math.cos(w.yaw) * far * 0.8, Math.min(45, w.tall) * (0.0028 + 0.0095 * hash(i, 25) ** 4), 0, 0, 0, 1, 0, 8 + (i % 5), 0, 0], i * 12);
    }
    this.ink.place(this.drops, d, m, true);
    this.ink.crowd(this.drops, { ...told, uManyInk: 0.8 });
  }
  /** Water on the glass before the eye: gobs of it that strike, and run down it. `k`: how much of it. */
  lens(e: Eye, t: number, k: number): void {
    const f = unit(sub(e.at, e.eye)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), n = 14, d = new Float32Array(n * 12);
    let m = 0;
    for (let i = 0; i < n; i++) {
      const life = t * 1.7 + hash(i, 71), turn = Math.floor(life), age = life - turn;
      if (hash(i, turn + 80) > k) continue;
      const x = (hash(i, turn + 90) - 0.5) * 1.5, y = (hash(i, turn + 91) - 0.5) * 0.95 - 0.22 * age * age, s = 0.006 * (0.5 + 1.6 * hash(i, turn + 92) ** 3) * (1 - age), at = add(add(add(e.eye, f, 0.6), r, x * 0.6), u, y * 0.6);
      d.set([...at, s, 0, 0, 0, 1, 0, 8 + (i % 5), 0, 0], m++ * 12);
    }
    if (!m) return;
    this.ink.place(this.drops, d, m, true);
    this.ink.crowd(this.drops, { uManyC: WHITE, uManyShade: hue('#a9c4ec'), uManyInk: 0.5 });
  }
  /** White water flung up from a point: gobs of it, thrown and falling. */
  spray(at: V3, way: V3, s: number, n: number, size: number, seed: number, shade = hue('#6f8fc4'), ink = 1): void {
    const d = new Float32Array(n * 12), k = Math.floor(s * 12) / 12 + 0.04;
    for (let i = 0; i < n; i++) {
      const sp = 0.4 + 1.1 * hash(i, seed), x = (hash(i, seed + 1) - 0.5) * 1.4, y = 0.5 + 0.9 * hash(i, seed + 2), z = (hash(i, seed + 3) - 0.5) * 1.4;
      const v: V3 = [(way[0] + x) * sp, (way[1] + y) * sp, (way[2] + z) * sp], l = Math.hypot(...way) || 1;
      d.set([at[0] + v[0] * k * 9, at[1] + v[1] * k * 9 - 6 * k * k * 2.2, at[2] + v[2] * k * 9, size * (0.16 + 0.8 * hash(i, seed + 4) ** 4) * Math.max(0.15, 1 - k * 0.7) * Math.min(1, l), 0, 0, 0, 1, 0, 8 + (i % 5), 0, 0], i * 12);
    }
    const told = { uManyC: WHITE, uManyShade: shade, uManyInk: ink }, m = Math.floor(n / 4), c = new Float32Array(m * 12);
    this.ink.place(this.drops, d, n, true);
    this.ink.crowd(this.drops, told);
    // (Torn with it, claws of white water nearer to where it broke.)
    for (let i = 0; i < m; i++) {
      const a = hash(i, seed + 7) * 6.283, near = 0.25 + 0.4 * hash(i, seed + 8);
      c.set([at[0] + (d[i * 12]! - at[0]) * near, at[1] + (d[i * 12 + 1]! - at[1]) * near, at[2] + (d[i * 12 + 2]! - at[2]) * near, size * (2.4 + 3.4 * hash(i, seed + 9)) * Math.max(0.2, 1 - k * 0.8), 0, 0, Math.sin(a / 2), Math.cos(a / 2), 0, 1 + (i % 7), 0, 0], i * 12);
    }
    this.ink.place(this.claws[1]!, c, m, true);
    this.ink.crowd(this.claws[1]!, told);
  }
}
