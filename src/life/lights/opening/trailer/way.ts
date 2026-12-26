// The opening film's one world, in numbers (Slice 09): where she is, what the sea does, where the kraken's arms and the great wave
// stand, and the one unbroken way the eye goes through it all, each a function of the film's clock. Pure. Owner: Slice.
//
// Nothing here starts afresh: no shot has a boat, a sea or a sky of its own. She sails to the right the whole film; the eye always looks
// toward the dead lamp, so the tower and the storm that opens over it keep their place behind her.

import { bent, type Bent, curve, standing } from '../../films/ink/arm';
import { add, clamp, cross, dot, lerp, mix3, pose, smooth, sub, unit, type Eye, type V3, wander } from '../../films/ink/maths';
import { lies, seaAt, type Seas } from '../../films/ink/sea';
import { back, onWall, overAt, profile, type Wall, wallAt } from '../../films/ink/water';
import { boatM, type BoatPose, ofBoat } from './crew';

/**
 * Seconds of the film. The night: her lantern, the great lamp up, its three passes close together, it falters, it is out. The storm: the sail
 * cracks full, the bow leaves the water, a speck on a hillside, lightning, something under her, the eye. Then one action (Slice 10): an arm
 * comes down on the mast; another is over her rail, closes, has her; she hangs before the eye; it draws back, and lets her go; she lands on
 * the great wave, is carried up it, looks over its lip; goes down inside it as it falls; and it is round her, broken.
 */
export const AT = {
  lantern: 0.5, lit: [1.1, 1.8], pass: [2.3, 3.55, 4.8], falter: 5.4, out: 5.95,
  wind: 6.8, sail: 7.6, bow: 8.8, speck: 10.5, bolt: 11.5, under: 13, eye: 15.1, arm: 16.2, blow: 17.1,
  coil: 17.8, grip: 18.8, hang: 20.3, draw: 21.15, thrown: 21.65, lands: 22.45, top: 24.8, over: 25.2, falls: 26.3, broke: 27.2,
} as const;

export type Points = readonly (readonly [number, number])[];
/** A line through points, level at the first and the last, never past any of them (eased from each to the next). */
export function track(p: Points, t: number): number {
  if (t <= p[0]![0]) return p[0]![1];
  for (let i = 1; i < p.length; i++) if (t < p[i]![0]) return lerp(p[i - 1]![1], p[i]![1], smooth(p[i - 1]![0], p[i]![0], t));
  return p.at(-1)![1];
}

