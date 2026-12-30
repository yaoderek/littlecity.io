// The way of the eye and hers through the whole film (Look 08): one of each, from the lantern to the beach. Pure. Owner: Look.
//
// The eye goes round her once, always the same way about: before her in the night, by her side through the storm, behind her onto the
// land. It is told where it stands about her (KEYS) and where on the page she is; how it must turn for that is reckoned, so she can never leave
// the picture or leap in it. It is held by someone aboard: it goes where she went a moment ago.

import { add, clamp, cross, dot, lensOf, lerp, mix3, pose, smooth, sub, unit, type Eye, type V3 } from '../../films/ink/maths';
import { seaAt } from '../../films/ink/sea';
import { frontAt, onWall, overAt, profile } from '../../films/ink/water';
import { FILM } from './beats';
import { breaking, BREAKS } from './breaking';
import type { BoatPose } from './crew';
import { flow, flows, over, type Points, type Stop } from './flow';
import { drawn, resting, run, type Laid, type Shore } from './landing';
import { AT, boat, faceUp, lived, seas, tide, turned, wall } from './way';

const DEG = Math.PI / 180;
/** When; the way round her (degrees: 0 she is before the storm, -180 before the land), how far, how high over her; where she stands on the page; the lens; the lean. */
const KEYS: readonly Stop[] = ([
  // The night: it comes slowly down to her over the water, as the beam finds one thing after another.
  [0, 26, 37, 4.4, -0.1, -0.44, 50, 0], [AT.pass[0], 21.5, 33, 4, -0.06, -0.48, 53, 0], [AT.pass[1], 17.5, 28.5, 3.6, 0, -0.5, 57, -1], [AT.pass[2], 13.5, 24, 3.4, 0.03, -0.5, 62, -2], [AT.out, 9.5, 19, 3.1, -0.02, -0.48, 64, -4],
  // The wind has it, and it is at her side; up the great swell with her; and as she leaves its top it is flung on, up, and sees how small she is.
  [AT.sail - 0.6, 6.5, 11.5, 2, -0.06, -0.4, 64, -7], [AT.sail, 3.5, 6.9, 1.2, -0.08, -0.32, 65, -11], [AT.sail + 0.75, 0.5, 7, 3.4, -0.05, -0.22, 67, -4], [AT.bow, -2.5, 7.8, 4, 0.02, -0.12, 70, 5], [AT.bow + 0.45, -5, 10, 6, 0.04, -0.22, 71, 6],
  [AT.bolt, -6.5, 16, 12, 0.04, -0.4, 70, 4], [AT.speck, -9.5, 20, 27, 0, -0.24, 62, 0], [AT.under - 0.3, -13.5, 17.5, 31, -0.03, -0.14, 58, 4],
  // What passes under her leads it down again to the water, and before the eye.
  [AT.under + 0.25, -17.5, 16.5, 25, -0.07, -0.24, 58, 6], [AT.eye - 0.45, -22, 16, 10, -0.13, -0.44, 60, 2], [AT.eye, -24, 15, 3.6, -0.15, -0.5, 62, -3], [AT.arm, -27.5, 12.6, 1.7, -0.16, -0.46, 66, -3], [AT.blow - 0.35, -31, 10, 1.2, -0.16, -0.44, 74, 2],
  [AT.blow, -33.5, 8.6, 1.2, -0.155, -0.34, 74, -1], [AT.blow + 0.5, -37, 6.6, 1.3, -0.14, -0.24, 69, 3], [AT.grip, -41.5, 6, 0.6, -0.125, -0.13, 65, -2],
  // It stands off as she is swung up over it, and sees all of the throw; and is torn away after her.
  [AT.grip + 0.4, -45, 9.5, -2, -0.11, -0.08, 66, 2], [AT.draw + 0.05, -51, 11.5, -3.4, -0.08, 0, 67, 4], [AT.thrown, -56, 11, -3, -0.05, 0.04, 68, -6], [AT.thrown + 0.35, -60, 8.8, -1.4, -0.02, 0, 69, -13],
  // Up the wave at her rail; over its top, and round behind her; down with it, and in.
  [AT.lands, -61.5, 7, 0, 0, -0.1, 70, -16], [AT.lands + 0.5, -66.5, 5.7, 1.7, 0, -0.2, 72, -17], [AT.top - 0.8, -72, 7.4, 4.4, 0, -0.22, 74, -14], [AT.top - 0.25, -76, 8.2, 6.6, 0, -0.28, 77, -9], [AT.top + 0.2, -95, 8.8, 8.4, -0.08, -0.16, 78, -4], [AT.over, -110, 9.6, 9.6, -0.2, -0.06, 77, 0], [AT.over + 0.25, -100, 11, 7.6, -0.16, -0.12, 77, 1], [AT.over + 0.55, -60, 14.5, 2, -0.05, -0.42, 76, 1], [AT.falls - 0.1, -46, 18, -2, 0, -0.5, 73, 2], [AT.falls + 0.35, -42, 20, 0, 0.08, -0.6, 70, 1],
  [BREAKS, -45, 14, 0, 0.12, -0.55, 62, 0], [BREAKS + 0.7, -70, 10, 0, 0.05, -0.4, 60, 0], [FILM.touch, -118, 8.8, 3, 0, -0.3, 56, 0], [FILM.sand, -120, 9, 3, 0, -0.24, 54, 0],
] as const).map(([t, round, far, ...v]) => ({ t, v: [round, Math.log(far), ...v] }));

