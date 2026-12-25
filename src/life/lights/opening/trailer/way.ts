// The opening film's one world, in numbers (Slice 09): where she is, what the sea does, where the kraken's arms and the great wave
// stand, and the one unbroken way the eye goes through it all, each a function of the film's clock. Pure. Owner: Slice.
//
// Nothing here starts afresh: no shot has a boat, a sea or a sky of its own. She sails to the right the whole film; the eye always looks
// toward the dead lamp, so the tower and the storm that opens over it keep their place behind her.

import { clamp, easeIn, lerp, smooth, unit, type Eye, type V3, wander } from '../../films/ink/maths';
import { lies, seaAt, type Seas } from '../../films/ink/sea';
import { onWall, profile, type Wall, wallAt } from '../../films/ink/water';
import type { BoatPose } from './crew';

/** Seconds of the film. The night: her lantern, the great lamp up, its three passes, it falters, it is out. Then what each picture of the storm is about, as it comes. */
export const AT = {
  lantern: 0.9, lit: [2.2, 3.4], pass: [4.3, 7.9, 11.5], falter: 12.35, out: 13.05,
  wind: 14.7, sail: 16.1, bow: 17.9, speck: 20.3, bolt: 21.6, under: 23.6, eye: 26.3, arm: 27.8, blow: 28.6, cups: 30.2, look: 31.4, thrown: 31.8, lands: 32.95,
  rises: 32.2, still: 34.5, falls: 35, broke: 36,
} as const;

export type Points = readonly (readonly [number, number])[];
/** A line through points, level at the first and the last, never past any of them (eased from each to the next). */
export function track(p: Points, t: number): number {
  if (t <= p[0]![0]) return p[0]![1];
  for (let i = 1; i < p.length; i++) if (t < p[i]![0]) return lerp(p[i - 1]![1], p[i]![1], smooth(p[i - 1]![0], p[i]![0], t));
  return p.at(-1)![1];
}

/** What runs on through the film is summed once: how far the sea has run, how far she has sailed. */
const STEP = 1 / 60, MOST = 53;
function summed(rate: Points): (t: number) => number {
  const n = Math.ceil(MOST / STEP) + 2, s = new Float64Array(n);
  for (let i = 1; i < n; i++) s[i] = s[i - 1]! + STEP * track(rate, (i - 0.5) * STEP);
  return (t) => {
    const f = clamp(t / STEP, 0, n - 2), i = Math.floor(f);
    return lerp(s[i]!, s[i + 1]!, f - i);
  };
}
/** The film's own time as the water and all that lives in it has it: it nearly stops while the great wave stands. */
export const lived = summed([[0, 1], [AT.still - 0.25, 1], [AT.still, 0.4], [AT.falls, 0.4], [AT.falls + 0.2, 1.6], [MOST, 1.6]]);
const ran = summed([[0, 0.55], [AT.wind, 0.55], [AT.sail + 0.6, 1.15], [AT.bolt, 1.15], [AT.eye, 0.9], [AT.still - 0.25, 0.8], [AT.still, 0.3], [AT.falls, 0.3], [AT.falls + 0.2, 1.4], [MOST, 1.4]]);
const sailed = summed([[0, 0], [AT.wind, 0], [AT.sail + 0.4, 5], [AT.bolt, 6], [AT.under, 3.4], [AT.eye, 1], [AT.blow, 0.7], [AT.lands, 0.2], [MOST, 0.2]]);

/** Her course over the water, without the throw. */
const course = (t: number): [number, number] => [sailed(t) * 0.97, sailed(t) * -0.24];
const ANCHOR = { bolt: course(AT.bolt + 0.4), wall: course(AT.eye + 0.6) } as const;

