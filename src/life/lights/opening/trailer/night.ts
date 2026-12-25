// Act 1 of the opening film (Slice 07): black water, one lantern, and a great lamp's beam going slowly round. Each time it passes it
// shows a little more of what stands in the water about her. The third time it finds it all, and goes out. Owner: Slice.

import { easeOut, hash, hue, lerp, mix3, pose, smooth, type Eye, type M4, unit, type V3, wander } from '../../films/ink/maths';
import { lies, seaTold, type Seas } from '../../films/ink/sea';
import { ball } from '../../films/ink/shapes';
import type { InkStage, Look, Many, Page, Thing } from '../../films/ink/stage';
import { Strokes } from '../../films/ink/strokes';
import { Puffs } from './clouds';
import { drawBoat, lampOf, type BoatPose } from './crew';
import { EMBER, LAMP } from './looks';
import type { Props } from './trailer';
import type { SetOut } from './sets.worker';

/** Seconds: her lantern catches; the great lamp comes up, far off; the beam's three passes over her; it begins to falter, and is out; the act's end. */
export const NIGHT = { lantern: 0.9, lit: [2.2, 3.4], pass: [4.3, 7.9, 11.5], falter: 12.35, out: 13.05, end: 14.8 } as const;
/** The tower: where it stands, how large. Its lamp, over the sea. */
const TOWER: { at: V3; size: number; turn: number } = { at: [-330, -14, -1500], size: 13.5, turn: 0.42 };
export const TOP: V3 = [-330 + 9, 679, -1500 + 3];
const TO_HER = Math.atan2(-TOP[0], -TOP[2]);
/** It has four beams, a quarter turn apart; one pass to the next is this long. Half a beam's angle. */
const APART = 3.6, HALF = 0.125;
const PALE = hue('#ffe9b0');
export const SEAS: Seas = { wave: [[0.3, 0.95, 46, 1.5], [-0.6, 0.8, 19, 0.55], [0.9, 0.42, 8, 0.2]], pace: 0.55, peak: 0.45 };

