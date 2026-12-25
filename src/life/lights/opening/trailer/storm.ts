// Act 3 of the opening film (Slice 07): the storm, in cuts of 0.4 to 1.6 seconds, never the same size or angle twice, until one wave
// stands over her and everything is still. Owner: Slice.

import { clamp, easeIn, easeOut, hash, hue, lerp, mix3, pose, smooth, type Eye, type V3, wander } from '../../films/ink/maths';
import { lies, seaTold, type Seas } from '../../films/ink/sea';
import { claw } from '../../films/ink/shapes';
import { ball } from '../../films/ink/shapes';
import type { InkStage, Look, Many, Page } from '../../films/ink/stage';
import { Strokes } from '../../films/ink/strokes';
import { drawBoat, lampOf, type BoatPose } from './crew';
import { BOLT, EMBER, LAMP, STORM } from './looks';
import type { Props } from './trailer';

/** The great wave's section as it rises, and as it stands over her: how far out, how high; foot, face, lip. */
const RISE: readonly (readonly [number, number])[] = [[2.2, 0], [1.6, 0.03], [1.15, 0.1], [0.82, 0.22], [0.58, 0.38], [0.42, 0.56], [0.32, 0.74], [0.28, 0.89], [0.27, 0.98], [0.23, 1.0], [0.16, 0.98], [0.08, 0.93], [0, 0.86], [-0.1, 0.77]];
const CURL: readonly (readonly [number, number])[] = [[2.0, 0], [1.42, 0.015], [0.96, 0.07], [0.62, 0.19], [0.41, 0.36], [0.3, 0.55], [0.3, 0.73], [0.4, 0.88], [0.58, 0.975], [0.78, 0.985], [0.95, 0.92], [1.05, 0.82], [1.09, 0.72], [1.1, 0.64]];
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