/** The same through many numbers at once, never stopping at a point it passes through, and never past one it turns back at. */
export interface Stop { t: number; v: readonly number[] }
export function through(s: readonly Stop[], t: number): number[] {
  const n = s.length;
  let i = 0;
  while (i < n - 2 && t >= s[i + 1]!.t) i++;
  const a = s[i]!, b = s[i + 1]!, p = s[i - 1], q = s[i + 2], h = b.t - a.t, u = clamp((t - a.t) / h), u2 = u * u, u3 = u2 * u;
  const slope = (l: Stop | undefined, m: Stop, r: Stop | undefined, c: number): number => {
    if (!l || !r) return 0;
    const x = (m.v[c]! - l.v[c]!) / (m.t - l.t), y = (r.v[c]! - m.v[c]!) / (r.t - m.t);
    return x * y <= 0 ? 0 : (3 * (l.t - m.t + m.t - r.t)) / ((2 * (r.t - m.t) + (m.t - l.t)) / -x + ((r.t - m.t) + 2 * (m.t - l.t)) / -y);
  };
  return a.v.map((va, c) => (2 * u3 - 3 * u2 + 1) * va + (u3 - 2 * u2 + u) * h * slope(p, a, b, c) + (3 * u2 - 2 * u3) * b.v[c]! + (u3 - u2) * h * slope(a, b, q, c));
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
/** The film's own time as the water and all that lives in it has it. */
export const lived = summed([[0, 1], [AT.thrown, 1], [AT.lands, 1.3], [MOST, 1.3]]);
const ran = summed([[0, 0.55], [AT.wind, 0.55], [AT.sail + 0.6, 1.15], [AT.bolt, 1.15], [AT.eye, 0.9], [MOST, 1.1]]);
const sailed = summed([[0, 0], [AT.wind, 0], [AT.sail + 0.4, 5], [AT.bolt, 6], [AT.under, 3.4], [AT.eye, 1], [AT.blow, 0.7], [AT.grip, 0], [MOST, 0]]);

/** Her course over the water, without the throw. */
const course = (t: number): [number, number] => [sailed(t) * 0.97, sailed(t) * -0.24];
const ANCHOR = { bolt: course(AT.bolt + 0.4), wall: course(AT.eye + 0.6) } as const;

const HILL_WAY = [0.6, 0.8] as const;
/** The sea at `t`; `rock`: seconds more of the night's swell (the clock waited, the water did not). */
export function seas(t: number, rock = 0): Seas {
  const h = track([[0, 1.5], [AT.out, 1.5], [AT.sail, 6.5], [AT.bow, 5.5], [AT.speck, 8], [AT.bolt, 7], [AT.under, 3], [AT.eye - 0.6, 2.4], [AT.blow, 3.2], [AT.thrown, 3], [AT.lands + 0.4, 3], [AT.top, 7], [AT.over, 7], [AT.falls + 0.3, 1.6], [AT.falls + 1.2, 0.5]], t);
  const rough = smooth(AT.out, AT.sail, t), [cx, cz] = course(t);
  // One great sea lifts her: she goes over the top of it, and down its face as it grows.
  const past = track([[AT.sail, -14], [AT.bow, 1.5], [AT.speck, 17], [AT.bolt, 42]], t), tall = track([[AT.sail + 0.3, 0], [AT.bow, 13], [AT.speck, 34], [AT.speck + 0.45, 32], [AT.bolt - 0.05, 0]], t), wide = track([[AT.bow, 15], [AT.speck, 48]], t);
  return {
    wave: [[0.2, 0.98, 74, h], [-0.55, 0.83, 29, h * lerp(0.36, 0.3, rough)], [0.85, 0.5, 13, h * lerp(0.14, 0.11, rough)]],
    pace: (ran(t) + rock * 0.55) / Math.max(0.01, lived(t) + rock), peak: lerp(0.45, 0.85, rough),
    hill: [cx - HILL_WAY[0] * past, cz - HILL_WAY[1] * past, wide, tall], hillWay: [HILL_WAY[0], HILL_WAY[1], lerp(60, 150, smooth(AT.bow, AT.speck, t))],
  };
}

/** The wave with the eye in it: it stands till it has had her in its hand, and goes down into the greater one as its arm swings. */
export function wall(t: number): Wall | null {
  if (t < AT.under + 0.5 || t >= AT.draw + 0.36) return null;
  const [ax, az] = ANCHOR.wall, back = smooth(AT.grip, AT.hang, t);
  const open = track([[AT.eye, 0], [AT.eye + 0.4, 1], [AT.arm + 0.2, 0.92], [AT.hang - 0.4, 1], [AT.draw - 0.3, 1], [AT.draw - 0.05, 0.6], [AT.draw + 0.2, 0.3]], t);
  return {
    // (It goes down whole, as it is.)
    at: [ax + 9.1, track([[AT.draw, -3], [AT.draw + 0.36, -66]], t), az - 41.8], yaw: 0, ragged: { k: 0.85, bend: 26, run: 2.6 + t * 0.4 },
    tall: track([[AT.under + 0.5, 1], [AT.eye - 0.35, 38], [AT.eye + 0.8, 43.5]], t), long: lerp(97, 74, back), fall: lerp(0.3, 0.42, back),
    curl: track([[AT.under + 0.5, 0.1], [AT.eye + 0.2, 0.64], [AT.grip, 0.7], [AT.hang, 0.5]], t), seed: 2.2, foam: 0.75, white: smooth(AT.draw + 0.2, AT.draw + 0.1, t),
    eye: open > 0 ? {
      u: 0.075 * (97 / lerp(97, 74, back)), v: 0.4, r: 10.3, open, glow: 0.62, beast: smooth(AT.eye - 0.3, AT.eye + 0.25, t),
      look: [track([[AT.eye + 0.4, 0.45], [AT.arm - 0.4, 0.45], [AT.arm - 0.15, -0.42], [AT.grip, -0.42], [AT.hang - 0.2, -0.5]], t), track([[AT.eye + 0.4, 0.1], [AT.arm - 0.4, 0.1], [AT.arm - 0.15, -0.5], [AT.grip, -0.5], [AT.hang - 0.2, -0.12]], t)],
    } : null,
  };
}
/** The great wave: it is coming from the first blow on, behind the beast and higher than it; it never stops. */
export function tide(t: number): Wall | null {
  if (t < AT.arm + 0.2 || t >= AT.broke + 0.3) return null;
  const [ax, az] = ANCHOR.wall, fall = clamp((t - AT.falls) / (AT.broke - AT.falls)), down = smooth(0.04, 0.72, fall);
  return {
    at: [ax + 12, -2, az + through(TIDE, t)[0]!], yaw: 0,
    tall: track([[AT.arm + 0.2, 1], [AT.blow, 34], [AT.hang, 88], [AT.lands, 76], [AT.top, 44], [AT.over + 0.2, 38], [AT.falls, 11]], t) * (1 - 0.9 * down), long: 340, fall: 1, ragged: { k: track([[AT.hang, 0.5], [AT.lands, 0.6], [AT.top - 0.4, 1], [AT.falls, 1]], t), bend: 95, run: t * 1.5 },
    curl: track([[AT.blow, 0.2], [AT.hang, 0.5], [AT.lands + 0.4, 0.5], [AT.top - 0.3, 0.14], [AT.over - 0.2, 0.2], [AT.falls - 0.1, 1.1], [AT.falls, 1.12]], t) + 0.3 * fall, seed: 0.9, foam: 0.62, foot: track([[AT.top - 0.5, -5], [AT.top, 0.4], [AT.over, 2.4], [AT.falls - 0.2, 1.8], [AT.falls + 0.2, -3]], t), over: smooth(AT.top - 0.5, AT.top + 0.1, t),
  };
}
const TIDE: readonly Stop[] = ([[AT.arm, -205], [AT.hang, -150], [AT.thrown, -122], [AT.lands, -104], [AT.top, -52], [AT.falls, -14], [AT.falls + 0.4, -4.5], [AT.broke, -3], [AT.broke + 1, -6]] as const).map(([t, z]) => ({ t, v: [z] }));

/** A point of the great wave's face, the way straight out of it, the way up it. */
function onFace(w: Wall, u: number, v: number): { at: V3; out: V3; up: V3 } {
  const p = profile(w.curl), at = wallAt(w, p, u, v), a = wallAt(w, p, u + 0.004, v), up = unit(sub(wallAt(w, p, u, v + 0.03), wallAt(w, p, u, Math.max(0, v - 0.03))));
  return { at, up, out: unit(cross(unit(sub(a, at)), up)) };
}

/** How far round she stands: away from us and to the right in the night; the wind lays her on her way across the picture. */
const heading = (t: number): number => track([[AT.wind, 2.75], [AT.sail, 2.0], [AT.speck, 1.85], [AT.eye, 1.98]], t);

/** Her, held: from where the sea had her, x, y, z; the way her bow points; the way her mast stands. Down as it closes; up; before the eye; drawn back; let go. */
const HELD: readonly Stop[] = ([
  [AT.grip - 0.12, 0, 0, 0, 0.93, 0, -0.37, 0, 1, 0], [AT.grip + 0.1, -0.1, -0.55, 0.1, 0.9, -0.2, -0.36, 0.1, 0.95, 0.2], [AT.grip + 0.5, 0.9, 4.2, -2.4, 0.78, 0.55, -0.3, -0.45, 0.8, 0.3], [AT.hang - 0.35, 5.6, 14.6, -8.8, 0.86, 0.42, -0.1, -0.3, 0.8, 0.5],
  [AT.hang, 6.4, 14.1, -9.6, 0.9, 0.12, 0.1, -0.1, 0.84, 0.52], [AT.draw, 6.7, 13.5, -9.8, 0.92, 0, 0.18, 0, 0.86, 0.5], [AT.thrown - 0.22, 0.6, 8.6, -1.6, 0.7, -0.4, 0.5, 0.3, 0.9, 0.1], [AT.thrown, 5, 23, -14, 0.5, 0.8, -0.35, -0.7, 0.45, 0.4],
] as const).map(([t, ...v]) => ({ t, v }));
/** Where on the great wave she is: across it, up it. */
const RIDE: readonly Stop[] = ([[AT.lands, 0.001, 0.31], [AT.lands + 0.3, 0.002, 0.285], [AT.lands + 1.2, 0.01, 0.42], [AT.top - 0.15, 0.018, 0.61], [AT.top + 0.2, 0.021, 0.68], [AT.over + 0.3, 0.024, 0.7], [AT.falls, 0.03, 0.71]] as const).map(([t, u, v]) => ({ t, v: [u, v] }));

/** Turned so that her bow points along `fwd` and her mast stands as near `up` as it can. */
function turned(fwd: V3, up: V3): { yaw: number; pitch: number; roll: number } {
  const f = unit(fwd), x = unit(cross(up, f)), y = cross(f, x);
  return { yaw: Math.atan2(f[0], f[2]), pitch: -Math.asin(clamp(f[1], -1, 1)), roll: Math.atan2(x[1], y[1]) };
}
const axes = (yaw: number, pitch: number, roll: number): { fwd: V3; up: V3 } => {
  const m = pose(0, 0, 0, yaw, pitch, roll);
  return { fwd: [m[8]!, m[9]!, m[10]!], up: [m[4]!, m[5]!, m[6]!] };
};
/** Her on the great wave: along it and up it, lying on its face; from its top on she stands on its lip, her bow to the shore, and goes down with it. */
interface Ridden { at: V3; fwd: V3; up: V3 }
function riding(t: number): Ridden {
  const w = tide(t)!, [u, v] = through(RIDE, t) as [number, number], f = onFace(w, u, v), rise = track([[AT.lands, 0.35], [AT.lands + 0.8, 0.75], [AT.top, 0.5], [AT.over, 0.1], [AT.over + 0.5, -0.6], [AT.falls, -0.35]], t), rock = 0.09 * wander(t * 2.3, 5);
  const lip = smooth(AT.top - 1, AT.top + 0.1, t), dive = track([[AT.over, 0.02], [AT.over + 0.55, 0.5], [AT.falls, 0.15]], t), up = unit(mix3(unit(add(f.out, [0, 1, 0], 0.18 + 0.1 * wander(t * 2.9, 8))), [0.06 * wander(t * 2.4, 6), 1, dive], lip));
  // (On its top; and as it curls, right over the top of it, on its back.)
  const round = lip * smooth(0.25, 0.95, w.curl), top = round > 0 ? wallAt(w, back(w.curl), u, 0.33, true) : f.at;
  const on = mix3(f.at, top, round), at: V3 = lip > 0 ? [on[0], lerp(on[1], Math.max(on[1], overAt(w, on[0], on[2])), lip), on[2]] : on;
  return { at: add(at, up, 0.12 + track([[AT.top - 0.6, 0], [AT.top - 0.2, 1.3], [AT.top, 1], [AT.top + 0.4, 0]], t)), fwd: unit(mix3(unit(add([1, 0, 0], f.up, rise + rock)), [0.35, -dive, 1], lip)), up };
}

/** The same, evened: no step in how fast she goes, however the wave throws its lip; never under the water. Reckoned once. */
const RATE = 60, RODE = Math.round((AT.broke + 0.25 - AT.lands) * RATE);
let rode: Ridden[] | null = null;
function reckoned(): Ridden[] {
  const raw = Array.from({ length: RODE + 1 }, (_, i) => riding(AT.lands + i / RATE));
  const even = (r: readonly V3[], wide: number): V3[] => r.map((_, i) => {
    const s = Math.min(wide * RATE, i / 2.5 + 0.01, (RODE - i) / 2.5 + 0.01), n = Math.ceil(s * 2.5), o: [number, number, number] = [0, 0, 0];
    let k = 0;
    for (let j = Math.max(0, i - n); j <= Math.min(RODE, i + n); j++) {
      const g = Math.exp(-0.5 * ((j - i) / s) ** 2);
      k += g;
      for (const d of [0, 1, 2] as const) o[d] += g * r[j]![d];
    }
    return [o[0] / k, o[1] / k, o[2] / k];
  });
  const at = even(raw.map((r) => r.at), 0.15).map((p, i): V3 => {
    // (On its face she is kept clear of it, on its top over it: between the two, some of each.)
    const t = AT.lands + i / RATE, out = 0.7 * smooth(AT.top - 1.1, AT.top - 0.7, t) * (1 - smooth(AT.top - 0.3, AT.top, t)), k = smooth(AT.top - 0.4, AT.top + 0.05, t);
    return [p[0], k > 0 ? lerp(p[1], Math.max(p[1], overAt(tide(t)!, p[0], p[2]) + 0.12), k) : p[1], p[2] + out];
  }), kept = even(at, 0.05), fwd = even(raw.map((r) => r.fwd), 0.12), up = even(raw.map((r) => r.up), 0.12);
  return raw.map((_, i) => ({ at: kept[i]!, fwd: unit(fwd[i]!), up: unit(up[i]!) }));
}
function ridden(t: number): Ridden {
  const r = (rode ??= reckoned()), f = clamp((t - AT.lands) * RATE, 0, RODE - 1e-6), i = Math.floor(f), a = r[i]!, b = r[i + 1]!, k = f - i;
  return { at: mix3(a.at, b.at, k), fwd: unit(mix3(a.fwd, b.fwd, k)), up: unit(mix3(a.up, b.up, k)) };
}

/** How high the lip under her stands as it goes down. */
export const lipAt = (t: number): number => (tide(t) ? ridden(t).at[1] : 0);

/** Her, at `t`. */
export function boat(t: number, rock = 0, s: Seas = seas(t, rock), w: Wall | null = wall(t)): BoatPose {
  const [cx, cz] = course(t), T = lived(t) + rock, yaw0 = heading(t), l = lies(s, T, cx, cz, yaw0);
  let { y, pitch } = l;
  if (w) {
    const f = onWall(w, profile(w.curl), cx, cz), k = smooth(2, 20, w.tall);
    y = lerp(y, Math.max(y, f.y), k);
    // (Her heading lies across the wave: it heels her more than it tips her.)
    pitch = pitch - f.pitch * 0.25 * k;
  }
  // Off the top of the sea, bow first; driven down as the mast is taken.
  const off = clamp((t - AT.bow + 0.35) / 1), leap = off > 0 && off < 1 ? Math.sin(Math.PI * off) : 0, hit = t > AT.blow ? Math.exp(-(t - AT.blow) * 3.2) * Math.cos((t - AT.blow) * 9) * smooth(AT.blow, AT.blow + 0.05, t) : 0;
  let at: V3 = [cx, y - 0.02 + leap * 1.7 - 0.5 * hit, cz], turn = { yaw: yaw0, pitch: pitch - leap * 0.5 + 0.1 * hit, roll: l.roll + leap * 0.22 - 0.42 * hit };
  const own = smooth(AT.grip - 0.12, AT.grip + 0.2, t);
  if (t >= AT.lands) {
    const r = ridden(Math.min(t, AT.falls));
    [at, turn] = [r.at, turned(r.fwd, r.up)];
  } else if (own > 0) {
    const sea = axes(turn.yaw, turn.pitch, turn.roll), land = ridden(AT.lands), h = through(HELD, Math.min(t, AT.thrown)), k = clamp((t - AT.thrown) / (AT.lands - AT.thrown)), from: V3 = [cx + h[0]!, h[1]! + lerp(y, 0.6, smooth(AT.grip, AT.hang, t)), cz + h[2]!];
    let fwd: V3 = [h[3]!, h[4]!, h[5]!], up: V3 = [h[6]!, h[7]!, h[8]!];
    // Through the air: over once as she goes, and flat to the wave as it has her.
    const fly = 9 * 4 * k * (1 - k), spin = Math.sin(Math.PI * k) * 1.5, c = Math.cos(spin), q = Math.sin(spin), a = unit(mix3(fwd, land.fwd, k)), b = unit(mix3(up, land.up, k));
    if (k > 0) [fwd, up] = [add([a[0] * c, a[1] * c, a[2] * c], b, q), add([b[0] * c, b[1] * c, b[2] * c], a, -q)];
    at = add(mix3(from, land.at, k), [0, fly, 0]);
    turn = turned(mix3(sea.fwd, fwd, own), mix3(sea.up, up, own));
  }
  return {
    at, ...turn,
    fill: 0.5 + track([[AT.wind - 0.3, 0], [AT.sail - 0.05, 0.05], [AT.sail + 0.12, 1.25], [AT.bow, 0.9], [AT.blow, 0.75], [AT.blow + 0.5, 0.1]], t),
    fall: clamp((t - AT.blow - 0.04) / 0.5) ** 1.5, up: t > AT.pass[1] && t < AT.arm,
    // Her lantern, when the mast goes: out of the air and into the hand of one of the two.
    hand: smooth(AT.blow + 0.12, AT.blow + 0.85, t),
  };
}

/** What stands in the sea of its own: which of the six, where, how high, how it is turned. */
const RING: readonly (readonly [number, number, number, number, number])[] = [
  [-21, -25, 47, 0, 0.3], [23, -34, 58, 1, 2.9], [-47, -58, 74, 2, -0.2], [52, -76, 88, 3, 3.3], [9, -96, 80, 5, 0.6], [-92, -110, 104, 4, 0.1], [104, -132, 112, 1, 2.7], [35, -14, 30, 4, 3.5], [-38, -9, 26, 3, 0.2],
];
const FAR: readonly (readonly [number, number, number, number, number])[] = [[-34, -60, 60, 0, 0.4], [44, -74, 74, 1, 2.9], [90, -120, 90, 3, 3.2], [-88, -110, 84, 2, 0]];

/** Under the eye, where the beast's arms come from (from her course). */
const ROOT: V3 = [18, -60, -13];
type Line = readonly V3[];
/**
 * The arm that takes her mast, posed: its line from the sea under the eye to its tip, about her. Up out of the sea; reared, its tip rolled back;
 * a breath, further back; the whip, which runs from its root to its tip; down across her; the tip strikes the sea; and it drags away with
 * what it has.
 */
const BLOW: readonly (readonly [number, Line])[] = [
  [AT.arm - 0.55, [[17, -10, -12], [16, -8, -11], [13, -7, -11], [10, -8, -11], [8, -9, -11]]],
  [AT.arm - 0.05, [[18, 5, -13], [17, 15, -12], [11, 22, -10], [5, 21, -8], [5, 16, -8]]],
  [AT.arm + 0.3, [[19, 6, -14], [20, 18, -13], [14, 29, -12], [5, 30, -11], [2, 24, -12]]],
  [AT.arm + 0.52, [[19, 6, -14], [21, 19, -14], [17, 31, -14], [8, 34, -14], [5, 28, -16]]],
  [AT.blow - 0.2, [[18, 6, -13], [16, 17, -11], [10, 22, -8], [3, 21, -7], [0, 26, -9]]],
  [AT.blow - 0.08, [[17, 6, -12], [13, 14, -9], [6, 14, -4], [0.5, 12, -1.6], [-3, 17, -2]]],
  [AT.blow, [[16, 6, -11], [12, 12, -8], [5, 7.5, -3], [0.4, 1.8, 0], [-2.8, 3.2, 3.6]]],
  [AT.blow + 0.1, [[16, 6, -11], [12, 11, -8], [4.8, 6, -3], [0.3, 1.2, 0.3], [-3.2, -0.8, 3.8]]],
  [AT.blow + 0.42, [[16, 6, -11], [12, 12, -9], [6, 8, -5], [2, 2.6, -1.4], [-0.6, 0.4, 1.4]]],
  [AT.blow + 0.95, [[17, 5, -12], [15, 11, -11], [10, 9, -9], [6.4, 2, -7], [5, -3, -6]]],
  [AT.blow + 1.6, [[18, -8, -13], [17, -4, -12], [14, -6, -11], [11, -9, -10], [9, -11, -9]]],
];
/** The arm that had her, as it lets go (the same six points). */
const HURL: readonly (readonly [number, Line])[] = [
  [AT.thrown - 0.1, [[20, 4, -11], [21, 18, -9], [17, 27, -8], [10, 26, -10], [6, 21, -12]]],
  [AT.thrown + 0.06, [[20, 5, -12], [21, 19, -12], [17, 30, -14], [9, 32, -17], [3.5, 26, -18]]],
  [AT.thrown + 0.22, [[19, 5, -13], [19, 19, -15], [14, 30, -20], [5, 32, -27], [-3, 28, -33]]],
  [AT.thrown + 0.5, [[18, 3, -14], [16, 14, -18], [10, 21, -25], [0, 19, -33], [-9, 10, -38]]],
  [AT.lands + 0.3, [[18, -12, -14], [15, -8, -18], [10, -10, -24], [2, -14, -30], [-5, -20, -34]]],
];
const hurlStops: readonly Stop[] = HURL.map(([t, l]) => ({ t, v: l.flat() }));
const blowStops: readonly Stop[] = BLOW.map(([t, l]) => ({ t, v: l.flat() }));

/** How the arm that has her lies about her hull: how many turns, how loose; a point of it, `a` round from her far rail, in her own frame. */
const HULL = { wide: 0.98, high: 0.86, mid: 0.06, from: 1.02, along: 1.62 } as const;
const about = (a: number, loose: number): V3 => [HULL.wide * (1 + loose) * Math.cos(a), HULL.mid + HULL.high * (1 + 0.9 * loose) * Math.sin(a) + loose * 0.8, HULL.from - (HULL.along * (a - Math.PI / 2)) / (2 * Math.PI)];
const ENTRY = 0.5;

/** The rest of it, while it has her: x, z (of her course), how high, which of the six, how it is turned, when it comes, how fast it writhes: slow far off, fast at hand. */
const CROWD: readonly (readonly [number, number, number, number, number, number, number])[] = [
  [-40, -8, 44, 2, -1.1, AT.arm + 0.2, 1.3], [50, -10, 50, 3, -2.1, AT.arm + 0.4, 1.1], [27, -9, 30, 4, 3.6, AT.coil - 0.4, 2], [-17, -8, 26, 0, -0.5, AT.blow + 0.35, 2.3],
  [-6, -10, 21, 4, 0.4, AT.blow + 0.45, 2.6], [18, -4, 20, 0, 2.9, AT.grip - 0.5, 2.9], [21, -11, 27, 5, 3.5, AT.grip + 0.1, 2.1],
];
/** And close about her as the one that will have her comes over the rail: x, z, how high (two fifths of it under the water), which, how turned, when. They are up in a third of a second, reach in over her, and are gone as the eye goes back. */
export const CLOSE: readonly (readonly [number, number, number, number, number, number])[] = [
  [-4, -1.8, 5, 1, -0.3, AT.coil - 0.04], [2.5, 0.5, 4.2, 3, 3.4, AT.coil + 0.12], [5.6, -1.8, 6.4, 5, 3, AT.coil + 0.22], [-2.5, 1.6, 2.6, 0, 0.5, AT.coil + 0.34], [0.8, 2.8, 2.3, 4, 3.9, AT.coil + 0.44],
];
/** Two of them strike the sea, as the first struck her mast (BLOW, set down elsewhere): when, from her course x and z, 1 or -1 (the other hand). */
export const SLAPS: readonly (readonly [number, number, number, number])[] = [[AT.grip + 0.75, -13, -12, 1], [AT.hang + 0.4, 15, -13, -1]];
/** Where the eye goes from one thing to another, one crosses close before it, and what comes is there as it passes: when it is in the middle, from which side, how near. */
export const CROSS: readonly (readonly [number, number, number])[] = [[AT.grip + 0.42, 1, 5], [AT.draw + 0.03, -1, 4.2]];
/** How long one is about it (seconds, either side of its middle). */
export const CROSSING = 0.42;

/** An arm that sweeps across close before the eye: `k` from -1 to 1, 0 in the middle of the picture. */
function crossing(eye: Eye, k: number, side: number, near: number, ink: number): Bent {
  const f = unit(sub(eye.at, eye.eye)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), line: V3[] = [], n = 40, long = near * 7.4;
  const a0 = side * (0.95 - 1.15 * (k + 1));
  let x = side * near * 0.95, y = -near * 3.6;
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    line.push(add(add(add(eye.eye, f, near * (1.1 - 0.12 * Math.sin(s * 3))), r, x), u, y));
    // (Its tip is behind: it is thrown over, and unrolls after.)
    const b = a0 + side * (1.5 * s * s * (1 - 0.8 * k) + 0.25 * Math.sin(s * 5 + k * 3));
    x += (Math.sin(b) * long) / n;
    y += (Math.cos(b) * long) / n;
  }
  return bent(line, long, near * 0.27, () => sub(eye.eye, line[20]!), ink);
}