const HILL_WAY = [0.6, 0.8] as const;
/** The sea at `t`; `rock`: seconds more of the night's swell (the clock waited, the water did not). */
export function seas(t: number, rock = 0): Seas {
  const h = track([[0, 1.5], [AT.out, 1.5], [AT.sail, 6.5], [AT.bow, 5.5], [AT.speck, 8], [AT.bolt, 7], [AT.under, 3], [AT.eye - 0.6, 2.4], [AT.blow, 3.4], [AT.thrown, 3], [AT.lands + 0.4, 1.4], [AT.still, 1], [AT.falls, 1], [AT.falls + 1.2, 0.5]], t);
  const rough = smooth(AT.out, AT.sail, t), [cx, cz] = course(t);
  // One great sea lifts her: she goes over the top of it, and down its face as it grows.
  const past = track([[AT.sail, -14], [AT.bow, 1.5], [AT.speck, 17], [AT.bolt, 42]], t), tall = track([[AT.sail + 0.3, 0], [AT.bow, 13], [AT.speck, 34], [AT.speck + 0.45, 32], [AT.bolt - 0.05, 0]], t), wide = track([[AT.bow, 15], [AT.speck, 48]], t);
  return {
    wave: [[0.2, 0.98, 74, h], [-0.55, 0.83, 29, h * lerp(0.36, 0.3, rough)], [0.85, 0.5, 13, h * lerp(0.14, 0.11, rough)]],
    pace: (ran(t) + rock * 0.55) / Math.max(0.01, lived(t) + rock), peak: lerp(0.45, 0.85, rough),
    hill: [cx - HILL_WAY[0] * past, cz - HILL_WAY[1] * past, wide, tall], hillWay: [HILL_WAY[0], HILL_WAY[1], lerp(60, 150, smooth(AT.bow, AT.speck, t))],
  };
}

/** The throw: from where she was, over the water, to where the great wave will stand over her. */
const flown = (t: number): { k: number; at: V3 } => {
  const k = 2 * clamp((t - AT.thrown) / (AT.lands - AT.thrown));
  return { k, at: [9.7 * k, 8.6 * k - 4.3 * k * k, 2 * k] };
};

/** The wave with the eye in it, which goes down as it throws her; its water draws back and stands up again as the great wave. */
export function wall(t: number): Wall | null {
  if (t < AT.under + 0.5 || t >= AT.broke + 0.3) return null;
  const [ax, az] = ANCHOR.wall, back = smooth(AT.thrown + 0.2, AT.lands + 0.35, t), fall = clamp((t - AT.falls) / (AT.broke - AT.falls)), down = smooth(0.35, 1, fall);
  const open = track([[AT.eye, 0], [AT.eye + 0.4, 1], [AT.arm + 0.2, 0.92], [AT.look - 0.3, 1], [AT.look + 0.1, 0.72], [AT.thrown, 0.66], [AT.thrown + 0.25, 0]], t);
  return {
    at: [ax + lerp(9.1, 17, back), lerp(-3, -1, back), az + lerp(-41.8, -93, back) + 26 * easeIn(fall, 1.8)], yaw: 0,
    tall: track([[AT.under + 0.5, 1], [AT.eye - 0.35, 38], [AT.eye + 0.8, 43.5], [AT.thrown, 43.5], [AT.rises + 0.25, 24], [AT.lands - 0.2, 30], [AT.lands + 0.75, 56], [AT.still, 71], [AT.falls, 74]], t) * (1 - 0.9 * down), long: lerp(97, 172, back), fall: lerp(0.3, 0.42, back),
    curl: track([[AT.under + 0.5, 0.1], [AT.eye + 0.2, 0.64], [AT.thrown, 0.7], [AT.rises + 0.2, 0.12], [AT.lands, 0.2], [AT.still, 0.93], [AT.falls, 1.02]], t) + easeIn(fall, 1.6) * 0.45,
    seed: lerp(2.2, 0.9, back), foam: lerp(0.75, 0.62, back),
    eye: open > 0 ? { u: 0.075, v: 0.4, r: 10.3, open, glow: 0.62, look: [track([[AT.eye + 0.4, 0.45], [AT.arm - 0.4, 0.45], [AT.arm - 0.15, -0.42]], t), track([[AT.eye + 0.4, 0.1], [AT.arm - 0.4, 0.1], [AT.arm - 0.15, -0.5]], t)], beast: smooth(AT.eye - 0.3, AT.eye + 0.25, t) * smooth(AT.lands, AT.thrown, t) } : null,
  };
}

/** How far round she stands: away from us and to the right in the night; the wind lays her on her way across the picture. */
const heading = (t: number): number => track([[AT.wind, 2.75], [AT.sail, 2.0], [AT.speck, 1.85], [AT.eye, 1.98], [AT.thrown, 1.95], [AT.lands, 1.95]], t);