/** Where the nearest beam points, off her (radians), at `t`; it slows and stops on what it finds. */
export function beamOff(t: number): number {
  const last = NIGHT.pass[2], w = Math.PI / 2 / APART;
  let a = (t - NIGHT.pass[0]) * w;
  if (t > last - 0.5) a = (last - 0.5 - NIGHT.pass[0]) * w + 0.5 * w * easeOut((t - last + 0.5) / 0.9, 2) * 1.0;
  a = ((((a + Math.PI / 4) % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2)) - Math.PI / 4;
  return a;
}
/** How strong the great lamp burns. */
export function burns(t: number): number {
  // (Twice it sinks and catches; the third time it does not. Never more than three changes of light in a second.)
  const say: readonly (readonly [number, number])[] = [[NIGHT.falter, 1], [12.47, 0.3], [12.62, 0.92], [12.78, 0.18], [12.9, 0.5], [NIGHT.out, 0]];
  if (t <= NIGHT.falter) return smooth(NIGHT.lit[0], NIGHT.lit[1], t);
  for (let i = 1; i < say.length; i++) if (t < say[i]![0]) return lerp(say[i - 1]![1], say[i]![1], (t - say[i - 1]![0]) / (say[i]![0] - say[i - 1]![0]));
  return 0;
}

/** What stands in the water: x, z, how high, which, its turn; and how much of it is above the water at each pass. */
const ARMS: readonly (readonly [number, number, number, number, number])[] = [
  [-21, -25, 47, 0, 0.3], [23, -34, 58, 1, 2.9], [-47, -58, 74, 2, -0.2], [52, -76, 88, 3, 3.3], [9, -96, 80, 5, 0.6], [-92, -110, 104, 4, 0.1], [104, -132, 112, 1, 2.7], [35, -14, 30, 4, 3.5], [-38, -9, 26, 3, 0.2],
];

const SUN = unit(TOP);

export class Night {
  /** Seconds the sea has rocked her while the film's clock waited for the tower: the water never stops. */
  rock = 0;
  private tower: [Thing, M4][] = [];
  private readonly mist: Many;
  private readonly strokes = new Strokes();

  constructor(private readonly ink: InkStage, private readonly props: Props) {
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
    this.tower = o.parts.map((p) => [this.ink.thing(p.packed), new Float32Array(pose(...TOWER.at, TOWER.turn, 0, 0, TOWER.size))] as [Thing, M4]).map(([t, m], i) => {
      const at = o.parts[i]!.at, q = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) q[c * 4 + r] = m[r]! * at[c * 4]! + m[4 + r]! * at[c * 4 + 1]! + m[8 + r]! * at[c * 4 + 2]! + m[12 + r]! * at[c * 4 + 3]!;
      return [t, q];
    });
  }
  get has(): boolean {
    return this.tower.length > 0;
  }

  eye(t: number): Eye {
    // Three framings, each nearly still: far off and low; close behind them; and drawn back, when there is something to draw back from.
    if (t < 5.9) return { eye: [7, 4.2, 40 - t * 0.25], at: [-26, 21, -60], fov: 50 };
    if (t < 9.6) return { eye: [3.1 - (t - 5.9) * 0.06, 2.55, 8.6 - (t - 5.9) * 0.12], at: [-7, 7.4, -40], fov: 44 };
    const k = smooth(9.6, 12.2, t);
    return { eye: [lerp(4, 6, k), lerp(3.4, 5.4, k), lerp(27, 36, k)], at: [-3, lerp(12, 21, k), -30], fov: lerp(56, 64, k), roll: lerp(0, -3, k) };
  }

  draw(t: number, eye: Eye = this.eye(t)): Page {
    const ink = this.ink, props = this.props, off = beamOff(t), on = burns(t), face = Math.exp(-((off / (HALF * 1.25)) ** 2)) * on, near = Math.exp(-((off / (HALF * 3)) ** 2)) * on;
    const caught = smooth(NIGHT.lantern, NIGHT.lantern + 0.5, t) * (t < NIGHT.lantern + 0.25 && hash(Math.floor(t * 12), 9) > 0.6 ? 0.4 : 1);
    const l = lies(SEAS, t + this.rock, 0, 0, 2.75), b: BoatPose = { at: [0, l.y, 0], yaw: 2.75, pitch: l.pitch, roll: l.roll, fill: 0.5 + 0.7 * smooth(14.35, 14.8, t), up: t > NIGHT.pass[2] - 0.6 };
    const lamp = lampOf(b, props), dark = hue('#04070f'), lit = hue('#2c6f78');
    const airA = mix3(dark, mix3(lit, PALE, 0.22), face), airB = mix3(hue('#03050b'), hue('#123a4c'), face);
    const look: Look = {
      sun: SUN, lit: [0.11, 0.14, 0.24], shade: mix3([0.055, 0.07, 0.14], [0.1, 0.1, 0.17], face), deep: [0.03, 0.04, 0.09], rim: hue('#22304a'), rimK: [0.5, 0.74, 0], airA, airB, airC: mix3(dark, hue('#3b7f84'), face), airFrom: 46, airOver: lerp(300, 190, face), airLow: 0.55,
      ember: { at: lamp, reach: 9.5 * caught + 0.01, colour: [1.3, 0.78, 0.36] },
      beam: { at: TOP, yaw: TO_HER + off, half: HALF, colour: [1.35, 1.2, 0.86], k: on },
    };
    ink.begin({ far: 5000, ...eye }, look, t + this.rock);
    // What the beam finds: nothing; low backs that were not there; arms as high as masts, and higher, standing quite still.
    const up = t < 5.9 ? 0 : t < 9.6 ? 0.075 : 1;
    const arms = (): void => {
      if (up > 0) ARMS.forEach(([x, z, h, k, turn], i) => ink.things([[props.arms[k]!, pose(x, up < 1 ? -h * (1 - up) - (t < 7 ? 3 : 0) : -h * 0.03, z, turn + 0.05 * wander(t * 0.5, i), 0.03 * wander(t * 0.4, i + 9), 0.02 * wander(t * 0.45, i + 5), h)]], { inkAdd: 100 * i }));
    };
    if (on > 0 && near > 0.02) ink.shadows([0, 30, -45], 150, () => (arms(), drawBoat(ink, props, b, t)));
    ink.things(this.tower, { glow: PALE, glowK: 0.9, ink: 0 });
    arms();
    drawBoat(ink, props, b, t, { glowK: caught });
    ink.sea({ uSeaC: [hue('#02040a'), hue('#050a16'), mix3(hue('#0b1626'), hue('#34777c'), near), hue('#cfe0e0')], uSeaK: [on, 0, 0.5, 0.2], uGlint: PALE, ...seaTold(SEAS), uHull: [0, 0, b.yaw, 0] });
    ink.puffs(this.mist, { uCloudLit: mix3(hue('#0b1322'), hue('#b9c3a8'), near), uCloudMid: mix3(hue('#080e1b'), hue('#6f8a8a'), near), uCloudShade: mix3(hue('#060a14'), hue('#36505c'), near), uCloudDeep: hue('#04070f'), uCloudK: [60, 200, 1, 0], uDrift: [t * 2, 0, 0] });
    const d: V3 = [TOP[0] - eye.eye[0], TOP[1] - eye.eye[1], TOP[2] - eye.eye[2]], az = Math.atan2(d[0], -d[2]), rise = d[1] / Math.hypot(...d);
    ink.sky({
      uSky: [mix3(hue('#0a1220'), hue('#4c9090'), face), mix3(hue('#070d1a'), hue('#256873'), face), mix3(hue('#050914'), hue('#123f52'), face), mix3(hue('#04070f'), hue('#0a2236'), face), hue('#03050b')], uSkyAt: [0.07, 0.22, 0.5, 1], uDisc: [1, 1, 1, 0], uBank: [0, 0, 1, 0], uBankLit: [0, 0, 0], uBankShade: [0, 0, 0],
      uStreak: [0, 0, 0, 0], uStreakC: [0, 0, 0], uStars: [...mix3(hue('#8fa3b8'), hue('#3f8088'), face), 0.16], uStorm: [0, 0, 0, 0], uFarSea: hue('#060b16'), uGlow: [az, rise, lerp(0.26, 0.8, face), (0.22 + 0.5 * face) * on], uGlowC: mix3(hue('#5b8f8a'), hue('#ffd67a'), 0.2 + 0.8 * face), uGlowO: mix3(hue('#1b4a58'), hue('#2f8a8c'), face),
    });
    // The beams themselves, over it all; and the lamp.
    const s = this.strokes.clear();
    if (on > 0) for (let i = 0; i < 4; i++) {
      const a = TO_HER + off + (i * Math.PI) / 2, len = 2600, end: V3 = [TOP[0] + Math.sin(a) * len, TOP[1] - 0.17 * len, TOP[2] + Math.cos(a) * len], m = Math.exp(-(((i === 0 ? off : 1) / 0.2) ** 2));
      s.line(TOP, end, 7, 300, PALE, 0.42 * on * (1 - 0.75 * m), 0.02, 1);
    }
    ink.light(s.data, s.corners, { kind: 1 });
    s.clear();
    if (on > 0) s.halo(TOP, lerp(46, 190, face) * (0.97 + 0.03 * Math.sin(t * 9)), PALE, on, 60);
    if (caught > 0) s.halo(lamp, 0.85 * caught, mix3(EMBER, LAMP, 0.35), 0.95 * caught, 0.3);
    ink.light(s.data, s.corners, { halo: true });
    return { ink: hue('#010208'), pen: 1.8, inner: 140, outer: 2200, paper: 0.06, inkDark: 0.96, fade: { k: 1 - smooth(0.1, 0.8, t), colour: hue('#010208') } };
  }
}