/** All of its arms at `t`. `her`: where she is. `eye`: where it is seen from. */
export function limbs(t: number, her: BoatPose, eye: Eye): Bent[] {
  const out: Bent[] = [], ring = track([[AT.pass[0] + 0.05, 0], [AT.pass[1] - 0.35, 0.42], [AT.pass[1] + 0.35, 0.5], [AT.pass[2] - 0.3, 1], [AT.wind - 0.2, 1], [AT.sail + 0.2, -0.05]], t);
  if (ring > 0 && t < AT.sail + 0.3) RING.forEach(([x, z, h, look, yaw], i) => out.push(standing(look, [x, -h * (1 - ring) * 0.9 - h * 0.03 * ring, z], yaw, h, ring, 0.07 * Math.sin(t * 1.5 - i * 1.3) + 0.25 * (1 - ring), 100 * i)));
  const far = track([[AT.speck + 0.5, 0], [AT.bolt - 0.05, 1], [AT.bolt + 1, 1], [AT.under + 0.2, 0]], t), [fx, fz] = ANCHOR.bolt;
  if (far > 0) FAR.forEach(([x, z, h, look, yaw], i) => out.push(standing(look, [fx + x, -h * (1.1 - 0.98 * far), fz + z], yaw, h, far, 0.08 * Math.sin(t * 2.2 + i), 100 * i)));
  const [cx, cz] = course(t), by = her.at[1] * (1 - smooth(AT.grip - 0.1, AT.grip + 0.1, t)), here = (p: V3): V3 => [cx + p[0], p[1] + by, cz + p[2]];
  if (t > AT.arm && t < AT.lands + 0.1) {
    const w = wall(t), prof = w && profile(w.curl), gone = smooth(AT.thrown + 0.1, AT.lands + 0.1, t);
    CROWD.forEach(([x, z, h, look, yaw, from, pace], i) => {
      const up = smooth(from, from + 0.9, t) * (1 - gone), s = t * pace;
      if (up <= 0) return;
      const foot = w && prof ? Math.max(0, onWall(w, prof, cx + x, cz + z).y) * (1 - gone) : 0;
      out.push(standing(look, [cx + x, foot - h * (1 - up) * 1.05, cz + z], yaw + 0.35 * Math.sin(s * 0.6 + i), h * (1 + 0.06 * Math.sin(s * 0.8 + i * 2)), 0.62 + 0.38 * up + 0.16 * Math.sin(s + i * 1.9), 0.34 * Math.sin(s * 1.1 + i * 2.3), 500 + 100 * i));
    });
    const back = smooth(AT.grip - 0.12, AT.grip + 0.3, t);
    if (back < 1) CLOSE.forEach(([x, z, h, look, yaw, from], i) => {
      // (On twos; and up past where it stands, and back to it.)
      const q = Math.floor(t * 12) / 12 + 1 / 24, k = clamp((q - from) / 0.34), up = (k < 1 ? k * (2 - k) : 1) * (1 - back), s = q * 3.1 + i * 1.7;
      if (up > 0) out.push(standing(look, [cx + x, by - h * (0.4 + 0.7 * (1 - up)), cz + z], yaw + 0.3 * Math.sin(s * 0.7), h * (1 + 0.16 * Math.sin(Math.PI * Math.min(1, (q - from) / 0.7))), 0.5 + 0.5 * up, 0.42 * Math.sin(s), 2100 + 100 * i));
    });
    for (const [i, [at, x, z, hand]] of SLAPS.entries()) {
      const u = t - at + AT.blow;
      if (u < AT.arm - 0.55 || u > AT.blow + 1.6) continue;
      const v = through(blowStops, AT.blow + Math.floor((u - AT.blow) * 24) / 24), p: V3[] = [[cx + x + hand * 18, -60, cz + z - 13]];
      for (let j = 0; j < v.length; j += 3) p.push([cx + x + hand * v[j]!, v[j + 1]!, cz + z + v[j + 2]!]);
      out.push(bent(curve(p), 100, 4.4, (_, a) => sub([cx + x, 0, cz + z + 2], a), 1300 + 100 * i));
    }
    CROSS.forEach(([at, side, near], i) => {
      const k = (t - at) / CROSSING;
      if (Math.abs(k) < 1) out.push(crossing(eye, k, side, near, 1600 + 100 * i));
    });
  }
  if (t > AT.arm - 0.55 && t < AT.blow + 1.6) {
    // (On twos, as it is drawn: twelve poses a second, and every one of them where it strikes.)
    const n = t > AT.blow - 0.3 && t < AT.blow + 0.2 ? 24 : 12, q = AT.blow + Math.floor((t - AT.blow) * n + 1e-6) / n, v = through(blowStops, q), was = through(blowStops, q - 0.04), p: V3[] = [here(ROOT)];
    for (let i = 0; i < v.length; i += 3) p.push(here([v[i]!, v[i + 1]!, v[i + 2]!]));
    const e = v.length - 3, k = 0.75 * smooth(AT.blow - 0.22, AT.blow - 0.1, t) * (t < AT.blow + 0.02 ? 1 : 0);
    out.push(bent(curve(p), 100, 5.2, (_, a) => sub([cx, by, cz + 2], a), 200, k > 0 ? [(v[e]! - was[e]!) * k, (v[e + 1]! - was[e + 1]!) * k, (v[e + 2]! - was[e + 2]!) * k] : undefined));
  }
  const f2 = AT.coil + 0.35;
  if (t > f2 && t < AT.lands + 0.3) {
    // Another has her by the stern: once round her, from the other hand; the first to let go.
    const m = boatM(t < AT.thrown ? her : boat(AT.thrown)), free = smooth(AT.thrown - 0.16, AT.thrown + 0.15, t), wound = track([[f2, 0.3], [AT.grip - 0.1, 4.4], [AT.grip + 0.15, 6.4]], t) * (1 - 0.9 * free), loose = track([[f2, 2.2], [AT.grip - 0.1, 0.5], [AT.grip + 0.15, 0.02]], t) + 2.5 * free, over = Math.max(0, t - AT.thrown + 0.1) * 3;
    const put = (a: number): V3 => add(ofBoat(m, [-HULL.wide * 0.9 * (1 + loose) * Math.cos(a), HULL.mid + HULL.high * (1 + loose) * Math.sin(a), -0.95 - 0.09 * a]), [-3 * over, -6 * (1 - smooth(f2, AT.grip - 0.2, t)) - 5 * over * over, 0]);
    const e0 = put(0.3), way = unit(sub(put(0.42), e0)), root: V3 = [cx - 9, -45, cz - 17], l = Math.hypot(...sub(e0, root)), c1 = add(root, [-3, 52, 1]), c2 = add(e0, way, -l * 0.2), line: V3[] = [];
    for (let i = 0; i <= 40; i++) {
      const u = i / 40, w = 1 - u;
      line.push([0, 1, 2].map((d) => w * w * w * root[d]! + 3 * w * w * u * c1[d]! + 3 * w * u * u * c2[d]! + u * u * u * e0[d]!) as unknown as V3);
    }
    const steps = Math.max(4, Math.ceil(wound / 0.16));
    for (let i = 1; i <= steps; i++) line.push(put(0.3 + (wound * i) / steps));
    const mid = ofBoat(m, [0, HULL.mid, -0.8]);
    out.push(bent(line, 62, (o) => 0.03 + 0.36 * Math.min(1, (o * 62) / 4) ** 0.7 + 2 * smooth(0.2, 1, o), (_, p) => sub(mid, p), 1900, undefined, 0.2));
  }
  const from = AT.coil - 0.55, gone = AT.lands + 0.3;
  if (t > from && t < gone) {
    // It comes up at her far rail, reaches over, goes round and round her, and closes. Let go of, it opens the same way, and swings on after her.
    const m = boatM(t < AT.thrown ? her : boat(AT.thrown)), free = smooth(AT.thrown, AT.thrown + 0.3, t), on = smooth(from, AT.coil, t), wound = track([[from, 0.35], [AT.coil, 1.3], [AT.grip - 0.25, 9.6], [AT.grip, 10.2]], t) * (1 - 0.86 * free);
    const loose = track([[from, 1.5], [AT.coil, 0.9], [AT.grip - 0.3, 0.42], [AT.grip - 0.02, 0.3], [AT.grip + 0.06, -0.03], [AT.grip + 0.3, 0]], t) + 2.2 * free, over = track([[AT.thrown, 0], [AT.thrown + 0.4, 1], [gone, 2.2]], t);
    const drop: V3 = [2.5 * (1 - on), -9 * (1 - on) - 16 * over * over, -3 * (1 - on) - 10 * over], put = (a: number): V3 => add(ofBoat(m, about(a, loose)), drop);
    const e0 = put(ENTRY), e1 = put(ENTRY + 0.12), way = unit(sub(e1, e0)), root = here(ROOT), l = Math.hypot(...sub(e0, root)), lift = smooth(AT.grip, AT.hang, t), line: V3[] = [];
    const c1 = add(root, [lerp(0, 3, lift), lerp(66, 80, lift), lerp(2, 3, lift)]), c2 = add(e0, way, -l * lerp(0.26, 0.24, lift));
    for (let i = 0; i <= 40; i++) {
      const u = i / 40, w = 1 - u;
      line.push([0, 1, 2].map((d) => w * w * w * root[d]! + 3 * w * w * u * c1[d]! + 3 * w * u * u * c2[d]! + u * u * u * e0[d]!) as unknown as V3);
    }
    const steps = Math.max(4, Math.ceil(wound / 0.16));
    for (let i = 1; i <= steps; i++) line.push(put(ENTRY + (wound * i) / steps));
    const mid = ofBoat(m, [0, HULL.mid, 0]), keel = unit(sub(ofBoat(m, [0, HULL.mid, 1]), mid));
    const held = (bent(line, 80, (o) => 0.04 + 0.5 * Math.min(1, (o * 80) / 6) ** 0.7 + 2.4 * smooth(0.2, 1, o), (_, p) => {
      // (Its cups lie on her: toward the line of her keel; further back, toward her.)
      const d = sub(mid, add(p, drop, -1)), a = d[0] * keel[0] + d[1] * keel[1] + d[2] * keel[2];
      return Math.hypot(...d) < 4 ? add(d, keel, -a) : d;
    }, 400, undefined, 0.22));
    // Whipped long as it lets her go: bent back on itself, its tip open after her; and on, over and down.
    const whip = smooth(AT.thrown - 0.1, AT.thrown + 0.06, t);
    if (whip <= 0) out.push(held);
    else {
      const v = through(hurlStops, t), p: V3[] = [here(ROOT)];
      for (let i = 0; i < v.length; i += 3) p.push(here([v[i]!, v[i + 1]!, v[i + 2]!]));
      const swung = bent(curve(p), 80, 3.4, (_, a) => sub(her.at, a), 400, undefined, 0.22), mixAt = (a: Float32Array, b: Float32Array): Float32Array => a.map((x, i) => lerp(x, b[i]!, whip));
      out.push({ spine: mixAt(held.spine, swung.spine), under: mixAt(held.under, swung.under), ink: 400 });
    }
  }
  return out;
}