/** Her, at `t`. */
export function boat(t: number, rock = 0, s: Seas = seas(t, rock), w: Wall | null = wall(t)): BoatPose {
  const [cx, cz] = course(t), fly = flown(t), x = cx + fly.at[0], z = cz + fly.at[2], yaw = heading(t), T = lived(t) + rock, l = lies(s, T, x, z, yaw);
  let { y, pitch } = l;
  if (w) {
    const f = onWall(w, profile(w.curl), x, z), k = smooth(2, 20, w.tall);
    y = lerp(y, Math.max(y, f.y), k);
    // (Her heading lies across the wave: it heels her more than it tips her.)
    pitch = pitch - f.pitch * 0.25 * k;
  }
  // Off the top of the sea, bow first; and thrown.
  const off = clamp((t - AT.bow + 0.35) / 1), leap = off > 0 && off < 1 ? Math.sin(Math.PI * off) : 0, u = fly.k / 2, spin = u > 0 && u < 1 ? Math.sin(Math.PI * u) : 0;
  return {
    at: [x, y - 0.02 + leap * 1.7 + fly.at[1], z], yaw,
    pitch: pitch - leap * 0.5 - (u > 0 && u < 1 ? 0.75 * (1 - u * 1.7) * smooth(0, 0.12, u) * smooth(1, 0.8, u) : 0), roll: l.roll + leap * 0.22 + spin * 1.15,
    fill: 0.5 + track([[AT.wind - 0.3, 0], [AT.sail - 0.05, 0.05], [AT.sail + 0.12, 1.25], [AT.bow, 0.9], [AT.blow, 0.75], [AT.blow + 0.5, 0.1]], t),
    fall: clamp((t - AT.blow - 0.04) / 0.72) ** 1.7, up: t > AT.pass[2] - 0.6,
    // Her lantern, when the mast goes: out of the air and into the hand of one of the two.
    hand: smooth(AT.blow + 0.12, AT.blow + 0.85, t),
  };
}