export interface Cut {
  /** When it begins (seconds of the film). */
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
    while (i < this.cuts.length - 1 && t >= this.cuts[i + 1]!.t) i++;
    const c = this.cuts[i]!, end = this.cuts[i + 1]?.t ?? 32;
    return { ink: STORM.ink, inkDark: 0.95, pen: 2.1, inner: 120, outer: 900, paper: 0.09, ...c.draw(clamp((t - c.t) / (end - c.t)), t - c.t, t) };
  }

  private lookOf(o: Partial<Look> = {}): Look {
    return { ...STORM.look, sun: STORM.sun, ...o };
  }
  private skyOf(flash = 0, eyeAz = 0, eyeUp = 0.5, more: Record<string, number[] | V3[]> = {}): void {
    this.ink.sky({ ...STORM.sky, uStorm: [1, eyeAz, eyeUp, flash], ...more });
  }

  /** The great wave, its white claws, and the drops that hang about its lip. */
  private wall(w: Wall, t: number, dropsAll = 1): void {
    const prof = profile(w.curl), two = Math.floor(t * 12) / 12, e = w.eye;
    this.ink.wall(pose(w.at[0], w.at[1], w.at[2], w.yaw), {
      uProf: prof, uWall: [w.tall, w.long, w.fall, w.seed],
      uWallC: [hue('#050916'), hue('#0c1a3c'), hue('#1c4374'), hue('#4f9dbb'), STORM.white], uWallK: [0.735, 1, 0.8, w.foam ?? 0.7],
      uEyeAt: e ? [e.u, e.v, e.r, e.open] : [0, 0, 0, 0], uEyeK: e ? [e.look?.[0] ?? 0, e.look?.[1] ?? 0, e.glow ?? 1, e.beast ?? 1] : [0, 0, 0, 0],
      uEyeC: [hue('#fff6b8'), hue('#ffc21f'), hue('#ff5a1a'), hue('#ff7a2a')],
    });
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
      d.set([p[0] + Math.cos(a) * far * 0.8 + Math.sin(w.yaw) * far * 0.7, p[1] - far * (0.15 + 1.05 * hash(i, 24)) + 0.4 * Math.sin(two * 2 + i), p[2] + Math.sin(a) * far * 0.6 + Math.cos(w.yaw) * far * 0.8, w.tall * (0.0035 + 0.013 * hash(i, 25) ** 3), 0, 0, 0, 1, 0, 8 + (i % 5), 0, 0], i * 12);
    }
    this.ink.place(this.drops, d, m, true);
    this.ink.crowd(this.drops, { ...told, uManyInk: 0.8 });
  }
  /** White water flung up from a point: gobs of it, thrown and falling. */
  private spray(at: V3, way: V3, s: number, n: number, size: number, seed: number): void {
    const d = new Float32Array(n * 12), k = Math.floor(s * 12) / 12 + 0.04;
    for (let i = 0; i < n; i++) {
      const sp = 0.4 + 1.1 * hash(i, seed), x = (hash(i, seed + 1) - 0.5) * 1.4, y = 0.5 + 0.9 * hash(i, seed + 2), z = (hash(i, seed + 3) - 0.5) * 1.4;
      const v: V3 = [(way[0] + x) * sp, (way[1] + y) * sp, (way[2] + z) * sp], l = Math.hypot(...way) || 1;
      d.set([at[0] + v[0] * k * 9, at[1] + v[1] * k * 9 - 6 * k * k * 2.2, at[2] + v[2] * k * 9, size * (0.25 + 1.2 * hash(i, seed + 4) ** 3) * Math.max(0.15, 1 - k * 0.7) * Math.min(1, l), 0, 0, 0, 1, 0, 8 + (i % 5), 0, 0], i * 12);
    }
    this.ink.place(this.drops, d, n, true);
    this.ink.crowd(this.drops, { uManyC: STORM.white, uManyShade: hue('#6f8fc4'), uManyInk: 1 });
  }
  private lamp(p: V3, r: number, k = 1): void {
    const s = this.strokes.clear();
    s.halo(p, r, mix3(EMBER, LAMP, 0.4), k * 0.9, r * 0.1);
    this.ink.light(s.data, s.corners, { halo: true });
  }
  private bolt(a: V3, b: V3, wide: number, seed: number, age = 0): void {
    const s = this.strokes.clear();
    s.bolt(a, b, wide * 2.1, BOLT.edge, seed, age, 3);
    s.bolt(a, b, wide, BOLT.core, seed, age, 3);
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

    return [
      { t: 18, name: 'the sail cracks full', draw: (u, s, t) => {
        const b: BoatPose = { ...floats(big, t, 0, 0, 0.4), fill: 0.25 + 1.5 * easeOut(s / 0.12, 3) }, y = b.at[1];
        ink.begin(nudge({ eye: [3.1 + u * 0.3, y + 0.35, 4.1], at: [0.1, y + 1.75, 0.5], fov: 58, roll: -16 + u * 4 }, shake(t, 0.06)), this.lookOf(lit(b, 6)), t);
        drawBoat(ink, props, b, t);
        ink.sea({ ...STORM.sea, ...seaTold(big), uHull: [b.at[0], b.at[2], b.yaw, 1] });
        this.skyOf(0.5 * (1 - u), 3.6, 0.55);
        this.lamp(lampOf(b, props), 0.75);
        return { rain: { k: 0.8, slant: 0.55, size: 0.7 }, speed: { k: 0.55 * (1 - u), x: 0.1, y: 0.25, near: 0.75 }, impact: strike(s, 0.32, 0.1, 0.2) };
      } },
      { t: 18.7, name: 'a hand on a rope', draw: (u, s, t) => {
        const b = floats(big, t, 4, 0, 0.4), y = b.at[1];
        ink.begin(nudge({ eye: [4.75, y + 0.95, -1.7], at: [4.0, y + 0.72, -0.2], fov: 34, roll: 11, near: 0.05 }, shake(t, 0.025)), this.lookOf(lit(b, 5)), t);
        drawBoat(ink, props, b, t);
        ink.sea({ ...STORM.sea, ...seaTold(big) });
        this.skyOf(0.2, 0.3, 0.5);
        return { rain: { k: 0.9, slant: 0.6, size: 0.45 }, speed: { k: 0.25, near: 0.9 }, pen: 2.6 };
      } },
      { t: 19.3, name: 'the bow leaves the water', draw: (u, s, t) => {
        const x = -5 + u * 9, y = 9.2 + 4.2 * Math.sin(u * 2.4 + 0.35), b: BoatPose = { at: [x, y, 0], yaw: Math.PI / 2, pitch: -0.62 + u * 0.75, roll: 0.16, fill: 1.4 };
        const seas: Seas = { ...big, hill: [-9 + u * 3, 0, 17, 12], hillWay: [1, 0, 60] };
        ink.begin(nudge({ eye: [3 + u * 2, 4.6, 12.5 - u * 2], at: [-0.5 + u * 4, 9.6, 0], fov: 60, roll: 13 - u * 5 }, shake(t, 0.05)), this.lookOf(lit(b, 9)), t);
        drawBoat(ink, props, b, t);
        ink.sea({ ...STORM.sea, ...seaTold(seas) });
        this.spray([x - 1.2, y - 1, 0], [0.5, 0.7, 0.2], s * 0.9 + 0.1, 150, 0.34, 3);
        this.skyOf(0.35, 0, 0.42);
        this.lamp(lampOf(b, props), 1);
        return { rain: { k: 0.8, slant: -0.6, size: 0.8 }, speed: { k: 0.6, x: -0.1, y: 0.1, near: 0.85 } };
      } },
      { t: 20.2, name: 'a speck on a hillside', draw: (u, s, t) => {
        const seas: Seas = { wave: [[0.2, 0.98, 150, 27], [-0.55, 0.83, 52, 5], [0.85, 0.5, 21, 1.4]], pace: 1.1, peak: 0.8, hill: [0, -26, 60, 44], hillWay: [0.1, 0.99, 190] }, b = floats(seas, t, 6, -2 + u * 5, 2.9, 1.25);
        ink.begin({ eye: [44 - u * 9, 112 - u * 10, 78], at: [4, 18, -8], fov: 54, roll: -12 + u * 8, far: 3000 }, this.lookOf(lit(b, 17)), t);
        drawBoat(ink, props, b, t);
        ink.sea({ ...STORM.sea, ...seaTold(seas), uHull: [b.at[0], b.at[2], b.yaw, 1] });
        this.skyOf(0, 0, 0.5);
        this.lamp(lampOf(b, props), 3.4);
        return { rain: { k: 0.55, slant: 0.35, size: 1.5 } };
      } },
      { t: 21.5, name: 'lightning draws the sky', draw: (u, s, t) => {
        const b = floats(big, t, 0, 0, 0.9), on = s < 0.62 ? 1 : 0, fl = on * (1 - smooth(0.12, 0.62, s) * 0.65);
        ink.begin(nudge({ eye: [-7, b.at[1] + 1.5, 13], at: [2, b.at[1] + 13, -20], fov: 78, roll: 6 }, shake(t, 0.12 * on)), this.lookOf({ ...lit(b, 8), lit: mix3(STORM.look.lit, [1.5, 1.5, 1.7], fl), rim: hue('#ffffff') }), t);
        drawBoat(ink, props, b, t);
        ink.sea({ ...STORM.sea, ...seaTold(big) });
        this.skyOf(fl, 0.25, 0.46);
        if (on) this.bolt([70, 235, -330], [-10, 6, -260], 6.5, 4 + Math.floor(s * 8), smooth(0.3, 0.62, s));
        this.lamp(lampOf(b, props), 1);
        return { rain: { k: 0.75, slant: 0.4, size: 1 }, impact: s < 0.17 ? { cut: 0.3, a: s < 0.085 ? STORM.white : STORM.ink, b: s < 0.085 ? STORM.ink : STORM.white, x: 0.15, y: 0.5 } : null };
      } },
      { t: 22.5, name: 'something under her', draw: (u, s, t) => {
        const seas: Seas = { wave: [[0.2, 0.98, 60, 3], [-0.55, 0.83, 24, 1.2], [0.85, 0.5, 11, 0.5]], pace: 0.9, peak: 0.7 }, b = floats(seas, t, 0, 0, 0.5);
        ink.begin({ eye: [6, 42 + u * 4, 15], at: [0, 0, -1], fov: 52, roll: 20 - u * 6 }, this.lookOf(lit(b, 9)), t);
        drawBoat(ink, props, b, t);
        ink.sea({ ...STORM.sea, ...seaTold(seas), uSeaK: [0, 0.8, 0.5, 0.2], uBeast: [-34 + u * 62, -16 + u * 26, 1.17, 96], uBeastC: hue('#02040c'), uHull: [b.at[0], b.at[2], b.yaw, 0.8] });
        this.lamp(lampOf(b, props), 1.6);
        return { rain: { k: 0.3, slant: 0.1, size: 1.4 } };
      } },
      { t: 23.7, name: 'the eye in the wave', draw: (u, s, t) => {
        const open = easeOut((s - 0.28) / 0.3, 3) * (1 - 0.1 * smooth(0.6, 0.75, s)), w: Wall = { at: [0, -4, -58], yaw: 0, tall: 74, long: 165, fall: 0.3, curl: 0.62 + 0.12 * u, seed: 2.2, foam: 0.75, eye: { u: 0.075, v: 0.37, r: 17.5, open, look: [lerp(0.5, -0.45, smooth(0.62, 0.82, s)), lerp(0.1, -0.5, smooth(0.62, 0.82, s))], beast: smooth(0.1, 0.6, s) } };
        const seas: Seas = { wave: [[0.1, 1, 40, 4], [-0.55, 0.83, 21, 1.6], [0.85, 0.5, 9, 0.6]], pace: 1, peak: 0.8, hill: [0, -36, 34, 9], hillWay: [0, 1, 150] }, b: BoatPose = { ...floats(seas, t, -17, 9, 1.95, 1.5), roll: 0.24 };
        ink.begin(nudge({ eye: [-27 + u * 3, 5.5, 41 - u * 5], at: [2, 25.5, -40], fov: 62, roll: -5 + u * 2 }, shake(t, 0.1 * open)), this.lookOf({ ...lit(b, 13), sun: [-0.42, 0.6, 0.68], airFrom: 200 }), t);
        drawBoat(ink, props, b, t);
        this.wall(w, t);
        ink.sea({ ...STORM.sea, ...seaTold(seas), uHull: [b.at[0], b.at[2], b.yaw, 1] });
        this.skyOf(0.55, -0.4, 0.62);
        this.lamp(lampOf(b, props), 1.9);
        return { rain: { k: 0.5, slant: 0.4, size: 1 }, speed: { k: s > 0.28 && s < 0.6 ? 0.6 : 0, x: 0.13, y: -0.02, near: 0.9 }, impact: s > 0.4 && s < 0.48 ? { cut: 0.42, a: STORM.ink, b: STORM.hot, x: 0.13, y: 0 } : null };
      } },
      { t: 25.4, name: "a serpent's back", draw: (u, s, t) => {
        const b = floats(big, t, 10, 26, -0.6);
        ink.begin(nudge({ eye: [16, b.at[1] + 2.2, 38], at: [-6, 9, -10], fov: 56, roll: 9 }, shake(t, 0.06)), this.lookOf(lit(b, 9)), t);
        const m = props.serpent;
        if (m) {
          const n = 64, list: [typeof m, Float32Array][] = [];
          for (let i = 0; i < n; i++) {
            const k = i / n, x = -58 + 116 * k, a = k * 13 - t * 3.4, y = 3 + 11 * Math.sin(a), dy = Math.cos(a) * 11 * 13 / 116, r = 2.7 * Math.sin(Math.PI * clamp(0.1 + k * 0.86)) ** 0.5;
            list.push([m, pose(x, y, -16 + 5 * Math.sin(k * 7), Math.PI / 2, -Math.atan(dy), 0, [r, r, 3.1])]);
          }
          ink.things(list, { ink: 1 });
        }
        drawBoat(ink, props, b, t);
        ink.sea({ ...STORM.sea, ...seaTold(big) });
        this.spray([-14 + u * 22, 8, -14], [0, 1, 0.2], s * 0.7 + 0.1, 170, 1, 9);
        this.skyOf(0.45 * (1 - u), 0, 0.4);
        this.lamp(lampOf(b, props), 1);
        return { rain: { k: 0.8, slant: 0.5, size: 0.9 }, speed: { k: 0.35, near: 0.95 } };
      } },
      { t: 26.4, name: 'the two', draw: (u, s, t) => {
        const b = floats(big, t, 0, 0, 0.6), y = b.at[1];
        ink.begin(nudge({ eye: [1.3, y + 0.7, 2.1], at: [0.1, y + 0.72, -0.4], fov: 30, roll: -7, near: 0.05 }, shake(t, 0.03)), this.lookOf(lit(b, 5)), t);
        drawBoat(ink, props, { ...b, up: true }, t);
        ink.sea({ ...STORM.sea, ...seaTold(big) });
        this.skyOf(0.3, 2.8, 0.5);
        return { rain: { k: 0.9, slant: 0.6, size: 0.45 }, pen: 2.6 };
      } },
      { t: 26.9, name: 'the mast goes', draw: (u, s, t) => {
        const b: BoatPose = { ...floats(big, t, 0, 0, 2.3), fall: easeIn(s / 0.62, 1.7), fill: 1.2 - s }, y = b.at[1], hit = s < 0.3;
        ink.begin(nudge({ eye: [-3.4, y + 0.2, 4.6], at: [0.2, y + 1.7, 0], fov: 66, roll: 17 }, shake(t, 0.12)), this.lookOf({ ...lit(b, 7), ...(hit ? { lit: [1.5, 1.45, 1.6] as V3 } : {}) }), t);
        drawBoat(ink, props, b, t);
        ink.sea({ ...STORM.sea, ...seaTold(big) });
        this.skyOf(hit ? 0.9 : 0.2, 0.6, 0.5);
        if (hit) this.bolt([20, 60, -34], lampOf({ ...b, fall: 0 }, props), 0.9, 11 + Math.floor(s * 12), 0);
        this.spray(lampOf({ ...b, fall: 0 }, props), [0, 0.4, 0], s, 60, 0.12, 14);
        return { rain: { k: 0.8, slant: 0.5, size: 0.8 }, impact: s < 0.09 ? { cut: 0.36, a: STORM.ink, b: STORM.hot, x: 0, y: 0.35 } : null, speed: { k: 0.5 * (1 - u), x: 0, y: 0.3, near: 0.7 } };
      } },
      { t: 27.6, name: 'the great wave', draw: (_u, s, t) => {
        // It stands up, and up, and up (2.4 s); is still (1 s); falls (1 s).
        const rise = smooth(0, 2.4, s) * 0.88 + 0.12, still = s > 2.3 && s < 3.4, fall = clamp((s - 3.4) / 1), at = still ? 30 : s >= 3.4 ? 30 + (s - 3.4) * 2 : t, curl = clamp(smooth(1.1, 2.5, s) * 0.92 + easeIn(fall, 2) * 0.5, 0, 1.3);
        const w: Wall = { at: [0, -5, -62 + 30 * easeIn(fall, 2)], yaw: 0, tall: 104 * rise * (1 - 0.22 * easeIn(fall, 3)), long: 215, fall: 0.42, curl, seed: 0.9, foam: 0.35 + 0.5 * curl, eye: null };
        const seas: Seas = { wave: [[0.1, 1, 60, 2.6], [-0.55, 0.83, 24, 1.2], [0.85, 0.5, 10, 0.4]], pace: 0.8, peak: 0.7, hill: [0, -34, 26, 8 * rise], hillWay: [0, 1, 170] }, b: BoatPose = { ...floats(seas, at, 5, 13, 2.75, 1.25), fall: 1, up: true };
        const k = smooth(0, 3.4, s);
        ink.begin(nudge({ eye: [-5 + k * 2, 3.4, 46 - k * 5], at: [lerp(2, 0, k), lerp(12, 35, smooth(0.2, 2.3, s)), -30], fov: lerp(54, 73, k), roll: 3 - 3 * k }, shake(t, still ? 0 : 0.08 + fall * 0.5)), this.lookOf({ ember: { at: [b.at[0] + 0.3, b.at[1] + 1.1, b.at[2] + 0.6], reach: 15, colour: [1.25, 0.72, 0.34] }, sun: [-0.35, 0.66, 0.66], airFrom: 160 }), at);
        drawBoat(ink, props, b, at);
        this.wall(w, at, smooth(1.4, 2.4, s));
        ink.sea({ ...STORM.sea, ...seaTold(seas), uHull: [b.at[0], b.at[2], b.yaw, 0.6] });
        this.skyOf(still ? 0.75 : 0.3, 0.3, 0.6);
        this.lamp([b.at[0] + 0.3, b.at[1] + 1.1, b.at[2] + 0.6], 2.1);
        return { rain: { k: still ? 0 : 0.6 * (1 - fall), slant: 0.4, size: 1.1 }, speed: { k: fall > 0 ? 0.8 * fall : 0, x: 0.05, y: -0.5, near: 0.4 }, fade: { k: smooth(0.62, 0.98, fall), colour: hue('#fffdf6') } };
      } },
    ];
  }
}