/** What goes by under her, out of the storm's side and on into the wave: x, z, its heading, its length (0: none). */
export function beast(t: number): [number, number, number, number] {
  if (t < AT.bolt + 0.9 || t > AT.eye - 0.7) return [0, 0, 0, 0];
  const [cx, cz] = course(AT.under + 0.3), k = (t - AT.under - 0.3) / 1.5;
  return [cx - 2 + 24 * k, cz - 4 - 22 * k - 8 * Math.max(0, k) ** 2, 2.25 + 0.3 * clamp(k, -1, 1), 100];
}

/** The way of the eye: from her (once she is taken, from where she is, a little late: it is swept along), what it looks toward, its lens, its lean. */
const KEYS: readonly (readonly [number, V3, V3, number, number])[] = [
  // Far off and low as the beam finds nothing; close behind them as it finds something; drawn back, when there is something to draw back from.
  // (Until the great lamp is up she is in the very middle: the picture may still be turned the other way round, ./trailer.ts.)
  [0, [7, 4.2, 40], [-10.5, 21, -60], 50, 0], [AT.pass[0] - 1.1, [6.6, 4.2, 39.4], [-10, 21, -60], 50, 0], [AT.pass[0] + 0.1, [5.6, 3.9, 34], [-24, 21, -60], 50, 0], [AT.pass[1], [3.4, 2.7, 14.5], [-9, 9, -40], 58, 0], [AT.pass[2] - 0.15, [5.4, 4.8, 32], [-3, 20, -30], 63, -2.5], [AT.out, [6, 5.4, 36], [-3, 21, -30], 64, -3], [AT.wind, [5.7, 4.7, 31], [-3, 18, -30], 64, -4],
  // The sail cracks full. The bow leaves the water. A speck on a hillside.
  [AT.sail, [4.3, 1.1, 4.9], [-0.2, 1.1, -0.3], 62, -12], [AT.sail + 0.5, [3.9, 0.8, 4.7], [-0.1, 1, -0.3], 63, -8], [AT.bow - 0.15, [2.7, -1.5, 3.1], [0.4, 0.8, -0.3], 72, 10], [AT.bow + 0.4, [2.7, -1.2, 3.6], [0.2, 0.9, -0.3], 72, 7], [AT.speck - 0.1, [30, 56, 60], [-2, -11, -6], 54, -10], [AT.speck + 0.4, [26, 50, 60], [-2, -9, -6], 55, -6],
  // Lightning draws the sky. Something under her.
  [AT.bolt + 0.05, [-6, 1.8, 13.5], [-3, 11, -20], 80, 5], [AT.bolt + 0.65, [-5.4, 1.9, 13], [-3, 10.5, -20], 80, 7], [AT.under + 0.05, [3.4, 50, 15], [0, 0, -1], 56, 14], [AT.under + 0.6, [2.4, 52, 14], [1, 0, -3], 56, 9],
  // The eye in the wave. The arm rears, comes down, and has the mast.
  [AT.eye - 0.3, [-6.8, 1.9, 16.5], [10.3, 12.5, -31], 62, -5], [AT.arm - 0.4, [-5.6, 1.6, 14.6], [10, 12.2, -31], 62, -3], [AT.arm + 0.4, [-3.2, 0.9, 11], [4.4, 10.5, -10], 84, 4], [AT.blow - 0.1, [-1.2, 0.9, 7.6], [1.4, 4.2, -4], 82, -2], [AT.blow + 0.12, [-0.9, 0.9, 6.9], [1, 2.6, -3], 78, -4], [AT.blow + 0.5, [-0.8, 1.2, 5.4], [0.4, 1.5, -1], 68, 5],
  // Another is over the rail; round her; it closes.
  [AT.coil + 0.15, [-1.4, 1.9, 4.9], [0.3, 0.7, -0.4], 62, 2], [AT.grip, [-2.6, 1.2, 4.7], [0.2, 0.3, -0.2], 58, -4], [AT.grip + 0.35, [-3.4, -0.6, 6.4], [0.4, 0.9, -1.6], 62, -5],
  // Up out of the sea; before its eye; back; and gone.
  [AT.hang - 0.45, [-8.6, -4.4, 13.5], [2.6, 0.8, -8], 62, 3], [AT.hang + 0.1, [-6.6, -1, 11.6], [5.4, 0.6, -14], 54, 5], [AT.draw, [-6.2, -0.8, 11.2], [5.4, 0.5, -14], 53, 6], [AT.thrown - 0.2, [-5.4, -0.6, 9.4], [0.8, 0.6, -2], 62, -4], [AT.thrown + 0.05, [-3.6, -1.8, 7.6], [0.5, 0.2, -2], 66, -12], [AT.thrown + 0.45, [-3.2, -1, 6.4], [0.6, 0.4, -2], 68, -16],
  // On the wave's face: by her rail, going up with her, the sea falling away under them.
  [AT.lands, [-3.8, -1, 5.6], [0.4, 0.5, -0.6], 64, -8], [AT.lands + 0.5, [-3.3, 0.9, 4.2], [0.3, 1.1, 0.4], 70, -18], [AT.lands + 1.4, [-4.1, 1.7, 3.4], [0.6, 1, 0.5], 70, -18], [AT.top - 0.55, [-4.4, 3.4, 3.6], [0.9, 0.5, 0.2], 76, -10],
  // Over the lip: round behind her, and there is land under the dawn. Then down with it.
  [AT.over + 0.05, [-3.6, 4, -4], [0.8, -0.3, 3], 80, -5], [AT.over + 0.7, [-3, 4.6, -6.2], [0.6, 0.1, 3], 80, 3], [AT.falls, [-2.9, 3.6, -7], [0.4, -0.4, 1], 68, 0], [AT.broke + 2, [-2.9, 3.6, -7], [0.4, -0.4, 1], 68, 0],
];
const DEG = Math.PI / 180;
let stops: Stop[] | null = null;
/** (What it looks at is kept as a way to look, so that it turns evenly from a thing at hand to one far off.) */
const laid = (): Stop[] => (stops ??= KEYS.map(([t, e, a, fov, roll]) => {
  const d = unit(sub(a, e));
  return { t, v: [...e, Math.atan2(d[0], -d[2]) / DEG, Math.asin(d[1]) / DEG, fov, roll] };
}));