/** One of the kraken's arms: which, where it comes out of the water, how it is turned and leans, how long. `on`: in her own frame. */
export interface Limb { look: number; at: V3; yaw: number; lean: number; tall: number; aboard?: boolean }
const RING: readonly (readonly [number, number, number, number, number])[] = [
  [-21, -25, 47, 0, 0.3], [23, -34, 58, 1, 2.9], [-47, -58, 74, 2, -0.2], [52, -76, 88, 3, 3.3], [9, -96, 80, 5, 0.6], [-92, -110, 104, 4, 0.1], [104, -132, 112, 1, 2.7], [35, -14, 30, 4, 3.5], [-38, -9, 26, 3, 0.2],
];
const FAR: readonly (readonly [number, number, number, number, number])[] = [[-34, -60, 60, 0, 0.4], [44, -74, 74, 1, 2.9], [90, -120, 90, 3, 3.2], [-88, -110, 84, 2, 0]];
/** It is one beast: it stands round her in the night, goes under as she runs, is there again in the lightning, and comes out of the wave for her. */
export function limbs(t: number): Limb[] {
  const out: Limb[] = [];
  const ring = track([[5.4, 0], [7.1, 0.075], [9.2, 0.075], [10.9, 1], [AT.wind - 0.2, 1], [AT.sail + 0.3, -0.1]], t), stir = smooth(AT.out, AT.wind, t);
  if (ring > 0) RING.forEach(([x, z, h, look, yaw], i) => out.push({ look, at: [x, -h * (1 - ring) - h * 0.03 * ring, z], yaw: yaw + (0.05 + 0.25 * stir) * wander(t * (0.5 + 0.5 * stir), i), lean: (0.02 + 0.12 * stir) * wander(t * 0.45, i + 5) + stir * 0.1, tall: h }));
  const far = track([[AT.speck + 0.5, 0], [AT.bolt - 0.05, 1], [AT.bolt + 1, 1], [AT.under + 0.2, 0]], t), [fx, fz] = ANCHOR.bolt;
  if (far > 0) FAR.forEach(([x, z, h, look, yaw], i) => out.push({ look, at: [fx + x, -h * (1.1 - 0.98 * far), fz + z], yaw, lean: 0.05 * Math.sin(t * 3 + i), tall: h }));
  const [cx, cz] = course(t), y = 0;
  // From the water behind her: it stands over the whole picture, leans, and comes down.
  const come = track([[AT.eye + 0.5, 0], [AT.arm - 0.05, 1], [AT.blow + 0.25, 1], [AT.blow + 1.1, 0]], t), down = easeIn((t - AT.arm - 0.08) / (AT.blow - AT.arm - 0.08), 2.4);
  if (come > 0) out.push({ look: 3, at: [cx - 0.6, y - 9 - 32 * (1 - come), cz - 11], yaw: -1.42 + 0.14 * down, lean: lerp(0.34, -0.5, down) - 0.35 * smooth(AT.blow, AT.blow + 0.7, t), tall: 38 });
  const more = track([[AT.eye + 0.3, 0], [AT.arm, 1], [AT.look, 1], [AT.thrown + 0.7, 0]], t);
  if (more > 0) out.push({ look: 1, at: [cx - 24, y - 8 - 42 * (1 - more), cz - 25], yaw: -0.4, lean: 0.12 + 0.05 * Math.sin(t * 1.7), tall: 46 }, { look: 2, at: [cx + 27, y - 8 - 48 * (1 - more), cz - 27], yaw: 3.4, lean: 0.05 - 0.05 * Math.sin(t * 1.4), tall: 52 });
  // Over her rail, across the lens, and away along her side.
  const grip = track([[AT.arm + 0.1, 0], [AT.blow, 1], [AT.cups - 0.5, 1], [AT.cups, 0]], t), g = t - AT.blow;
  if (grip > 0) out.push({ look: 4, at: [3.4 - clamp(g, 0, 0.9) * 3.4, -5 - 9 * (1 - grip), -2.2], yaw: 0.5, lean: -0.12 - 0.5 * clamp(g, 0, 1), tall: 12, aboard: true });
  const pass = track([[AT.cups - 0.75, 0], [AT.cups - 0.2, 1], [AT.look - 0.55, 1], [AT.look - 0.1, 0]], t), q = smooth(AT.cups - 0.75, AT.look - 0.2, t);
  if (pass > 0) out.push({ look: 5, at: [-3.9 + q * 2.4, -3.5 - 9 * (1 - pass), 3.4 - q * 0.6], yaw: 0.35, lean: -0.75 + q * 0.2, tall: 13, aboard: true });
  // And the one that throws her.
  const toss = track([[AT.look - 0.4, 0], [AT.thrown, 1], [AT.lands - 0.5, 1], [AT.lands + 0.3, 0]], t), f = smooth(AT.thrown - 0.15, AT.lands - 0.5, t);
  if (toss > 0) out.push({ look: 0, at: [course(AT.thrown)[0] - 3.1, -5.4 - 14 * (1 - toss), course(AT.thrown)[1] - 5.7], yaw: 0.12, lean: lerp(0.2, -0.36, f), tall: 17.7 });
  return out;
}

/** What goes by under her, out of the storm's side and on into the wave: x, z, its heading, its length (0: none). */
export function beast(t: number): [number, number, number, number] {
  if (t < AT.bolt + 0.9 || t > AT.eye - 0.7) return [0, 0, 0, 0];
  const [cx, cz] = course(AT.under + 0.3), k = (t - AT.under - 0.3) / 1.5;
  return [cx - 2 + 24 * k, cz - 4 - 22 * k - 8 * Math.max(0, k) ** 2, 2.25 + 0.3 * clamp(k, -1, 1), 100];
}