/** Over how long her way is evened (seconds): the seams between what the sea, the arm and the wave do with her. */
const EVEN: Points = [[AT.grip - 0.5, 0], [AT.grip - 0.15, 0.06], [AT.thrown, 0.075], [AT.lands, 0.1], [FILM.touch, 0.12], [FILM.hers - 0.25, 0]];
/** ...and the eye's way after her; and how late it is. */
const HELD: Points = [[AT.wind, 0.4], [AT.sail, 0.26], [AT.eye, 0.3], [AT.blow, 0.2], [AT.thrown, 0.15], [AT.lands, 0.16], [AT.top, 0.2], [AT.falls, 0.24], [FILM.touch, 0.3], [FILM.sand - 0.4, 0.02]];
const LATE: Points = [[AT.wind, 0], [AT.sail, 0.08], [AT.grip, 0.12], [AT.draw, 0.16], [AT.lands, 0.07], [AT.falls, 0.08], [FILM.touch, 0]];
/** What strikes: when, how hard. The page rings with it, less and less. */
const STRIKES: readonly (readonly [number, number])[] = [[AT.sail, 0.05], [AT.bolt, 0.05], [AT.blow, 0.2], [AT.grip, 0.08], [AT.thrown, 0.07], [AT.lands, 0.22], [BREAKS, 0.12], [FILM.touch, 0.1]];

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

/** How high the great wave stands under a place about now (its lip comes and goes over a place all at once: the mean of a moment does not). */
function crest(t: number, e: V3): number {
  let y = 0, k = 0;
  for (let i = -4; i <= 4; i++) {
    const g = breaking(t + i * 0.09) ?? tide(t + i * 0.09), h = g ? overAt(g, e[0], e[2]) : -1e3, m = Math.exp(-0.5 * (i / 2) ** 2);
    // (Where it does not reach yet, or no more, it lifts nothing.)
    y += m * (h < -100 ? e[1] - 8 : h);
    k += m;
  }
  return y / k;
}

export class Way {
  private readonly kept = new Map<number, { at: V3; fwd: V3; up: V3 }>();
  constructor(readonly rock = 0, readonly shore: Shore | null = null, readonly laid: Laid | null = null) {}