/** How much the picture shakes: a rattle where something strikes; and a slower, heavier heave while the sea has us as well. */
const shakes = (t: number): number => track([[AT.wind, 0], [AT.sail, 0.05], [AT.speck - 0.6, 0.04], [AT.speck, 0], [AT.bolt - 0.02, 0], [AT.bolt + 0.03, 0.12], [AT.bolt + 0.9, 0.02], [AT.eye, 0.02], [AT.eye + 0.3, 0.07], [AT.arm, 0.03], [AT.blow - 0.03, 0.05], [AT.blow, 0.26], [AT.blow + 0.6, 0.03], [AT.grip - 0.02, 0.02], [AT.grip + 0.04, 0.18], [AT.grip + 0.6, 0.05], [AT.hang, 0.02], [AT.draw, 0.03], [AT.thrown - 0.1, 0.12], [AT.thrown + 0.4, 0.05], [AT.lands - 0.02, 0.05], [AT.lands + 0.03, 0.34], [AT.lands + 0.6, 0.1], [AT.top, 0.05], [AT.over + 0.3, 0.1], [AT.falls, 0.12], [AT.falls + 0.6, 0]], t);
const heaves = (t: number): number => track([[AT.lands, 0], [AT.lands + 0.2, 1], [AT.top - 0.3, 0.8], [AT.over, 0.45], [AT.falls, 0.9], [AT.falls + 0.4, 0]], t);