/** The pupil's place in the world, for the eye to go to. */
function gaze(): V3 {
  const w = wall(AT.look)!, p = wallAt(w, profile(w.curl), 0.075, 0.4), [cx, cz] = course(AT.look);
  return [p[0] - cx, p[1], p[2] - cz];
}
/** The way of the eye: from her (where she would be with no throw), what it looks toward, its lens, its lean. The pictures are what it passes. */
const KEYS: readonly (readonly [number, V3, V3, number, number])[] = [
  // Far off and low; close behind them; drawn back, when there is something to draw back from.
  // (Until the great lamp is up she is in the very middle: the picture may still be turned the other way round, ./trailer.ts.)
  [0, [7, 4.2, 40], [-10.5, 21, -60], 50, 0], [2.3, [6.6, 4.2, 39.4], [-10, 21, -60], 50, 0], [4.7, [5.9, 4, 38], [-26, 21, -60], 50, 0], [7.4, [3.2, 2.55, 9], [-7, 3.6, -40], 52, 0], [8.7, [2.9, 2.55, 8.6], [-7, 3.8, -40], 52, 0], [11, [5.7, 5, 34], [-3, 20, -30], 63, -2.5], [AT.out, [6, 5.4, 37], [-3, 21, -30], 64, -3], [AT.wind, [5.7, 4.7, 32], [-3, 18, -30], 64, -4],
  // The sail cracks full. The bow leaves the water. A speck on a hillside.
  [AT.sail, [3.3, 1, 3.5], [-0.2, 1.75, -0.3], 62, -14], [AT.sail + 0.6, [2.9, 0.7, 3.4], [-0.1, 1.7, -0.3], 63, -9], [AT.bow - 0.15, [2.7, -1.5, 3.1], [0.4, 0.8, -0.3], 72, 10], [AT.bow + 0.45, [2.7, -1.2, 3.6], [0.2, 0.9, -0.3], 72, 7], [AT.speck - 0.1, [30, 56, 60], [-2, -11, -6], 54, -10], [AT.speck + 0.5, [26, 50, 60], [-2, -9, -6], 55, -6],
  // Lightning draws the sky. Something under her.
  [AT.bolt + 0.05, [-6, 1.8, 13.5], [-3, 11, -20], 80, 5], [AT.bolt + 0.85, [-5.4, 1.9, 13], [-3, 10.5, -20], 80, 7], [AT.under - 0.1, [3.4, 50, 15], [0, 0, -1], 56, 14], [AT.under + 0.7, [2.4, 52, 14], [1, 0, -3], 56, 9],
  // The eye in the wave. The arm comes down. The mast goes. Cups go by.
  [AT.eye - 0.3, [-6.8, 1.9, 16.5], [10.3, 12.5, -31], 62, -5], [AT.arm - 0.5, [-5.6, 1.6, 14.6], [10, 12.2, -31], 62, -3], [AT.arm + 0.15, [1.5, 0.9, 7.2], [-0.3, 5, -4], 82, 5], [AT.blow, [2.6, 0.85, 5.6], [-0.2, 3.4, -4], 82, -4], [AT.blow + 0.45, [3.8, 0.8, 2.9], [0.05, 1.45, -0.3], 72, 10], [AT.blow + 0.95, [2.9, 1, 3.9], [0, 1.35, -0.3], 70, 6], [AT.cups, [-1.7, 1.1, 3.1], [1, 1.1, -0.9], 64, -8], [AT.cups + 0.4, [-2.4, 1, 3.2], [1, 1.2, -1.2], 62, -7],
  // Its eye, close, over them. Thrown. The great wave: it stands up, and up; is still; falls.
  [AT.look - 0.05, [-3, 1, 9], [NaN, 0, 0], 27, 7], [AT.look + 0.3, [-2.9, 1, 9.4], [NaN, 0, 0], 26, 8], [AT.thrown + 0.5, [4.6, 4.1, 12], [8, 4.9, 0.6], 64, 9], [AT.lands - 0.12, [11.8, 1.1, 15.5], [17.6, 2.6, 1], 63, 5], [AT.lands + 0.6, [14, 1.9, 22], [17, 11, -33], 62, 3], [AT.still, [15.4, 2.2, 23.6], [16.6, 20.5, -33], 71, 1], [AT.falls, [15.7, 2.3, 23.4], [16.6, 22.5, -33], 73, 0], [AT.falls + 1, [15.8, 2.3, 23.2], [16.6, 22.5, -33], 73, 0],
];
const DEG = Math.PI / 180;
interface Stop { t: number; v: number[] }
let stops: Stop[] | null = null;
/** (What it looks at is kept as a way to look, so that it turns evenly from a thing at hand to one far off.) */
const laid = (): Stop[] => (stops ??= KEYS.map(([t, e, a, fov, roll]) => {
  const at = Number.isNaN(a[0]) ? gaze() : a, d = unit([at[0] - e[0], at[1] - e[1], at[2] - e[2]]);
  return { t, v: [...e, Math.atan2(d[0], -d[2]) / DEG, Math.asin(d[1]) / DEG, fov, roll] };
}));
function along(t: number): number[] {
  const s = laid(), n = s.length;
  let i = 0;
  while (i < n - 2 && t >= s[i + 1]!.t) i++;
  const a = s[i]!, b = s[i + 1]!, p = s[i - 1], q = s[i + 2], h = b.t - a.t, u = clamp((t - a.t) / h), u2 = u * u, u3 = u2 * u;
  // (Through every stop without stopping, and never past one it turns back at.)
  const slope = (l: Stop | undefined, m: Stop, r: Stop | undefined, c: number): number => {
    if (!l || !r) return 0;
    const x = (m.v[c]! - l.v[c]!) / (m.t - l.t), y = (r.v[c]! - m.v[c]!) / (r.t - m.t);
    return x * y <= 0 ? 0 : (3 * (l.t - m.t + m.t - r.t)) / ((2 * (r.t - m.t) + (m.t - l.t)) / -x + ((r.t - m.t) + 2 * (m.t - l.t)) / -y);
  };
  return a.v.map((va, c) => (2 * u3 - 3 * u2 + 1) * va + (u3 - 2 * u2 + u) * h * slope(p, a, b, c) + (3 * u2 - 2 * u3) * b.v[c]! + (u3 - u2) * h * slope(a, b, q, c));
}

