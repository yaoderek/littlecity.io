// The way of the eye and hers through the whole film (Look 08): one of each, from the lantern to the beach. Pure. Owner: Look.
//
// The eye goes round her once, always the same way about: before her in the night, by her side through the storm, behind her onto the
// land. It is told where it stands about her (KEYS) and where on the page she is; how it must turn for that is reckoned, so she can never leave
// the picture or leap in it. It is held by someone aboard: it goes where she went a moment ago.

import { add, clamp, cross, dot, lensOf, lerp, mix3, pose, smooth, sub, unit, type Eye, type V3 } from '../../films/ink/maths';
import { seaAt } from '../../films/ink/sea';
import { onWall, overAt, profile } from '../../films/ink/water';
import { FILM, shore as beachAt } from './beats';
import type { BoatPose } from './crew';
import { flow, flows, over, type Points, type Stop } from './flow';
import { drawn, onSurge, run, type Laid, type Shore } from './landing';
import { AT, boat, faceUp, lived, seas, tide, turned, wall } from './way';

const DEG = Math.PI / 180;
/** When; the way round her (degrees: 0 she is before the storm, -180 before the land), how far, how high over her; where she stands on the page; the lens; the lean. */
const KEYS: readonly Stop[] = ([
  // The night: it comes slowly down to her over the water, as the beam finds one thing after another.
  [0, 11, 47, 5.2, 0, -0.46, 50, 0], [AT.pass[0], 9, 39, 4.3, 0.03, -0.5, 52, 0], [AT.pass[1], 7, 31, 3.7, 0.05, -0.5, 57, -1], [AT.pass[2], 5, 25, 3.5, 0.03, -0.5, 62, -2], [AT.out, 2, 19, 3.1, -0.02, -0.48, 64, -4],
  // The wind has it, and it is at her side; up the great swell with her; and as she leaves its top it is flung on, up, and sees how small she is.
  [AT.sail - 0.6, -1, 11.5, 2, -0.06, -0.4, 64, -7], [AT.sail, -5, 6.9, 1.2, -0.08, -0.32, 65, -11], [AT.sail + 0.8, -9, 5.8, 0.6, -0.05, -0.2, 67, -4], [AT.bow, -14, 5.6, -0.4, 0, -0.02, 70, 5], [AT.bow + 0.6, -17, 9, 4, 0.04, -0.18, 71, 6],
  [AT.bolt, -20, 16, 12, 0.04, -0.4, 70, 4], [AT.speck, -23, 21, 30, 0, -0.24, 62, 0], [AT.under - 0.3, -25, 17, 38, -0.02, -0.12, 57, 5],
  // What passes under her leads it down again to the water, and before the eye.
  [AT.under + 0.9, -27, 16, 31, -0.05, -0.26, 57, 7], [AT.eye - 0.7, -28, 16, 12, -0.1, -0.46, 60, 2], [AT.eye, -29, 15, 3.6, -0.14, -0.5, 62, -3], [AT.arm, -30, 12.6, 1.7, -0.14, -0.5, 66, -3], [AT.blow - 0.35, -31, 10, 1.2, -0.12, -0.44, 74, 2],
  [AT.blow, -32, 8.6, 1.2, -0.08, -0.34, 74, -1], [AT.blow + 0.5, -33, 6.6, 1.3, -0.03, -0.24, 69, 3], [AT.grip, -34, 6, 0.6, 0, -0.18, 65, -2],
  // Up with her; the hush, in which it still comes nearer; back; and away.
  [AT.grip + 0.8, -35, 8.4, -2.4, 0.02, -0.12, 63, -4], [AT.hang, -37, 9.6, -2.8, 0, -0.12, 58, 3], [AT.draw, -39, 8.2, -2.4, -0.02, -0.1, 55, 6], [AT.thrown, -42, 8, -1.8, 0, -0.04, 63, -7], [AT.thrown + 0.4, -45, 8, -1.2, 0, 0, 68, -13],
  // Up the wave at her rail; over its top, and round behind her; down with it, and in.
  [AT.lands, -48, 7, 0, 0, -0.1, 70, -16], [AT.lands + 0.8, -55, 5.7, 1.7, 0, -0.2, 72, -17], [AT.top - 0.8, -70, 5.8, 3, 0, -0.24, 75, -13], [AT.top, -98, 6.4, 3.9, 0, -0.28, 78, -6], [AT.over + 0.1, -122, 7, 4.3, 0, -0.3, 78, -1], [AT.falls, -148, 8, 4.2, 0, -0.32, 72, 2],
  [AT.falls + 1.2, -160, 8.4, 3.8, 0, -0.3, 65, 0], [FILM.touch, -167, 8.8, 3.6, 0, -0.26, 58, 0], [FILM.sand, -172, 9, 3.6, 0, -0.24, 54, 0],
] as const).map(([t, round, far, ...v]) => ({ t, v: [round, Math.log(far), ...v] }));