/** Over how long the eye's way is evened: nothing in it starts or stops at once but where something strikes. */
const evened = (t: number): number => track([[AT.wind - 0.7, 0], [AT.wind, 0.16], [AT.blow - 0.3, 0.14], [AT.blow, 0.05], [AT.blow + 0.35, 0.12], [AT.grip - 0.3, 0.12], [AT.grip, 0.05], [AT.grip + 0.4, 0.15], [AT.lands - 0.3, 0.13], [AT.lands, 0.045], [AT.lands + 0.4, 0.15], [AT.falls - 0.4, 0.15], [AT.falls, 0]], t);
const GRID = 1 / 40;
const known = { key: '', at: new Map<number, Eye>() };
/** The eye at `t`: over the water always, and her lantern (`lamp`, where it is in the world at a moment) always in the picture. `aspect`: how wide the picture is for its height; `mirror`: told apart by it. */
export function eyeAt(t: number, lamp: (t: number) => V3, aspect: number, rock = 0, mirror = false): Eye {
  const wide = evened(t), s = seas(t, rock);
  let e = wide < 0.01 ? aimed(t, lamp(t), aspect, rock) : null;
  if (!e) {
    const key = `${aspect.toFixed(3)} ${rock.toFixed(3)} ${mirror}`;
    if (known.key !== key) [known.key, known.at] = [key, new Map()];
    const a: [number, number, number] = [0, 0, 0], b: [number, number, number] = [0, 0, 0];
    let k = 0, fov = 0, roll = 0;
    for (let i = Math.ceil((t - 2.6 * wide) / GRID); i * GRID <= Math.min(AT.falls, t + 2.6 * wide); i++) {
      let q = known.at.get(i);
      if (!q) known.at.set(i, (q = aimed(i * GRID, lamp(i * GRID), aspect, rock)));
      const g = Math.exp(-0.5 * ((i * GRID - t) / wide) ** 2);
      k += g;
      fov += g * q.fov;
      roll += g * (q.roll ?? 0);
      for (const d of [0, 1, 2] as const) {
        a[d] += g * q.eye[d];
        b[d] += g * (q.at[d] - q.eye[d]);
      }
    }
    const at: V3 = [a[0] / k, a[1] / k, a[2] / k];
    e = { eye: at, at: add(at, unit(b), 10), fov: fov / k, roll: roll / k, near: 0.08, far: 5000 };
  }
  // It shakes where something strikes, and is never under the water.
  const k = shakes(t), x = e.eye[0] + wander(t * 14, 1) * k, z = e.eye[2] + wander(t * 13, 3) * k, y = Math.max(e.eye[1] + wander(t * 15, 2) * k, seaAt(s, lived(t) + rock, x, z) + 0.3), d: V3 = [x - e.eye[0], y - e.eye[1], z - e.eye[2]];
  return { ...e, eye: [x, y, z], at: add(e.at, d), roll: (e.roll ?? 0) + 9 * k * wander(t * 12, 14) };
}
/** Where it would be, of itself. */
function aimed(t: number, lamp: V3, aspect: number, rock: number): Eye {
  const s = seas(t, rock);
  const [ex, ey, ez, az, up, fov, roll] = through(laid(), t) as [number, number, number, number, number, number, number], [cx, cz] = course(t), T = lived(t) + rock;
  // (It rides as she does, but slower: the mean of the water under her about now.)
  let ride = 0;
  for (let i = -3; i <= 3; i++) ride += seaAt(seas(t + i * 0.16, rock), lived(t + i * 0.16) + rock, ...course(t + i * 0.16)) / 7;
  // (And up the foot of the wave, as she goes.)
  const w = wall(t), prof = w && profile(w.curl), foot = (px: number, pz: number): number => (w && prof ? Math.max(0, onWall(w, prof, px, pz).y) * smooth(2, 20, w.tall) : 0);
  ride += foot(cx, cz);
  // Taken with her: from where she was a moment ago; the closer the nearer it is to her side.
  let at: V3 = [cx, ride, cz];
  const taken = smooth(AT.grip, AT.grip + 0.7, t);
  if (taken > 0) {
    const late = track([[AT.grip, 0.3], [AT.draw, 0.2], [AT.draw + 0.2, 0.1], [AT.thrown, 0.05], [AT.lands - 0.2, 0.05], [AT.lands, 0.06], [AT.lands + 0.6, 0.05], [AT.over, 0.04], [AT.over + 0.4, 0]], t), p: [number, number, number] = [0, 0, 0];
    for (let i = 0; i < 7; i++) {
      const b = boat(Math.max(AT.grip, t - (late * i) / 3), rock).at;
      for (let d = 0; d < 3; d++) p[d]! += b[d]! / 7;
    }
    at = mix3(at, p, taken);
    if (t >= AT.lands && t < AT.falls) {
      // (Always out from the wave's face, however it leans.)
      const o = ridden(t).up, off = dot([ex, ey, ez], o);
      if (off < 1.5) at = add(at, o, 1.5 - off);
    }
  }
  const h = heaves(t), x = at[0] + ex + 0.3 * h * wander(t * 3.1, 11), z = at[2] + ez, over = Math.max(seaAt(s, T, x, z), t < AT.thrown ? foot(x, z) : 0, t > AT.top - 0.4 && t <= AT.falls ? overAt(tide(t)!, x, z) + 1.6 : 0) + 0.55, y0 = at[1] + ey + 0.38 * h * wander(t * 3.7, 12), y = y0 > over + 1 ? y0 : over + (y0 > over - 1 ? (y0 - over + 1) ** 2 / 4 : 0);
  // Turned no further than leaves her light inside the picture's edge.
  const tall = Math.tan((fov * DEG) / 2) * (aspect < 1.15 ? Math.min(1.7, Math.sqrt(1.15 / aspect) * 1.06) : 1), d: V3 = [lamp[0] - x, lamp[1] - y, lamp[2] - z], flat = Math.hypot(d[0], d[2]);
  const side = Math.atan(tall * aspect * (aspect < 1.15 ? 0.66 : 0.8)) / DEG, high = Math.atan(tall * 0.8) / DEG, la = Math.atan2(d[0], -d[2]) / DEG, lu = Math.atan2(d[1], flat) / DEG;
  const u = clamp(up, lu - high, lu + high), steep = 1 - smooth(50, 65, Math.abs(u)), off = ((la - az + 540) % 360) - 180, past = 4 * Math.log1p(Math.exp(clamp((Math.abs(off) - side) / 4, -40, 40))), a = az + Math.sign(off) * past * steep;
  const c = Math.cos(u * DEG);
  return { eye: [x, y, z], at: [x + Math.sin(a * DEG) * c * 10, y + Math.sin(u * DEG) * 10, z - Math.cos(a * DEG) * c * 10], fov, roll: roll + 5 * h * wander(t * 2.6, 13), near: 0.08, far: 5000 };
}