  private raw(t: number): BoatPose {
    return t < AT.over ? boat(t, this.rock) : run(t, this.shore, this.laid, this.rock).her;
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
    const { shore, laid } = this, home = shore && laid ? smooth(FILM.touch - 0.5, FILM.sand - 0.6, t) : 0, own = 1 - home;
    // The game's own view of her on the beach, told the same way: it comes to that.
    let beach: V3 | null = null, stands: V3 | null = null;
    if (shore && laid && home > 0) {
      const g = resting(shore, laid.flip, t), y = g.yaw * DEG, q = g.pitch * DEG, e = drawn(laid, ...(g.eye as [number, number, number]));
      stands = e;
      beach = unit(sub(drawn(laid, g.eye[0] - Math.sin(y) * Math.cos(q), g.eye[1] + Math.sin(q), g.eye[2] - Math.cos(y) * Math.cos(q)), e));
      roll *= own;
      fov = lerp(fov, aspect < 1.15 ? (2 * Math.atan(Math.tan((g.fov * DEG) / 2) / Math.min(1.7, Math.sqrt(1.15 / aspect) * 1.06))) / DEG : g.fov, home);
    }
    const h = flow([[AT.wind, 0], [AT.sail, 0.35], [AT.bolt, 0.2], [AT.grip, 0.15], [AT.lands, 0.8], [AT.top, 0.6], [AT.falls, 0.8], [FILM.touch, 0]], t, 0.25), r = Math.exp(far);
    let e: V3 = add(p, [Math.sin(round * DEG) * r + 0.25 * h * heave(t, 0), high + 0.3 * h * heave(t, 1), Math.cos(round * DEG) * r]);
    // It goes down before her, to stand low by the beach, and lets the wave bring her past it; and comes from there to the game's own place.
    const post = smooth(AT.falls - 0.45, BREAKS - 0.1, t);
    if (post > 0) e = mix3(e, [46, 3.5, 21.6], post);
    if (stands) e = mix3(e, stands, home);
    // Out from the wave's face, however it leans.
    const face = smooth(AT.lands - 0.35, AT.lands, t) * (1 - smooth(AT.top, AT.over, t));
    if (face > 0) {
      const o = faceUp(t), off = dot(sub(e, p), o);
      e = add(e, o, face * over(0, flow([[AT.lands, 1.6], [AT.top - 1.5, 2.8], [AT.top - 0.45, 10], [AT.top + 0.2, 3.4]], t, 0.28) - off, 0.8));
    }
    // Never under the water: the sea's, the foot of the wave, the top of the great one, what is left of it.
    let y = e[1];
    const w = wall(t), g = tide(t);
    let sea = 0, most = -1e3;
    for (let i = -4; i <= 4; i++) {
      const s = seaAt(seas(t + i * 0.08, this.rock), lived(t + i * 0.08) + this.rock, e[0], e[2]);
      sea += s / 9;
      most = over(most, s, 0.12);
    }
    // (The great swell comes up faster than a mean of it.)
    sea = lerp(sea, most, smooth(AT.sail - 0.1, AT.bow - 0.35, t) * (1 - smooth(AT.bow + 0.2, AT.bow + 0.8, t)));
    if (own > 0 && t < AT.falls + 0.6) y = lerp(y, over(y, sea + 1, 1.6), own * (1 - smooth(AT.falls - 0.6, AT.falls, t)));
    if (w && t < AT.thrown) y = over(y, Math.max(0, onWall(w, profile(w.curl), e[0], e[2]).y) * smooth(2, 20, w.tall) + 0.6, 0.7);
    if (g && t > AT.top - 0.7 && t < AT.falls + 0.3) y = lerp(y, over(y, crest(t, e) + 3.2 + 4 * smooth(AT.top, AT.over, t), 1.6), smooth(AT.top - 0.7, AT.top - 0.15, t) * (1 - smooth(AT.over + 0.35, AT.over + 0.8, t)));
    if (t > AT.over + 0.1) {
      let on = 0;
      for (let i = -3; i <= 3; i++) { const q = breaking(t + i * 0.06); on += Math.max(0, q ? frontAt(q, e[0], e[2]) : 0) / 7; }
      y = lerp(y, over(y, on + 1.1, 0.8), smooth(AT.over + 0.4, AT.falls - 0.1, t));
    }
    e = [e[0], y, e[2]];
    const mine = facing(e, p, sx, sy, fov, roll, aspect), f = beach ? unit(mix3(mine, beach, home)) : mine, side = unit(cross(f, [0, 1, 0]));
    e = add(add(e, side, ringing(t, 0) * own), [0, 1, 0], ringing(t, 1) * own);
    return { eye: e, at: add(e, f, 10), fov, roll: roll + 1.4 * h * heave(t, 2) + 7 * ringing(t, 2) * own, near: 0.08, far: 5000 };
  }
}