/** Over how long her way is evened (seconds): the seams between what the sea, the arm and the wave do with her. */
const EVEN: Points = [[AT.grip - 0.5, 0], [AT.grip - 0.15, 0.06], [AT.thrown, 0.075], [AT.lands, 0.1], [FILM.touch, 0.12], [FILM.hers - 0.25, 0]];
/** ...and the eye's way after her; and how late it is. */
const HELD: Points = [[AT.wind, 0.4], [AT.sail, 0.26], [AT.eye, 0.3], [AT.blow, 0.2], [AT.thrown, 0.15], [AT.lands, 0.16], [AT.top, 0.2], [AT.falls, 0.24], [FILM.touch, 0.3], [FILM.sand - 0.4, 0.02]];
const LATE: Points = [[AT.wind, 0], [AT.sail, 0.08], [AT.grip, 0.12], [AT.draw, 0.16], [AT.lands, 0.07], [AT.falls, 0.08], [FILM.touch, 0]];
/** What strikes: when, how hard. The page rings with it, less and less. */
const STRIKES: readonly (readonly [number, number])[] = [[AT.sail, 0.05], [AT.bolt, 0.05], [AT.blow, 0.2], [AT.grip, 0.08], [AT.thrown, 0.07], [AT.lands, 0.22], [AT.broke, 0.12], [FILM.touch, 0.1]];

const RATE = 60;
const axes = (b: BoatPose): { fwd: V3; up: V3 } => {
  const m = pose(0, 0, 0, b.yaw, b.pitch ?? 0, b.roll ?? 0);
  return { fwd: [m[8]!, m[9]!, m[10]!], up: [m[4]!, m[5]!, m[6]!] };
};
/** The other way about: how it must look for `p` to stand at (sx, sy) of the page. */
function facing(from: V3, p: V3, sx: number, sy: number, fov: number, roll: number, aspect: number): V3 {
  const l = lensOf({ eye: from, at: p, fov }, aspect), r = roll * DEG, x = sx * l.tanX, y = sy * l.tanY, a = x * Math.cos(r) - y * Math.sin(r), b = x * Math.sin(r) + y * Math.cos(r), d = l.fwd, n = Math.hypot(a, b, 1);
  const tip = Math.asin(clamp((d[1] * n) / Math.hypot(1, b), -1, 1)) - Math.atan(b), turn = Math.atan2(d[0], -d[2]) - Math.atan2(a, Math.cos(tip) - b * Math.sin(tip)), c = Math.cos(tip);
  return [Math.sin(turn) * c, Math.sin(tip), -Math.cos(turn) * c];
}
const ringing = (t: number, k: number): number => STRIKES.reduce((v, [at, hard], i) => (t <= at || t > at + 1.6 ? v : v + hard * Math.exp(-(t - at) * 5.5) * Math.sin((t - at) * (38 + 7 * k) + (k ? i * 2.1 : 0)) * smooth(0, 0.03, t - at)), 0);
/** The heave of the sea that has us: slow, and never the same. */
const heave = (t: number, k: number): number => 0.6 * Math.sin(t * 2.3 + k * 2) + 0.4 * Math.sin(t * 3.9 + k * 5);

export class Way {
  private readonly kept = new Map<number, { at: V3; fwd: V3; up: V3 }>();
  constructor(readonly rock = 0, readonly shore: Shore | null = null, readonly laid: Laid | null = null) {}

  private raw(t: number): BoatPose {
    return t < AT.falls ? boat(t, this.rock) : run(t, this.shore, this.laid, this.rock).her;
  }
  private told(i: number): { at: V3; fwd: V3; up: V3 } {
    let q = this.kept.get(i);
    if (!q) {
      const b = this.raw(Math.max(0, i / RATE));
      this.kept.set(i, (q = { at: b.at, ...axes(b) }));
    }
    return q;
  }
  private mean(t: number, s: number, of: 'at' | 'fwd' | 'up'): V3 {
    const o: [number, number, number] = [0, 0, 0];
    let k = 0;
    // (The bell goes to nothing at its ends: no sample comes in or goes out with a step.)
    for (let i = Math.ceil((t - 3 * s) * RATE); i <= (t + 3 * s) * RATE; i++) {
      const u = (i / RATE - t) / s, g = Math.max(0, Math.exp(-0.5 * u * u) - 0.0111), v = this.told(i)[of];
      k += g;
      for (const d of [0, 1, 2] as const) o[d] += g * v[d];
    }
    return [o[0] / k, o[1] / k, o[2] / k];
  }
  her(t: number): BoatPose {
    const b = this.raw(t), s = flow(EVEN, t, 0.1);
    if (s < 0.02) return b;
    const k = smooth(0.02, 0.05, s), a = axes(b);
    return { ...b, at: mix3(b.at, this.mean(t, s, 'at'), k), ...turned(mix3(a.fwd, this.mean(t, s, 'fwd'), k), mix3(a.up, this.mean(t, s, 'up'), k)) };
  }

