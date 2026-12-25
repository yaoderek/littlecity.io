// The opening film's one world, drawn (Slice 09): the night, the storm and the wave are the same sea under the same sky, as ./way.ts
// says they stand at each moment. Nothing is cut: what changes, changes from what it was. Owner: Slice.

import { clamp, easeIn, easeOut, hash, hue, lerp, mix3, pose, smooth, unit, type Eye, type M4, type V3 } from '../../films/ink/maths';
import { seaTold } from '../../films/ink/sea';
import { ball } from '../../films/ink/shapes';
import type { InkStage, Look, Many, Page, Thing } from '../../films/ink/stage';
import { Strokes } from '../../films/ink/strokes';
import { Water } from '../../films/ink/water';
import { Puffs } from './clouds';
import { boatM, drawBoat, lampOf, ofBoat, type BoatPose } from './crew';
import { BOLT, EMBER, LAMP, STORM } from './looks';
import type { SetOut } from './sets.worker';
import type { Props } from './trailer';
import { AT, beast, boat, eyeAt, limbs, lived, seas, track, wall } from './way';

/** The tower: where it stands, how large. Its lamp, over the sea. */
const TOWER: { at: V3; size: number; turn: number } = { at: [-330, -14, -1500], size: 13.5, turn: 0.42 };
export const TOP: V3 = [-330 + 9, 679, -1500 + 3];
const TO_HER = Math.atan2(-TOP[0], -TOP[2]);
/** It has four beams, a quarter turn apart; one pass to the next is this long. Half a beam's angle. */
const APART = 3.6, HALF = 0.125;
const PALE = hue('#ffe9b0');

