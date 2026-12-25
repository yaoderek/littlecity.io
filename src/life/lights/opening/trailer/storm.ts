// Act 3 of the opening film (Slice 07): the storm, in cuts of 0.4 to 1.6 seconds, never the same size or angle twice, until one wave
// stands over her and everything is still. Owner: Slice.

import { clamp, easeIn, easeOut, hash, hue, lerp, mix3, mul, pose, smooth, type Eye, type M4, type V3, wander } from '../../films/ink/maths';
import { lies, seaTold, type Seas } from '../../films/ink/sea';
import { claw } from '../../films/ink/shapes';
import { ball } from '../../films/ink/shapes';
import type { InkStage, Look, Many, Page } from '../../films/ink/stage';
import { Strokes } from '../../films/ink/strokes';
import { boatM, drawBoat, lampOf, ofBoat, type BoatPose } from './crew';
import { BOLT, EMBER, LAMP, STORM } from './looks';
import { NIGHT } from './night';
import type { Props } from './trailer';

/** Seconds of the film: the storm's own. */
export const STORM_AT = { from: NIGHT.end, end: NIGHT.end + 14 } as const;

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

export interface Cut {
  /** When it begins (seconds of the storm). */
  t: number;
  name: string;
  /** u: 0 to 1 through it; s: seconds into it; t: the film's clock. */
  draw(u: number, s: number, t: number): Page;
}

export class Storm {
  private readonly claws: Many[];
  private readonly drops: Many;
  private readonly strokes = new Strokes();
  private readonly cuts: Cut[];

  constructor(private readonly ink: InkStage, private readonly props: Props) {
    this.claws = [0, 1, 2].map((k) => {
      const s = claw(k);
      return ink.many(s.position, s.normal, 12);
    });
    const b = ball(1);
    this.drops = ink.many(b.position, b.position, 12);
    this.cuts = this.list();
  }

  draw(t: number): Page {
    let i = 0;
    const { from, end: last } = STORM_AT;
    while (i < this.cuts.length - 1 && t - from >= this.cuts[i + 1]!.t) i++;
    const c = this.cuts[i]!, begun = c.t + from, end = i < this.cuts.length - 1 ? this.cuts[i + 1]!.t + from : last;
    return { ink: STORM.ink, inkDark: 0.95, pen: 2.1, inner: 120, outer: 900, paper: 0.09, ...c.draw(clamp((t - begun) / (end - begun)), t - begun, t) };
  }

  private lookOf(o: Partial<Look> = {}): Look {
    return { ...STORM.look, sun: STORM.sun, ...o };
  }
  private skyOf(flash = 0, eyeAz = 0, eyeUp = 0.5, more: Record<string, number[] | V3[]> = {}): void {
    this.ink.sky({ ...STORM.sky, uStorm: [1, eyeAz, eyeUp, flash], ...more });
  }