  eye(t: number, aspect: number): Eye {
    const late = flow(LATE, t, 0.15), p = this.mean(t - late, Math.max(0.02, flow(HELD, t, 0.2)), 'at');
    let [round, far, high, sx, sy, fov, roll] = flows(KEYS, t, flow([[AT.out, 0.55], [AT.sail, 0.3], [AT.speck, 0.34], [AT.arm, 0.3], [AT.blow, 0.17], [AT.grip, 0.24], [AT.thrown, 0.18], [AT.top, 0.32], [FILM.sand, 0.4]], t, 0.3)) as [number, number, number, number, number, number, number];
    const { shore, laid } = this, home = shore && laid ? smooth(FILM.touch - 1.1, FILM.sand - 0.05, t) : 0, own = 1 - home;
    // The game's own view of her on the beach, told the same way: it comes to that.
    if (shore && laid && home > 0) {
      const g = shore.eye(beachAt(t)), y = g.yaw * DEG, q = g.pitch * DEG, e = drawn(laid, ...(g.eye as [number, number, number])), at = drawn(laid, g.eye[0] - Math.sin(y) * Math.cos(q), g.eye[1] + Math.sin(q), g.eye[2] - Math.cos(y) * Math.cos(q)), d = sub(e, p);
      const lens = lensOf({ eye: e, at, fov: g.fov }, aspect), m = lens.vp, w = m[3]! * p[0] + m[7]! * p[1] + m[11]! * p[2] + m[15]!;
      const fovs = aspect < 1.15 ? (2 * Math.atan(Math.tan((g.fov * DEG) / 2) / Math.min(1.7, Math.sqrt(1.15 / aspect) * 1.06))) / DEG : g.fov, l2 = fovs === g.fov ? m : lensOf({ eye: e, at, fov: fovs }, aspect).vp;
      let a = Math.atan2(d[0], d[2]) / DEG;
      if (a > 30) a -= 360;
      const to = [a, Math.log(Math.hypot(d[0], d[2])), d[1], (l2[0]! * p[0] + l2[4]! * p[1] + l2[8]! * p[2] + l2[12]!) / w, (l2[1]! * p[0] + l2[5]! * p[1] + l2[9]! * p[2] + l2[13]!) / w, fovs, 0], v = [round, far, high, sx, sy, fov, roll].map((n, i) => lerp(n, to[i]!, home));
      [round, far, high, sx, sy, fov, roll] = v as [number, number, number, number, number, number, number];
    }
    const h = flow([[AT.wind, 0], [AT.sail, 0.35], [AT.bolt, 0.2], [AT.grip, 0.15], [AT.lands, 0.8], [AT.top, 0.6], [AT.falls, 0.8], [FILM.touch, 0]], t, 0.25), r = Math.exp(far);
    let e: V3 = add(p, [Math.sin(round * DEG) * r + 0.25 * h * heave(t, 0), high + 0.3 * h * heave(t, 1), Math.cos(round * DEG) * r]);
    // Out from the wave's face, however it leans.
    const face = smooth(AT.lands - 0.35, AT.lands, t) * (1 - smooth(AT.falls - 0.5, AT.falls, t));
    if (face > 0) {
      const o = faceUp(t), off = dot(sub(e, p), o);
      e = add(e, o, face * over(0, 1.6 - off, 0.8));
    }
    // Never under the water: the sea's, the foot of the wave, the top of the great one, what is left of it.
    let y = e[1];
    const w = wall(t), g = tide(t), T = lived(t) + this.rock;
    let sea = 0;
    for (let i = -2; i <= 2; i++) sea += seaAt(seas(t + i * 0.07, this.rock), T + i * 0.07, e[0], e[2]) / 5;
    if (own > 0 && t < AT.falls + 0.6) y = lerp(y, over(y, sea + 0.75, 0.7), own * (1 - smooth(AT.falls, AT.falls + 0.6, t)));
    if (w && t < AT.thrown) y = over(y, Math.max(0, onWall(w, profile(w.curl), e[0], e[2]).y) * smooth(2, 20, w.tall) + 0.6, 0.7);
    if (g && t > AT.top - 0.8 && t < AT.falls + 0.3) y = lerp(y, over(y, overAt(g, e[0], e[2]) + 1.6, 1.2), smooth(AT.top - 0.8, AT.top - 0.2, t) * (1 - smooth(AT.falls - 0.2, AT.falls + 0.3, t)));
    if (t > AT.falls && own > 0) { const s = run(t, shore, laid, this.rock).surge; if (s) y = lerp(y, over(y, onSurge(s, e[0], e[2]) + 0.9, 0.8), own * smooth(AT.falls, AT.falls + 0.4, t)); }
    e = [e[0], y, e[2]];
    const f = facing(e, p, sx, sy, fov, roll, aspect), side = unit(cross(f, [0, 1, 0]));
    e = add(add(e, side, ringing(t, 0) * own), [0, 1, 0], ringing(t, 1) * own);
    return { eye: e, at: add(e, f, 10), fov, roll: roll + 1.4 * h * heave(t, 2) + 7 * ringing(t, 2) * own, near: 0.08, far: 5000 };
  }
}