/** How much the picture shakes: at the sail, the bolt, the arm, the throw, the fall; never while the wave stands. */
const shakes = (t: number): number => track([[AT.wind, 0], [AT.sail, 0.05], [AT.speck - 0.6, 0.04], [AT.speck, 0], [AT.bolt - 0.02, 0], [AT.bolt + 0.03, 0.12], [AT.bolt + 0.9, 0.02], [AT.eye, 0.02], [AT.eye + 0.3, 0.07], [AT.arm, 0.04], [AT.blow - 0.03, 0.12], [AT.blow, 0.24], [AT.blow + 0.8, 0.05], [AT.thrown, 0.04], [AT.thrown + 0.08, 0.2], [AT.lands, 0.12], [AT.still - 0.5, 0.05], [AT.still, 0.015], [AT.falls, 0]], t);

/** The eye at `t`: over the water always, and her lantern (`lamp`, in the world) always in the picture. `aspect`: how wide the picture is for its height. */
export function eyeAt(t: number, lamp: V3, aspect: number, rock = 0, s: Seas = seas(t, rock)): Eye {
  const [ex, ey, ez, az, up, fov, roll] = along(t) as [number, number, number, number, number, number, number], [cx, cz] = course(t), T = lived(t) + rock;
  // (It rides as she does, but slower: the mean of the water under her about now.)
  let ride = 0;
  for (let i = -3; i <= 3; i++) ride += seaAt(seas(t + i * 0.16, rock), lived(t + i * 0.16) + rock, ...course(t + i * 0.16)) / 7;
  // (And up the foot of the wave, as she goes.)
  const w = wall(t), prof = w && profile(w.curl), foot = (px: number, pz: number): number => (w && prof ? Math.max(0, onWall(w, prof, px, pz).y) * smooth(2, 20, w.tall) : 0), fly = flown(t).at;
  ride += foot(cx + fly[0], cz + fly[2]);
  const k = shakes(t), x = cx + ex + wander(t * 14, 1) * k, z = cz + ez + wander(t * 13, 3) * k, over = Math.max(seaAt(s, T, x, z), foot(x, z)) + 0.55, y0 = ride + ey + wander(t * 15, 2) * k, y = y0 > over + 1 ? y0 : over + (y0 > over - 1 ? (y0 - over + 1) ** 2 / 4 : 0);
  // Turned no further than leaves her light inside the picture's edge.
  const tall = Math.tan((fov * DEG) / 2) * (aspect < 1.15 ? Math.min(1.7, Math.sqrt(1.15 / aspect) * 1.06) : 1), d: V3 = [lamp[0] - x, lamp[1] - y, lamp[2] - z], flat = Math.hypot(d[0], d[2]);
  const side = Math.atan(tall * aspect * (aspect < 1.15 ? 0.66 : 0.8)) / DEG, high = Math.atan(tall * 0.8) / DEG, la = Math.atan2(d[0], -d[2]) / DEG, lu = Math.atan2(d[1], flat) / DEG;
  const u = clamp(up, lu - high, lu + high), steep = 1 - smooth(50, 65, Math.abs(u)), off = ((la - az + 540) % 360) - 180, a = az + (Math.abs(off) > side ? (off - Math.sign(off) * side) * steep : 0);
  const c = Math.cos(u * DEG);
  return { eye: [x, y, z], at: [x + Math.sin(a * DEG) * c * 10, y + Math.sin(u * DEG) * 10, z - Math.cos(a * DEG) * c * 10], fov, roll, near: 0.08, far: 5000 };
}