/** Where the nearest beam points, off her (radians), at `t`; it slows and stops on what it finds. */
export function beamOff(t: number): number {
  const last = AT.pass[2], w = Math.PI / 2 / APART;
  let a = (t - AT.pass[0]) * w;
  if (t > last - 0.5) a = (last - 0.5 - AT.pass[0]) * w + 0.5 * w * easeOut((t - last + 0.5) / 0.9, 2) * 1.0;
  a = ((((a + Math.PI / 4) % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2)) - Math.PI / 4;
  return a;
}
/** How strong the great lamp burns. */
export function burns(t: number): number {
  // (Twice it sinks and catches; the third time it does not. Never more than three changes of light in a second.)
  const say: readonly (readonly [number, number])[] = [[AT.falter, 1], [12.47, 0.3], [12.62, 0.92], [12.78, 0.18], [12.9, 0.5], [AT.out, 0]];
  if (t <= AT.falter) return smooth(AT.lit[0], AT.lit[1], t);
  for (let i = 1; i < say.length; i++) if (t < say[i]![0]) return lerp(say[i - 1]![1], say[i]![1], (t - say[i - 1]![0]) / (say[i]![0] - say[i - 1]![0]));
  return 0;
}
/** The lightning: 1 as it strikes to 0. */
const struck = (t: number): number => (t < AT.bolt || t > AT.bolt + 0.75 ? 0 : 1 - 0.75 * smooth(AT.bolt + 0.15, AT.bolt + 0.75, t));

/** The game's own eye on the beach, in her frame (./trailer.ts `landing`): what the film's eye comes to under the foam. */
export interface Landing { off: V3; way: V3; fov: number; pitch: number; roll: number }
/** ... where there is none (the film alone on a page). */
const NOWHERE: Landing = { off: [-8.5, 3.4, 1.5], way: unit([8.5, -1.6, -1.2]), fov: 40, pitch: 0, roll: 0.3 };

const SUN = unit(TOP), BEHIND = unit([-0.25, 0.62, -0.74]), BEFORE = unit([-0.42, 0.6, 0.68]);
const mixAll = (a: readonly V3[], b: readonly V3[], k: number): V3[] => a.map((x, i) => mix3(x, b[i]!, k));

export class World {
  /** Seconds the sea has rocked her while the film's clock waited: the water never stops. */
  rock = 0;
  private tower: [Thing, M4][] = [];
  /** Its outline, for the morning (./morning.ts). */
  outline: SetOut['outline'] | null = null;
  private readonly mist: Many;
  private readonly strokes = new Strokes();
  private readonly water: Water;

  constructor(private readonly ink: InkStage, private readonly props: Props) {
    this.water = new Water(ink);
    const b = ball(2), p = new Puffs();
    // Mist in long banks at the tower's foot and about its shoulders; its head stands clear of them.
    for (let i = 0; i < 150; i++) {
      const band = i % 3, a = hash(i, 1) * 2 - 1, y = [0, 150, 300][band]! + 26 * hash(i, 2), wide = [900, 420, 260][band]!;
      p.add(TOP[0] + a * wide, y, TOP[2] + 150 + 240 * hash(i, 3), [80, 52, 34][band]! * (0.6 + 0.8 * hash(i, 4)), 0.34, i);
    }
    this.mist = ink.many(b.position, null, 8);
    ink.place(this.mist, new Float32Array(p.out), p.count);
  }
  take(o: SetOut): void {
    this.outline = o.outline;
    this.tower = o.parts.map((p) => [this.ink.thing(p.packed), new Float32Array(pose(...TOWER.at, TOWER.turn, 0, 0, TOWER.size))] as [Thing, M4]).map(([t, m], i) => {
      const at = o.parts[i]!.at, q = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) q[c * 4 + r] = m[r]! * at[c * 4]! + m[4 + r]! * at[c * 4 + 1]! + m[8 + r]! * at[c * 4 + 2]! + m[12 + r]! * at[c * 4 + 3]!;
      return [t, q];
    });
  }
  get has(): boolean {
    return this.tower.length > 0;
  }

  /** Where her light stands on the picture just drawn (-1 to 1 each way), and how far off. */
  light: { x: number; y: number; far: number } = { x: 0, y: 0, far: 10 };

  draw(t: number, landing: Landing | null = null): Page {
    const ink = this.ink, props = this.props, rock = this.rock, T = lived(t) + rock, sea = seas(t, rock), w = wall(t), b = boat(t, rock, sea, w), lamp = lampOf(b, props);
    const eye = this.toLanding(t, b, eyeAt(t, lamp, ink.aspect, rock, sea), landing), far = Math.hypot(lamp[0] - eye.eye[0], lamp[1] - eye.eye[1], lamp[2] - eye.eye[2]);
    // The great lamp; and how far the night has gone over to the storm.
    const off = beamOff(t), on = burns(t), face = Math.exp(-((off / (HALF * 1.25)) ** 2)) * on, near = Math.exp(-((off / (HALF * 3)) ** 2)) * on;
    const m = smooth(AT.out + 0.6, AT.sail + 0.5, t), fl = struck(t), front = smooth(AT.eye - 0.9, AT.eye + 0.1, t), dawn = smooth(AT.falls + 0.5, AT.white + 0.4, t);
    const caught = smooth(AT.lantern, AT.lantern + 0.5, t) * (t < AT.lantern + 0.25 && hash(Math.floor(t * 12), 9) > 0.6 ? 0.4 : 1);
    const dark = hue('#04070f'), lit = hue('#2c6f78'), S = STORM.look, tint = 0.3;
    const reach = lerp(3.8, 7.5, smooth(4, 12, far)) + 8 * smooth(40, 85, far);
    const look: Look = {
      sun: unit(mix3(mix3(SUN, BEHIND, m), BEFORE, front)), lit: mix3(mix3([0.11, 0.14, 0.24], S.lit, m), [1.5, 1.5, 1.7], fl), shade: mix3(mix3([0.055, 0.07, 0.14], [0.1, 0.1, 0.17], face), S.shade, m), deep: mix3([0.03, 0.04, 0.09], S.deep, m), rim: mix3(hue('#22304a'), S.rim, m), rimK: [lerp(0.5, 0.9, m), lerp(0.74, 0.7, m), 0],
      airA: mix3(mix3(dark, mix3(lit, PALE, 0.22), face), hue('#141d38'), m), airB: mix3(mix3(hue('#03050b'), hue('#123a4c'), face), hue('#0a1122'), m), airC: mix3(mix3(dark, hue('#3b7f84'), face), hue('#141e3a'), m),
      airFrom: lerp(lerp(46, 60, m), 190, front), airOver: lerp(lerp(300, 190, face), 420, m), airLow: lerp(0.55, 0.3, m),
      ember: { at: lamp, reach: reach * caught + 0.01, colour: [1.3, 0.77, 0.36] },
      beam: on > 0 ? { at: TOP, yaw: TO_HER + off, half: HALF, colour: [1.35, 1.2, 0.86], k: on } : null,
    };
    const lens = ink.begin(eye, look, T), arms = limbs(t), hull = boatM(b);
    const draw = (): void => arms.forEach((l, i) => ink.things([[props.arms[l.look]!, l.aboard ? this.aboard(hull, l.at, l.yaw, l.lean, l.tall) : pose(l.at[0], l.at[1], l.at[2], l.yaw, 0, l.lean, l.tall)]], { inkAdd: 100 * i, flesh: m, tint: STORM.ink, tintK: tint * m + 0.35 * fl }));
    if (on > 0 && near > 0.02) ink.shadows([0, 30, -45], 150, () => (draw(), drawBoat(ink, props, b, T)));
    // (Behind the wave, and from right overhead, the tower is not seen.)
    if (!w || w.tall < 30) ink.things(this.tower, { glow: PALE, glowK: 0.9 * on, ink: 0 });
    draw();
    drawBoat(ink, props, b, T, { glowK: caught });
    if (w) this.water.wall(w, T, smooth(AT.eye - 0.4, AT.eye + 0.2, t));
    const under = beast(t), wet = smooth(AT.sail - 0.4, AT.sail + 0.6, t) * smooth(8, 16, far) * (t > AT.thrown && t < AT.lands ? 0 : 0.8);
    const N = [hue('#02040a'), hue('#050a16'), mix3(hue('#0b1626'), hue('#34777c'), near), hue('#cfe0e0')];
    ink.sea({ uSeaC: mixAll(N, STORM.sea.uSeaC, m), uSeaK: [on, lerp(0, track([[AT.speck, 1], [AT.under, 0.55], [AT.lands, 0.55], [AT.still, 1]], t), m) * smooth(15.1, 15.7, t), lerp(0.5, 0.85, m), lerp(0.2, 0.5, m)], uGlint: PALE, ...seaTold(sea), uHull: [b.at[0], b.at[2], b.yaw, wet], uBeast: under, uBeastC: hue('#02040c') });
    if (!w || w.tall < 30) ink.puffs(this.mist, { uCloudLit: mix3(mix3(hue('#0b1322'), hue('#b9c3a8'), near), hue('#22305a'), m), uCloudMid: mix3(mix3(hue('#080e1b'), hue('#6f8a8a'), near), hue('#17213f'), m), uCloudShade: mix3(mix3(hue('#060a14'), hue('#36505c'), near), hue('#0e152b'), m), uCloudDeep: hue('#04070f'), uCloudK: [60, 200, 1, 0], uDrift: [t * 2, 0, 0] });
    this.sprays(t, b);
    // One sky: the storm's cloud opens at the dead lamp, and turns about it to the end.
    const d: V3 = [TOP[0] - eye.eye[0], TOP[1] - eye.eye[1], TOP[2] - eye.eye[2]], az = Math.atan2(d[0], -d[2]), rise = d[1] / Math.hypot(...d);
    const flash = Math.max(fl * 0.6, track([[AT.wind, 0], [AT.sail, 0.35], [AT.speck, 0.1], [AT.bolt + 0.8, 0.1], [AT.eye, 0.5], [AT.arm, 0.75], [AT.blow, 0.6], [AT.look, 0.4], [AT.thrown, 0.7], [AT.rises, 0.35], [AT.still, 0.65], [AT.white, 0.4]], t));
    const night = [mix3(hue('#0a1220'), hue('#4c9090'), face), mix3(hue('#070d1a'), hue('#256873'), face), mix3(hue('#050914'), hue('#123f52'), face), mix3(hue('#04070f'), hue('#0a2236'), face), hue('#03050b')];
    ink.sky({
      ...STORM.sky, uSky: mixAll(night, STORM.sky.uSky, m), uSkyAt: [0.07, 0.22, 0.5, 1], uStars: [...mix3(hue('#8fa3b8'), hue('#3f8088'), face), 0.16], uStorm: [smooth(AT.out + 0.35, AT.sail + 1, t), az, rise, flash], uFarSea: mix3(hue('#060b16'), STORM.sky.uFarSea, m),
      uGlow: [az, rise, lerp(0.26, 0.8, face), (0.22 + 0.5 * face) * on], uGlowC: mix3(hue('#5b8f8a'), hue('#ffd67a'), 0.2 + 0.8 * face), uGlowO: mix3(hue('#1b4a58'), hue('#2f8088'), face),
    });
    // The beams, over it all; the lightning; the great lamp, and hers.
    const s = this.strokes.clear();
    if (on > 0) for (let i = 0; i < 4; i++) {
      const a = TO_HER + off + (i * Math.PI) / 2, len = 2600, end: V3 = [TOP[0] + Math.sin(a) * len, TOP[1] - 0.17 * len, TOP[2] + Math.cos(a) * len], k = Math.exp(-(((i === 0 ? off : 1) / 0.2) ** 2));
      s.line(TOP, end, 7, 300, PALE, 0.42 * on * (1 - 0.75 * k), 0.02, 1);
    }
    ink.light(s.data, s.corners, { kind: 1 });
    if (fl > 0) this.bolt([b.at[0] + 50, 470, -300], [b.at[0] - 46, 4, -240], 15, 4 + Math.floor((t - AT.bolt) * 5), smooth(0.35, 0.75, t - AT.bolt));
    s.clear();
    if (on > 0) s.halo(TOP, lerp(46, 190, face) * (0.97 + 0.03 * Math.sin(t * 9)), PALE, on, 60);
    if (caught > 0) s.halo(lamp, Math.max(0.62, far * 0.04) * caught, mix3(EMBER, LAMP, 0.35), 0.95 * caught, 0.2);
    ink.light(s.data, s.corners, { halo: true });
    this.seen(lens.vp, lamp, far);
    const fall = clamp((t - AT.falls) / (AT.white - AT.falls));
    return {
      ink: mix3(hue('#010208'), STORM.ink, m), pen: lerp(1.8, lerp(2.6, 2.1, smooth(4, 14, far)), m), inner: lerp(140, 120, m), outer: lerp(2200, 900, m), paper: lerp(0.06, 0.09, m), inkDark: 0.96,
      rain: { k: track([[AT.wind, 0], [AT.sail, 0.8], [AT.bow, 0.8], [AT.speck, 0.5], [AT.bolt, 0.75], [AT.under, 0.3], [AT.eye, 0.5], [AT.blow, 0.8], [AT.lands, 0.6], [AT.still - 0.3, 0.3], [AT.still, 0]], t), slant: 0.42, size: 0.95 },
      speed: { k: Math.max(0, track([[AT.sail - 0.05, 0], [AT.sail + 0.1, 0.5], [AT.sail + 0.8, 0], [AT.bow - 0.2, 0], [AT.bow, 0.45], [AT.bow + 0.7, 0], [AT.arm, 0], [AT.blow, 0.9], [AT.blow + 0.5, 0], [AT.look - 0.2, 0], [AT.look, 0.4], [AT.look + 0.35, 0], [AT.thrown, 0.5], [AT.lands, 0], [AT.falls, 0], [AT.white, 0.7]], t)), x: 0, y: 0.1, near: 0.85 },
      impact: t >= AT.bolt && t < AT.bolt + 0.17 ? { cut: 0.3, a: t < AT.bolt + 0.085 ? STORM.white : STORM.ink, b: t < AT.bolt + 0.085 ? STORM.ink : STORM.white, x: -0.1, y: 0.4 } : null,
      fade: { k: 1 - smooth(0.1, 0.8, t), colour: hue('#010208') },
      foam: t > AT.falls + 0.3 ? { close: easeIn((t - AT.falls - 0.3) / (AT.white - AT.falls - 0.3), 1.4), day: 0.15 * dawn, glow: { x: this.light.x, y: this.light.y, r: lerp(0.16, 0.5, fall), k: 1 } } : undefined,
    };
  }

  /** She in the foam, with nothing else: thrown about in it, dark, her lantern alight, and coming to lie as she lies on the sand (`settled` 0 to 1). */
  tumble(t: number, landing: Landing | null, settled: number): Page {
    const ink = this.ink, l = landing ?? NOWHERE, T = lived(t) + this.rock, was = boat(t, this.rock), s = Math.max(0, t - AT.white), wild = (1 - settled) * smooth(0, 0.35, s);
    const b: BoatPose = {
      ...was, at: [0, 0.5 * wild * Math.sin(s * 5.1), 0.7 * wild * Math.sin(s * 3.3)], yaw: was.yaw,
      pitch: lerp(was.pitch ?? 0, l.pitch, settled) + 0.8 * wild * Math.sin(s * 4.3), roll: lerp(was.roll ?? 0, l.roll, settled) + 1.15 * wild * Math.sin(s * 3.1),
    };
    const lamp = lampOf(b, this.props), eye = this.toLanding(AT.white, { ...b, at: [0, 0, 0] }, { eye: [0, 0, 8], at: [0, 0, 0], fov: 60, near: 0.08, far: 60 }, l), near = 1 - 0.42 * wild;
    const e: Eye = { ...eye, eye: [eye.eye[0] * near, eye.eye[1] * near, eye.eye[2] * near], at: [eye.at[0] - eye.eye[0] * (1 - near), eye.at[1] - eye.eye[1] * (1 - near), eye.at[2] - eye.eye[2] * (1 - near)] };
    const lens = ink.begin(e, { ...STORM.look, sun: BEFORE, shade: mix3(STORM.look.shade, [0.62, 0.5, 0.52], settled), airFrom: 100, ember: { at: lamp, reach: 1.9, colour: [1.3, 0.77, 0.36] } }, T);
    // (A dark shape: only what is by her lantern is lit, until she is on the sand.)
    drawBoat(ink, this.props, b, T, { tint: hue('#0b1230'), tintK: 0.86 * (1 - settled * 0.8) });
    const st = this.strokes.clear(), far = Math.hypot(lamp[0] - e.eye[0], lamp[1] - e.eye[1], lamp[2] - e.eye[2]);
    st.halo(lamp, Math.max(0.5, far * 0.05), mix3(EMBER, LAMP, 0.35), 0.95, 0.2);
    ink.light(st.data, st.corners, { halo: true });
    this.seen(lens.vp, lamp, far);
    return { ink: STORM.ink, pen: 2.1, inner: 120, outer: 900, inkDark: 0.96 };
  }

  /** Under the foam the film's eye comes to where the game's own will be: she lies on the picture as she will lie on the sand. */
  private toLanding(t: number, b: BoatPose, e: Eye, to_: Landing | null): Eye {
    const l = to_ ?? NOWHERE;
    const k = smooth(AT.falls + 0.15, AT.white, t);
    if (k <= 0) return e;
    const cy = Math.cos(b.yaw), sy = Math.sin(b.yaw), out = (v: V3): V3 => [v[0] * cy + v[2] * sy, v[1], -v[0] * sy + v[2] * cy];
    // (Round her, not through her: the way to it is taken as a turn, a height and a distance.)
    const to = out(l.off), way = out(l.way), from: V3 = [e.eye[0] - b.at[0], e.eye[1] - b.at[1], e.eye[2] - b.at[2]], a0 = Math.atan2(from[0], from[2]), a1 = Math.atan2(to[0], to[2]), a = a0 + ((((a1 - a0) % 6.2832) + 9.42478) % 6.2832 - 3.14159) * k;
    const r = Math.exp(lerp(Math.log(Math.hypot(from[0], from[2])), Math.log(Math.hypot(to[0], to[2])), k)), was = unit([e.at[0] - e.eye[0], e.at[1] - e.eye[1], e.at[2] - e.eye[2]]), d = unit(mix3(was, way, k));
    const eye: V3 = [b.at[0] + Math.sin(a) * r, Math.max(b.at[1] + lerp(from[1], to[1], k), b.at[1] + 0.5), b.at[2] + Math.cos(a) * r];
    return { ...e, eye, at: [eye[0] + d[0] * 10, eye[1] + d[1] * 10, eye[2] + d[2] * 10], fov: lerp(e.fov, l.fov, k), roll: (e.roll ?? 0) * (1 - k) };
  }
  private seen(vp: M4, p: V3, far: number): void {
    const q = vp[3]! * p[0] + vp[7]! * p[1] + vp[11]! * p[2] + vp[15]!;
    this.light = { x: (vp[0]! * p[0] + vp[4]! * p[1] + vp[8]! * p[2] + vp[12]!) / q, y: (vp[1]! * p[0] + vp[5]! * p[1] + vp[9]! * p[2] + vp[13]!) / q, far };
  }
  private aboard(m: M4, at: V3, yaw: number, lean: number, tall: number): M4 {
    const p = pose(at[0], at[1], at[2], yaw, 0, lean, tall), o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = m[r]! * p[c * 4]! + m[4 + r]! * p[c * 4 + 1]! + m[8 + r]! * p[c * 4 + 2]! + m[12 + r]! * p[c * 4 + 3]!;
    return o;
  }
  /** White water off her bow as it leaves the sea, off the arm as it comes down, off the throw, and where she comes down. */
  private sprays(t: number, b: BoatPose): void {
    const at = (from: number, long: number, p: () => V3, way: V3, n: number, size: number, seed: number): void => {
      if (t > from && t < from + long) this.water.spray(p(), way, (t - from) * 0.8, n, size, seed);
    };
    const m = boatM(b);
    at(AT.bow - 0.3, 1.1, () => ofBoat(m, [0, -1.2, -1.4]), [-0.3, 0.5, 0.3], 160, 0.12, 3);
    at(AT.blow, 1, () => ofBoat(m, [0, 0.4, 0.4]), [0.3, 0.6, 0.3], 130, 0.12, 14);
    const a = boat(AT.thrown).at, z = boat(AT.lands).at;
    at(AT.thrown, 1.1, () => [a[0], a[1], a[2]], [0.6, 1.1, 0.2], 230, 0.36, 31);
    at(AT.lands - 0.06, 1.2, () => [z[0] - 0.6, z[1], z[2] - 1.9], [0, 1.2, -0.3], 230, 0.42, 47);
  }
  private bolt(a: V3, b: V3, wide: number, seed: number, age: number): void {
    const s = this.strokes.clear();
    s.bolt(a, b, wide, BOLT.edge, seed, age, 2, wide * 0.3);
    s.bolt(a, b, wide, BOLT.core, seed, age, 2);
    this.ink.light(s.data, s.corners);
  }
}