  /** The great wave, its white claws, and the drops that hang about its lip. */
  private wall(w: Wall, t: number, dropsAll = 1, bare = false): void {
    const prof = profile(w.curl), two = Math.floor(t * 12) / 12, e = w.eye;
    this.ink.wall(pose(w.at[0], w.at[1], w.at[2], w.yaw), {
      uProf: prof, uWall: [w.tall, w.long, w.fall, w.seed],
      uWallC: [hue('#050916'), hue('#0c1a3c'), hue('#1c4374'), hue('#4f9dbb'), STORM.white], uWallK: [bare ? 3 : 0.735, 1, bare ? 0 : 0.8, w.foam ?? 0.7],
      uEyeAt: e ? [e.u, e.v, e.r, e.open] : [0, 0, 0, 0], uEyeK: e ? [e.look?.[0] ?? 0, e.look?.[1] ?? 0, e.glow ?? 1, e.beast ?? 1] : [0, 0, 0, 0],
      uEyeC: [hue('#fff6b8'), hue('#ffc21f'), hue('#ff5a1a'), hue('#ff7a2a')],
    });
    if (bare) return;
    // Claws along the lip, in three ranks: the great ones at its edge, smaller behind and above.
    const n = 230, data = [0, 1, 2].map(() => new Float32Array(n * 12)), count = [0, 0, 0];
    for (let i = 0; i < n; i++) {
      const rank = i % 3, k = i % 3 === 0 ? 0 : 1 + (i % 2), u = -1 + (2 * (i + hash(i, w.seed))) / n, v = rank === 0 ? 0.985 : rank === 1 ? 0.9 + 0.06 * hash(i, 5) : 0.74 + 0.14 * hash(i, 6);
      const p = wallAt(w, prof, u, v), near = 1 - 0.55 * Math.abs(u), size = w.tall * (rank === 0 ? 0.15 : rank === 1 ? 0.1 : 0.062) * (0.6 + 0.75 * hash(i, 7)) * near * (0.35 + 0.65 * w.curl);
      const roll = (hash(i, 8) - 0.5) * 0.9 + 0.06 * Math.sin(two * 5 + i), yaw = w.yaw + (hash(i, 9) - 0.5) * 0.8 + (hash(i, 11) > 0.5 ? Math.PI : 0), pitch = -0.35 + 0.5 * hash(i, 12);
      const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cp = Math.cos(pitch / 2), sp = Math.sin(pitch / 2), cr = Math.cos(roll / 2), sr = Math.sin(roll / 2);
      // (yaw, then pitch, then roll, as a quaternion)
      const x = cy * sp * cr + sy * cp * sr, y = sy * cp * cr - cy * sp * sr, z = cy * cp * sr - sy * sp * cr, q = cy * cp * cr + sy * sp * sr;
      data[k]!.set([p[0], p[1], p[2], size, x, y, z, q, 0, 1 + (i % 7), 0, 0], count[k]!++ * 12);
    }
    const told = { uManyC: STORM.white, uManyShade: hue('#6f8fc4'), uManyInk: 1 };
    this.claws.forEach((c, k) => {
      this.ink.place(c, data[k]!, count[k]!, true);
      this.ink.crowd(c, told);
    });
    // Drops flung off it, hung in the air.
    const m = Math.round(260 * dropsAll), d = new Float32Array(Math.max(1, m) * 12);
    for (let i = 0; i < m; i++) {
      const u = (hash(i, 21) * 2 - 1) * 0.8, p = wallAt(w, prof, u, 0.99), f = hash(i, 22), far = f * f * w.tall * 0.42, a = hash(i, 23) * 6.283;
      // (None over the eye: nothing comes between it and them.)
      if (e && Math.abs(u - e.u) < 0.2) continue;
      d.set([p[0] + Math.cos(a) * far * 0.8 + Math.sin(w.yaw) * far * 0.7, p[1] - far * (0.15 + 1.05 * hash(i, 24)) + 0.4 * Math.sin(two * 2 + i), p[2] + Math.sin(a) * far * 0.6 + Math.cos(w.yaw) * far * 0.8, w.tall * (0.0028 + 0.0095 * hash(i, 25) ** 4), 0, 0, 0, 1, 0, 8 + (i % 5), 0, 0], i * 12);
    }
    this.ink.place(this.drops, d, m, true);
    this.ink.crowd(this.drops, { ...told, uManyInk: 0.8 });
  }
  /** White water flung up from a point: gobs of it, thrown and falling. */
  private spray(at: V3, way: V3, s: number, n: number, size: number, seed: number, shade = hue('#6f8fc4')): void {
    const d = new Float32Array(n * 12), k = Math.floor(s * 12) / 12 + 0.04;
    for (let i = 0; i < n; i++) {
      const sp = 0.4 + 1.1 * hash(i, seed), x = (hash(i, seed + 1) - 0.5) * 1.4, y = 0.5 + 0.9 * hash(i, seed + 2), z = (hash(i, seed + 3) - 0.5) * 1.4;
      const v: V3 = [(way[0] + x) * sp, (way[1] + y) * sp, (way[2] + z) * sp], l = Math.hypot(...way) || 1;
      d.set([at[0] + v[0] * k * 9, at[1] + v[1] * k * 9 - 6 * k * k * 2.2, at[2] + v[2] * k * 9, size * (0.16 + 0.8 * hash(i, seed + 4) ** 4) * Math.max(0.15, 1 - k * 0.7) * Math.min(1, l), 0, 0, 0, 1, 0, 8 + (i % 5), 0, 0], i * 12);
    }
    const told = { uManyC: STORM.white, uManyShade: shade, uManyInk: 1 }, m = Math.floor(n / 4), c = new Float32Array(m * 12);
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
  private lamp(p: V3, r: number, k = 1): void {
    const s = this.strokes.clear();
    s.halo(p, r, mix3(EMBER, LAMP, 0.4), k * 0.9, r * 0.1);
    this.ink.light(s.data, s.corners, { halo: true });
  }
  private bolt(a: V3, b: V3, wide: number, seed: number, age = 0): void {
    const s = this.strokes.clear();
    s.bolt(a, b, wide, BOLT.edge, seed, age, 2, wide * 0.3);
    s.bolt(a, b, wide, BOLT.core, seed, age, 2);
    this.ink.light(s.data, s.corners);
  }

  private list(): Cut[] {
    const ink = this.ink, props = this.props;
    const big: Seas = { wave: [[0.2, 0.98, 74, 15], [-0.55, 0.83, 29, 3.6], [0.85, 0.5, 13, 1.1]], pace: 1.25, peak: 0.85 };
    const floats = (s: Seas, t: number, x: number, z: number, yaw: number, size = 1): BoatPose => {
      const l = lies(s, t, x, z, yaw, 1.7 * size, 0.7 * size);
      return { at: [x, l.y - 0.02, z], yaw, pitch: l.pitch, roll: l.roll, size };
    };
    const lit = (b: BoatPose, reach: number): { ember: Look['ember'] } => ({ ember: { at: lampOf(b, props), reach, colour: [1.25, 0.72, 0.34] } });
    const shake = (t: number, k: number): V3 => [wander(t * 14, 1) * k, wander(t * 15, 2) * k, wander(t * 13, 3) * k];
    const nudge = (e: Eye, d: V3): Eye => ({ ...e, eye: [e.eye[0] + d[0], e.eye[1] + d[1], e.eye[2] + d[2]], at: [e.at[0] + d[0] * 0.4, e.at[1] + d[1] * 0.4, e.at[2]] });
    const strike = (s: number, cut = 0.4, x = 0, y = 0): Page['impact'] => (s < 0.09 ? { cut, a: STORM.ink, b: STORM.white, x, y } : null);

    /** The eye aboard her, or beside her in her own frame: where, what it looks at. It rides as she does. */
    const beside = (b: BoatPose, e: V3, a: V3, fov: number, roll: number, k: number, t: number): Eye => {
      const m = boatM(b);
      return nudge({ eye: ofBoat(m, e), at: ofBoat(m, a), fov, roll, near: 0.08 }, shake(t, k));
    };
    const white: V3 = STORM.white;

    return [
      { t: 0, name: 'the sail cracks full', draw: (u, s, t) => {
        const calm: Seas = { ...big, wave: [[0.2, 0.98, 74, 9], [-0.55, 0.83, 29, 0.9], [0.85, 0.5, 13, 0.25]] }, b: BoatPose = { ...floats(calm, t, 0, 0, 0.4), fill: 0.2 + 1.55 * easeOut(s / 0.13, 3) };
        ink.begin(beside(b, [2.5 - u * 0.3, 1.0, 3.6], [-0.1, 1.7, 0.3], 62, -17 + u * 5, 0.05, t), this.lookOf(lit(b, 5)), t);
        drawBoat(ink, props, b, t);
        ink.sea({ ...STORM.sea, ...seaTold(calm) });
        this.skyOf(0.45 * (1 - u), 2.6, 0.5);
        this.lamp(lampOf(b, props), 0.6);
        return { rain: { k: 0.8, slant: 0.55, size: 0.7 }, speed: { k: 0.55 * (1 - u), x: 0.05, y: 0.1, near: 0.85 }, impact: strike(s, 0.32, 0.05, 0.1), pen: 2.6 };
      } },
      { t: 0.6, name: 'the bow leaves the water', draw: (u, s, t) => {
        const seas: Seas = { ...big, wave: [[0.2, 0.98, 74, 5], [-0.55, 0.83, 29, 2], [0.85, 0.5, 13, 0.8]], hill: [-5, 0, 13, 13], hillWay: [1, 0, 70] };
        const b: BoatPose = { at: [-1.6 + u * 4.4, 12.7 + 1.7 * Math.sin(u * 2.6 + 0.3), 0], yaw: Math.PI / 2 + 0.25, pitch: -0.7 + u * 0.5, roll: 0.3, fill: 1.4, size: 2.3 };
        ink.begin(nudge({ eye: [6.2 + u * 1.8, 8.4, 5.6], at: [0.6 + u * 3.4, 13.3, -0.4], fov: 74, roll: 15 - u * 6 }, shake(t, 0.05)), this.lookOf(lit(b, 5)), t);
        drawBoat(ink, props, b, t);
        ink.sea({ ...STORM.sea, ...seaTold(seas) });
        this.spray([b.at[0] - 3.4, b.at[1] - 2.3, 0.4], [-0.2, 0.65, 0.35], s * 0.6 + 0.1, 200, 0.22, 3);
        this.skyOf(0.4, -0.75, 0.5);
        this.lamp(lampOf(b, props), 0.8);
        return { rain: { k: 0.8, slant: -0.6, size: 0.8 }, speed: { k: 0.55, x: 0, y: 0.1, near: 0.95 }, pen: 2.4 };
      } },
      { t: 1.4, name: 'a speck on a hillside', draw: (u, s, t) => {
        const seas: Seas = { wave: [[0.2, 0.98, 150, 27], [-0.55, 0.83, 52, 5], [0.85, 0.5, 21, 1.4]], pace: 1.1, peak: 0.8, hill: [0, -26, 60, 44], hillWay: [0.1, 0.99, 190] }, b = floats(seas, t, 6, -2 + u * 5, 2.9, 1.25);
        ink.begin({ eye: [44 - u * 9, 112 - u * 10, 78], at: [4, 18, -8], fov: 54, roll: -12 + u * 8, far: 3000 }, this.lookOf(lit(b, 17)), t);
        drawBoat(ink, props, b, t);
        ink.sea({ ...STORM.sea, ...seaTold(seas), uHull: [b.at[0], b.at[2], b.yaw, 1] });
        this.skyOf(0, 0, 0.5);
        this.lamp(lampOf(b, props), 3.4);
        return { rain: { k: 0.55, slant: 0.35, size: 1.5 } };
      } },
      { t: 2.7, name: 'lightning draws the sky', draw: (u, s, t) => {
        const seas: Seas = { ...big, wave: [[0.2, 0.98, 74, 7], [-0.55, 0.83, 29, 2.2], [0.85, 0.5, 13, 0.8]] }, b = floats(seas, t, 0, 0, 0.9), on = s < 0.7 ? 1 : 0, fl = on * (1 - smooth(0.2, 0.7, s) * 0.6);
        ink.begin(nudge({ eye: [-6, b.at[1] + 1.6, 13], at: [3, b.at[1] + 11, -20], fov: 80, roll: 6 }, shake(t, 0.12 * on)), this.lookOf({ ...lit(b, 8), lit: mix3(STORM.look.lit, [1.5, 1.5, 1.7], fl), rim: hue('#ffffff') }), t);
        // (The arms again, for as long as the light lasts.)
        if (on) [[-34, -60, 60, 0, 0.4], [44, -74, 74, 1, 2.9], [90, -120, 90, 3, 3.2], [-88, -110, 84, 2, 0]].forEach(([x, z, h, k, a], i) => ink.things([[props.arms[k!]!, pose(x!, -h! * 0.12, z!, a!, 0, 0.05 * Math.sin(t * 3 + i), h!)]], { inkAdd: i * 100, tint: STORM.ink, tintK: 0.75 }));
        drawBoat(ink, props, b, t);
        ink.sea({ ...STORM.sea, ...seaTold(seas) });
        this.skyOf(fl * 0.3, 0.25, 0.46);
        if (on) this.bolt([60, 470, -300], [-40, 4, -240], 15, 4 + Math.floor(s * 5), smooth(0.35, 0.7, s));
        this.lamp(lampOf(b, props), 1);
        return { rain: { k: 0.75, slant: 0.4, size: 1 }, impact: s < 0.17 ? { cut: 0.3, a: s < 0.085 ? white : STORM.ink, b: s < 0.085 ? STORM.ink : white, x: 0.15, y: 0.5 } : null };
      } },
      { t: 3.6, name: 'something under her', draw: (u, s, t) => {
        const seas: Seas = { wave: [[0.2, 0.98, 60, 3], [-0.55, 0.83, 24, 1.2], [0.85, 0.5, 11, 0.5]], pace: 0.9, peak: 0.7 }, b = floats(seas, t, 0, 0, 0.5);
        ink.begin({ eye: [6, 58 + u * 5, 18], at: [0, 0, -1], fov: 58, roll: 20 - u * 6 }, this.lookOf(lit(b, 9)), t);
        drawBoat(ink, props, b, t);
        ink.sea({ ...STORM.sea, ...seaTold(seas), uSeaK: [0, 0.6, 0.6, 0.2], uBeast: [-34 + u * 62, -16 + u * 26, 1.17, 118], uBeastC: hue('#02040c'), uHull: [b.at[0], b.at[2], b.yaw, 0.8] });
        this.lamp(lampOf(b, props), 1.8);
        return { rain: { k: 0.3, slant: 0.1, size: 1.4 } };
      } },
      { t: 4.7, name: 'the eye in the wave', draw: (u, s, t) => {
        const open = easeOut((s - 0.3) / 0.3, 3) * (1 - 0.1 * smooth(0.65, 0.8, s)), w: Wall = { at: [0, -4, -58], yaw: 0, tall: 74, long: 165, fall: 0.3, curl: 0.62 + 0.1 * u, seed: 2.2, foam: 0.75, eye: { u: 0.075, v: 0.4, r: 17.5, open, look: [lerp(0.45, -0.42, smooth(0.68, 0.88, s)), lerp(0.1, -0.5, smooth(0.68, 0.88, s))], beast: smooth(0.1, 0.6, s) } };
        const seas: Seas = { wave: [[0.1, 1, 40, 2.4], [-0.55, 0.83, 21, 1], [0.85, 0.5, 9, 0.4]], pace: 1, peak: 0.8 }, x = -15.5 + u, z = 13, f = onWall(w, profile(w.curl), x, z), b: BoatPose = { at: [x, f.y - 0.1, z], yaw: 2.35, pitch: -f.pitch * 0.7 - 0.12, roll: 0.2, size: 1.7, up: true };
        ink.begin(nudge({ eye: [-27 + u * 3, 6.5, 41 - u * 5], at: [2, 25.5, -40], fov: 62, roll: -5 + u * 2 }, shake(t, 0.1 * open)), this.lookOf({ ...lit(b, 9), sun: [-0.42, 0.6, 0.68], airFrom: 200 }), t);
        drawBoat(ink, props, b, t);
        this.wall(w, t);
        ink.sea({ ...STORM.sea, ...seaTold(seas) });
        this.skyOf(0.55, -0.4, 0.62);
        this.lamp(lampOf(b, props), 1.5);
        return { rain: { k: 0.5, slant: 0.4, size: 1 }, speed: { k: s > 0.3 && s < 0.62 ? 0.6 : 0, x: 0.13, y: -0.02, near: 0.9 }, impact: s > 0.4 && s < 0.48 ? { cut: 0.42, a: STORM.ink, b: STORM.hot, x: 0.13, y: 0 } : null };
      } },
      { t: 6.7, name: 'an arm comes down', draw: (u, s, t) => {
        // From the water behind her: it stands over the whole picture, leans, and comes down on them (and on us), its cups lit by her lantern.
        const seas: Seas = { ...big, wave: [[0.2, 0.98, 74, 5], [-0.55, 0.83, 29, 1.6], [0.85, 0.5, 13, 0.6]] }, b: BoatPose = { ...floats(seas, t, 0, 0, 0.35), up: true }, y = b.at[1], down = easeIn(s / 0.66, 2.4);
        ink.begin(nudge({ eye: [2.1, y + 0.75, 6.4], at: [-0.3, y + 5.2 - 1.6 * down, -4], fov: 84, roll: 8 - 14 * u }, shake(t, 0.04 + 0.3 * down)), this.lookOf(lit(b, 19)), t);
        ink.things([[props.arms[3]!, pose(-0.6, y - 9, -11, -1.42 + 0.14 * u, 0, lerp(0.34, -0.5, down), 38)]], {});
        ink.things([[props.arms[1]!, pose(-24, y - 8, -34, -0.4, 0, 0.12, 46)], [props.arms[2]!, pose(25, y - 8, -40, 3.4, 0, 0.05 - 0.1 * u, 52)]], { inkAdd: 200, tint: STORM.ink, tintK: 0.55 });
        drawBoat(ink, props, b, t);
        ink.sea({ ...STORM.sea, ...seaTold(seas), uSeaK: [0, 0.7, 0.7, 0.3], uEmber: [...lampOf(b, props), 6] });
        this.skyOf(0.95 - 0.5 * u, 0, 0.62);
        this.lamp(lampOf(b, props), 1);
        return { rain: { k: 0.7, slant: 0.35, size: 0.9 }, speed: { k: 0.25 + 0.75 * down, x: -0.02, y: 0.3, near: 0.8 }, impact: strike(s, 0.4, 0, 0.3), pen: 2.6 };
      } },
      { t: 7.4, name: 'the mast goes', draw: (u, s, t) => {
        const seas: Seas = { ...big, wave: [[0.2, 0.98, 74, 6], [-0.55, 0.83, 29, 2], [0.85, 0.5, 13, 0.8]] }, b: BoatPose = { ...floats(seas, t, 0, 0, 2.3), fall: easeIn((s - 0.06) / 0.6, 1.7), fill: 1.2 - s };
        ink.begin(beside({ ...b, fall: 0 }, [-2.9, 0.35, 3.5], [0.35, 1.35, 0.2], 72, 15, 0.09, t), this.lookOf(lit(b, 5)), t);
        ink.things([[props.arms[4]!, mulPose(boatM(b), [3.4 - s * 3.4, -5, -2.2], 0.5, -0.12 - s * 0.5, 12)]], {});
        drawBoat(ink, props, b, t);
        ink.sea({ ...STORM.sea, ...seaTold(seas) });
        this.skyOf(0.75, 0.6, 0.5);
        this.spray(ofBoat(boatM(b), [0, 1.5, 0.4]), [0.3, 0.4, 0], s, 70, 0.09, 14);
        return { rain: { k: 0.8, slant: 0.5, size: 0.8 }, impact: s < 0.09 ? { cut: 0.36, a: STORM.ink, b: STORM.hot, x: 0, y: 0.2 } : null, speed: { k: 0.5 * (1 - u), x: 0, y: 0.2, near: 0.8 }, pen: 2.6 };
      } },
      { t: 8.1, name: 'cups go by', draw: (u, s, t) => {
        const b: BoatPose = { ...floats(big, t, 0, 0, 0.9), fall: 1 };
        ink.begin(beside(b, [1.1, 0.75, -2.5], [0.1, 0.95, 1.2], 62, -9, 0.06, t), this.lookOf(lit(b, 6)), t);
        ink.things([[props.arms[5]!, mulPose(boatM(b), [-3.4 + u * 1.6, -3.5, 3.1], 0.35, -0.75 + u * 0.12, 13)]], {});
        drawBoat(ink, props, { ...b, up: true }, t);
        ink.sea({ ...STORM.sea, ...seaTold(big) });
        this.skyOf(0.3, 0.9, 0.5);
        return { rain: { k: 0.9, slant: 0.6, size: 0.55 }, speed: { k: 0.35, near: 1 }, pen: 2.8 };
      } },
      { t: 8.55, name: 'its eye, close', draw: (u, _s, t) => {
        const w: Wall = { at: [0, -4, -58], yaw: 0, tall: 74, long: 165, fall: 0.3, curl: 0.05, seed: 2.2, foam: -3, eye: { u: 0, v: 0.45, r: 17.5, open: 1 - 0.35 * easeOut(u, 3), look: [-0.1, -0.35], beast: 1 } }, p = wallAt(w, profile(w.curl), 0, 0.45);
        ink.begin(nudge({ eye: [p[0] - 9, p[1] - 5, p[2] + 33 - u * 5], at: [p[0] + 1, p[1], p[2]], fov: 50, roll: 12 }, shake(t, 0.12)), this.lookOf({ sun: [-0.42, 0.6, 0.68], airFrom: 200 }), t);
        this.wall(w, t, 0, true);
        this.skyOf(0.5);
        return { rain: { k: 0.6, slant: 0.4, size: 1 }, speed: { k: 0.7, x: 0, y: 0, near: 1 } };
      } },
      { t: 8.95, name: 'thrown', draw: (u, _s, t) => {
        // Low on the water, looking up: the arm has gone through where she was, and she is in the air, her lantern's light drawn after her.
        const seas: Seas = { wave: [[-0.6, 0.8, 90, 5], [0.55, 0.83, 40, 1.6], [0.85, 0.5, 17, 0.6]], pace: 1.6, peak: 0.85 };
        const way = (k: number): V3 => [-9.5 + 17 * k, 0.4 + 15 * k - 7.6 * k * k, -3 + 3.5 * k], k = 0.36 + 0.42 * easeOut(u, 1.6), at = way(k);
        const b: BoatPose = { at, yaw: 1.2 + u * 0.5, pitch: -0.75 + u * 0.35, roll: 0.55 + u * 0.95, size: 1.75, fall: 1, up: true }, fire = this.held(b);
        ink.begin(nudge({ eye: [1.5, 1.3, 15.5], at: [0.6, 6.4, -2], fov: 66, roll: 14 - u * 8 }, shake(t, 0.16)), this.lookOf({ ...this.torch(b, 7) }), t);
        ink.things([[props.arms[0]!, pose(-15, -9, -13, 0.12, 0, lerp(0.05, -0.36, easeOut(u, 2)), 31)]], { tint: STORM.ink, tintK: 0.35 });
        drawBoat(ink, props, b, t);
        ink.sea({ ...STORM.sea, ...seaTold(seas), uSeaK: [0, 0.45, 0.6, 0.2] });
        this.spray([-8.5, 0.4, -2.6], [0.5, 1.15, 0.1], 0.2 + u * 0.34, 230, 0.62, 31, hue('#cfdcf6'));
        this.skyOf(0.9, 0.35, 0.5);
        const s = this.strokes.clear();
        for (let i = 0; i < 14; i++) {
          const p0 = way(lerp(0.02, k, i / 14)), p1 = way(lerp(0.02, k, (i + 1) / 14)), on = (j: number): V3 => (j ? [p1[0] + (fire[0] - at[0]) * ((i + 1) / 14), p1[1] + (fire[1] - at[1]) * ((i + 1) / 14), p1[2] + (fire[2] - at[2])] : [p0[0] + (fire[0] - at[0]) * (i / 14), p0[1] + (fire[1] - at[1]) * (i / 14), p0[2] + (fire[2] - at[2])]);
          s.line(on(0), on(1), 0.03 + 0.3 * (i / 14) ** 1.6, 0.03 + 0.3 * ((i + 1) / 14) ** 1.6, EMBER, 0.95);
        }
        ink.light(s.data, s.corners);
        this.lamp(fire, 1.5);
        return { rain: { k: 0.7, slant: -0.5, size: 1 }, speed: { k: 0.55 * (1 - u), x: 0.1, y: 0.15, near: 0.9 }, pen: 2.6 };
      } },
      { t: 9.4, name: 'the great wave', draw: (_u, s, t) => {
        // It stands up, and up, and up; is still, for one second; falls.
        const fall = clamp((s - 3.35) / 1.15), still = s > 2.3 && s < 3.35, rise = smooth(0, 2.35, s) * 0.86 + 0.14, at = s < 2.3 ? t : t - s + 2.3 + Math.max(0, s - 3.35) * 2, curl = smooth(0.8, 2.4, s) * 0.95 + easeIn(fall, 2) * 0.35;
        const w: Wall = { at: [0, -1.2, -128 + 66 * easeIn(fall, 2.2)], yaw: 0, tall: 106 * rise, long: 250, fall: 0.42, curl, seed: 0.9, foam: 0.3 + 0.5 * curl, eye: null }, prof = profile(curl);
        const x = 4, z = 14, f = onWall(w, prof, x, z), b: BoatPose = { at: [x, f.y - 0.12, z], yaw: 1.95, pitch: -0.05, roll: -f.pitch * 0.6, size: 1.45, fall: 1, up: true }, k = smooth(0, 3.2, s);
        ink.begin(nudge({ eye: [-4 + k * 2, 3.6, 45 - k * 3], at: [lerp(1, 0, k), lerp(12, 34, smooth(0.2, 2.2, s)), -40], fov: lerp(52, 74, k), roll: 3 - 3 * k }, shake(t, still ? 0 : 0.08 + fall * 0.5)), this.lookOf({ ...this.torch(b, 9), sun: [-0.35, 0.66, 0.66], airFrom: 190 }), at);
        drawBoat(ink, props, b, at);
        this.wall(w, at, smooth(1.4, 2.3, s));
        ink.sea({ ...STORM.sea, ...seaTold({ wave: [[0.1, 1, 34, 1.1], [-0.55, 0.83, 17, 0.5], [0.85, 0.5, 8, 0.2]], pace: 0.8, peak: 0.8 }), uSeaK: [0, 1, 1, 0.5], uHull: [b.at[0], b.at[2], b.yaw, 0.7] });
        this.skyOf(still ? 0.7 : 0.35, 0.3, 0.6);
        this.lamp(this.held(b), 1.5);
        return { rain: { k: still ? 0 : 0.6 * (1 - fall), slant: 0.4, size: 1.1 }, speed: { k: fall > 0 ? 0.8 * fall : 0, x: 0.05, y: -0.5, near: 0.4 }, fade: { k: smooth(0.62, 0.98, fall), colour: hue('#fffdf6') } };
      } },
    ];
  }
  /** Her lantern, once the mast is gone: held up by one of the two. */
  private held(b: BoatPose): V3 {
    return ofBoat(boatM(b), [0.22, 1.25, -0.3]);
  }
  private torch(b: BoatPose, reach: number): Pick<Look, 'ember'> {
    return { ember: { at: this.held(b), reach, colour: [1.25, 0.72, 0.34] } };
  }
}
/** A thing set in her frame: where, leaning along and across, so large. */
const mulPose = (m: M4, at: V3, turn: number, lean: number, size: number): M4 => mul(m, pose(at[0], at[1], at[2], turn, 0, lean, size));
