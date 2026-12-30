// The opening film's one world, in numbers (Slice 09): where she is, what the sea does, where the kraken's arms and the great wave
// stand, and the one unbroken way the eye goes through it all, each a function of the film's clock. Pure. Owner: Slice.
//
// Nothing here starts afresh: no shot has a boat, a sea or a sky of its own. She sails to the right the whole film; the eye always looks
// toward the dead lamp, so the tower and the storm that opens over it keep their place behind her.

import { bent, type Bent, curve, standing } from '../../films/ink/arm';
import { add, clamp, cross, hash, lerp, mix3, pose, smooth, sub, unit, type V3, wander } from '../../films/ink/maths';
import { lies, type Seas } from '../../films/ink/sea';
import { back, onWall, overAt, profile, type Wall, wallAt } from '../../films/ink/water';
import { boatM, type BoatPose, ofBoat } from './crew';
import { flow, flows, over, type Points, type Stop } from './flow';

/**
 * The bars of its music (Look 13; tools/music/opening.py): 3/4, a quarter at 140, bar 1 as the wind comes. The music was written first and
 * the film is laid on it: the lamp goes out as bar 0 ends, she is thrown on bar 9, the wave breaks on 13, the title is on 15, it ends at 19.
 */
export const bar = (n: number, beat = 1): number => 5.3 + ((n - 1) * 3 + beat - 1) * (60 / 140);

/**
 * Seconds of the film. The night: her lantern, the great lamp up, its three passes close together, it falters, it is out. The storm: the sail
 * cracks full, the bow leaves the water, a speck on a hillside, lightning, something under her, the eye. Then one action (Slice 10): an arm
 * comes down on the mast; another is over her rail, closes, has her, and throws her in one swing, up past the eye (`hang`, `draw`: only
 * where the swing goes over from lifting to throwing; it does not wait); she lands on the great wave, is carried up it, looks over its lip; goes down inside it as it falls; and it is round her, broken.
 */
export const AT = {
  lantern: 0.1, lit: [0.75, 1.35], pass: [1.7, 2.8, 3.9], falter: 4.5, out: 5.05,
  wind: bar(1), sail: bar(2), bow: bar(3), bolt: bar(3, 3), speck: bar(4, 2), under: bar(5), eye: bar(6), arm: bar(6, 3), blow: bar(7, 2),
  coil: 13.85, grip: 14.5, hang: 15, draw: 15.2, thrown: bar(9), lands: 16.3, top: 18, over: 18.5, falls: 19.6, broke: bar(13),
} as const;

/** A number through points, its corners rounded: it never rests at one (./flow.ts). */
export const track = (p: Points, t: number): number => flow(p, t, 0.11);
const through = (s: readonly Stop[], t: number): number[] => flows(s, t, 0.11);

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
const sailed = summed([[0, 0], [AT.wind, 0], [AT.sail + 0.4, 5], [AT.bolt, 7], [AT.under, 3.6], [AT.eye, 1], [AT.blow, 0.7], [AT.grip, 0], [MOST, 0]]);

/** Her course over the water, without the throw. */
const course = (t: number): [number, number] => [sailed(t) * 0.97, sailed(t) * -0.24];
const ANCHOR = { bolt: course(AT.bolt + 0.4), wall: course(AT.eye + 0.6) } as const;

const HILL_WAY = [0.6, 0.8] as const;
/** The sea at `t`; `rock`: seconds more of the night's swell (the clock waited, the water did not). */
export function seas(t: number, rock = 0): Seas {
  const h = track([[0, 1.5], [AT.out, 1.5], [AT.sail, 6.5], [AT.bow, 5.5], [AT.bolt, 7.5], [AT.speck, 7], [AT.under, 3.4], [AT.eye - 0.6, 2.4], [AT.blow, 3.2], [AT.thrown, 3], [AT.lands + 0.4, 3], [AT.top, 7], [AT.over, 7], [AT.falls + 0.3, 1.6], [AT.falls + 1.2, 0.5]], t);
  const rough = smooth(AT.out, AT.sail, t), [cx, cz] = course(t);
  // One great sea lifts her: she goes over the top of it, and down its face as it grows.
  // (It is far off before it is anything at all: the first of it flattens what it stands on.)
  const past = track([[AT.sail - 0.7, -52], [AT.bow, 1], [AT.speck, 32], [AT.under, 66]], t), tall = track([[AT.sail - 0.6, 0], [AT.sail, 12], [AT.bow, 17], [AT.speck, 28], [AT.under - 0.1, 14], [AT.under + 0.5, 0]], t), wide = track([[AT.bow - 0.4, 16], [AT.speck, 40]], t);
  return {
    wave: [[0.2, 0.98, 74, h], [-0.55, 0.83, 29, h * lerp(0.36, 0.3, rough)], [0.85, 0.5, 13, h * lerp(0.14, 0.11, rough)]],
    pace: (ran(t) + rock * 0.55) / Math.max(0.01, lived(t) + rock), peak: lerp(0.45, 0.85, rough),
    hill: [cx - HILL_WAY[0] * past, cz - HILL_WAY[1] * past, wide, tall], hillWay: [HILL_WAY[0], HILL_WAY[1], lerp(60, 150, smooth(AT.bow, AT.speck, t))],
  };
}

/** The wave with the eye in it: it stands till it has had her in its hand, and goes down into the greater one as its arm swings. */
export function wall(t: number): Wall | null {
  if (t < AT.under + 0.12 || t >= AT.draw + 0.36) return null;
  const [ax, az] = ANCHOR.wall, back = smooth(AT.blow, AT.draw, t);
  const open = track([[AT.eye, 0], [AT.eye + 0.4, 1], [AT.arm + 0.2, 0.92], [AT.hang - 0.4, 1], [AT.draw - 0.3, 1], [AT.draw - 0.05, 0.6], [AT.draw + 0.2, 0.3]], t);
  return {
    // (It goes down whole, as it is.)
    at: [ax + 9.1, track([[AT.draw, -3], [AT.draw + 0.36, -66]], t), az + track([[AT.under + 0.15, -96], [AT.eye, -56], [AT.blow, -44], [AT.grip, -41.8]], t)], yaw: 0, ragged: { k: 0.85, bend: 26, run: 2.6 + t * 0.4 },
    tall: track([[AT.under + 0.25, 0.5], [AT.eye - 0.05, 34], [AT.blow, 43.5]], t), long: lerp(97, 74, back), fall: lerp(0.3, 0.42, back),
    curl: track([[AT.under + 0.2, 0.1], [AT.eye + 0.2, 0.64], [AT.grip, 0.7], [AT.hang, 0.5]], t), seed: 2.2, foam: 0.75, white: smooth(AT.draw + 0.2, AT.draw + 0.1, t),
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
    at: [ax + 12, -2 - 9 * smooth(0.35, 1, fall), az + through(TIDE, t)[0]!], yaw: 0,
    tall: track([[AT.arm + 0.35, 1], [AT.blow, 26], [AT.hang, 84], [AT.lands, 78], [AT.top - 0.4, 56], [AT.over + 0.2, 42], [AT.falls, 11]], t) * (1 - 0.9 * down), long: 340, fall: 1, ragged: { k: track([[AT.hang, 0.5], [AT.lands, 0.6], [AT.top - 0.4, 1], [AT.falls, 1]], t), bend: 95, run: t * 1.5 },
    curl: track([[AT.blow, 0.2], [AT.hang, 0.5], [AT.lands + 0.4, 0.5], [AT.top - 0.9, 0.16], [AT.over - 0.2, 0.2], [AT.falls - 0.1, 1.1], [AT.falls, 1.12]], t) + 0.3 * fall, seed: 0.9, foam: 0.62, foot: track([[AT.top - 0.5, -5], [AT.top, 0.4], [AT.over, 2.4], [AT.falls - 0.2, 1.8], [AT.falls + 0.2, -3]], t), over: smooth(AT.top - 1.2, AT.top - 0.3, t),
  };
}
const TIDE: readonly Stop[] = ([[AT.arm, -200], [AT.hang, -138], [AT.thrown, -122], [AT.lands, -104], [AT.top, -52], [AT.falls, -14], [AT.falls + 0.4, -4.5], [AT.broke, -3], [AT.broke + 1, -6]] as const).map(([t, z]) => ({ t, v: [z] }));

/** A point of the great wave's face, the way straight out of it, the way up it. */
function onFace(w: Wall, u: number, v: number): { at: V3; out: V3; up: V3 } {
  const p = profile(w.curl), at = wallAt(w, p, u, v), a = wallAt(w, p, u + 0.004, v), up = unit(sub(wallAt(w, p, u, v + 0.03), wallAt(w, p, u, Math.max(0, v - 0.03))));
  return { at, up, out: unit(cross(unit(sub(a, at)), up)) };
}

/** How far round she stands: away from us and to the right in the night; the wind lays her on her way across the picture. */
const heading = (t: number): number => track([[AT.wind, 2.75], [AT.sail, 2.0], [AT.speck, 1.85], [AT.eye, 1.98]], t);

/** Her, held: from where the sea had her, x, y, z; the way her bow points; the way her mast stands. Down as it closes; and one swing: out of the sea and back, over, and away; let go at its fastest. */
const HELD: readonly Stop[] = ([
  [AT.grip - 0.12, 0, 0, 0, 0.93, 0, -0.37, 0, 1, 0], [AT.grip + 0.1, -0.1, -0.45, 0.3, 0.9, -0.2, -0.36, 0.1, 0.95, 0.2], [AT.grip + 0.36, -0.7, 3.4, 1.9, 0.8, 0.5, -0.1, -0.35, 0.85, 0.1],
  [AT.hang + 0.1, 0.2, 9.4, 1.2, 0.8, 0.5, -0.3, -0.4, 0.8, 0.4], [AT.thrown - 0.22, 2, 15.4, -4, 0.7, 0.6, -0.4, -0.5, 0.65, 0.5], [AT.thrown, 5, 23, -14, 0.5, 0.8, -0.35, -0.7, 0.45, 0.4],
] as const).map(([t, ...v]) => ({ t, v }));
/** Where on the great wave she is: across it, up it. */
const RIDE: readonly Stop[] = ([[AT.lands, 0.001, 0.31], [AT.lands + 0.3, 0.002, 0.285], [AT.lands + 0.95, 0.01, 0.42], [AT.top - 0.15, 0.018, 0.61], [AT.top + 0.2, 0.021, 0.68], [AT.over + 0.3, 0.024, 0.7], [AT.falls, 0.03, 0.71]] as const).map(([t, u, v]) => ({ t, v: [u, v] }));

/** Turned so that her bow points along `fwd` and her mast stands as near `up` as it can. */
export function turned(fwd: V3, up: V3): { yaw: number; pitch: number; roll: number } {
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
export function ridden(t: number): Ridden {
  const r = (rode ??= reckoned()), f = clamp((t - AT.lands) * RATE, 0, RODE - 1e-6), i = Math.floor(f), a = r[i]!, b = r[i + 1]!, k = f - i;
  return { at: mix3(a.at, b.at, k), fwd: unit(mix3(a.fwd, b.fwd, k)), up: unit(mix3(a.up, b.up, k)) };
}

/** The way straight out of the great wave where she is on it. */
export const faceUp = (t: number): V3 => ridden(clamp(t, AT.lands, AT.falls)).up;

/** How high the lip under her stands as it goes down. */
export const lipAt = (t: number): number => (tide(t) ? ridden(t).at[1] : 0);

/** Her, at `t`. */
export function boat(t: number, rock = 0, s: Seas = seas(t, rock), w: Wall | null = wall(t)): BoatPose {
  const [cx, cz] = course(t), T = lived(t) + rock, yaw0 = heading(t), l = lies(s, T, cx, cz, yaw0);
  let { y, pitch } = l;
  if (w) {
    const f = onWall(w, profile(w.curl), cx, cz), k = smooth(2, 20, w.tall);
    y = lerp(y, over(y, f.y, 0.5), k);
    // (Her heading lies across the wave: it heels her more than it tips her.)
    pitch = pitch - f.pitch * 0.25 * k;
  }
  // Off the top of the sea, bow first; driven down as the mast is taken.
  const off = clamp((t - AT.bow + 0.35) / 1), leap = off > 0 && off < 1 ? Math.sin(Math.PI * off) ** 2 : 0, hit = t > AT.blow ? Math.exp(-(t - AT.blow) * 3.2) * Math.cos((t - AT.blow) * 9) * smooth(AT.blow, AT.blow + 0.05, t) : 0;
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
/** A pose of the five at `t`, each in its own time: the root goes first, what strikes strikes on the beat, the tip comes over after it. */
const LATER = [-0.08, -0.055, -0.025, 0, 0.035] as const;
function lashed(p: readonly Stop[], t: number, s: number): number[] {
  const q = LATER.map((l) => flows(p, t - l, s));
  return p[0]!.v.map((_, c) => q[Math.floor(c / 3)]![c]!);
}
const blowStops: readonly Stop[] = BLOW.map(([t, l]) => ({ t, v: l.flat() }));

/** How the arm that has her lies about her hull: how many turns, how loose; a point of it, `a` round from her far rail, in her own frame. */
const HULL = { wide: 0.98, high: 0.86, mid: 0.06, from: 1.02, along: 1.62 } as const;
const about = (a: number, loose: number): V3 => [HULL.wide * (1 + loose) * Math.cos(a), HULL.mid + HULL.high * (1 + 0.9 * loose) * Math.sin(a) + loose * 0.8, HULL.from - (HULL.along * (a - Math.PI / 2)) / (2 * Math.PI)];
const ENTRY = 0.5;

/** The rest of it, while it has her: x, z (of her course), how high, which of the six, how it is turned, when it comes, how fast it writhes: slow far off, fast at hand. */
const CROWD: readonly (readonly [number, number, number, number, number, number, number])[] = [
  [-40, -8, 44, 2, -1.1, AT.arm + 0.2, 1.3], [50, -10, 50, 3, -2.1, AT.arm + 0.4, 1.1], [27, -9, 30, 4, 3.6, AT.coil - 0.4, 2], [-17, -8, 26, 0, -0.5, AT.blow + 0.35, 2.3],
  [-6, -10, 21, 4, 0.4, AT.blow + 0.45, 2.6], [18, -4, 20, 0, 2.9, AT.grip - 0.5, 2.9], [21, -11, 27, 5, 3.5, AT.grip - 0.15, 2.1],
];
/** And close about her as the one that will have her comes over the rail: x, z, how high (two fifths of it under the water), which, how turned, when. They are up in a third of a second, reach in over her, and are gone as the eye goes back. */
export const CLOSE: readonly (readonly [number, number, number, number, number, number])[] = [
  [-4, -1.8, 5, 1, -0.3, AT.coil - 0.04], [2.5, 0.5, 4.2, 3, 3.4, AT.coil + 0.12], [5.6, -1.8, 6.4, 5, 3, AT.coil + 0.22], [-2.5, 1.6, 2.6, 0, 0.5, AT.coil + 0.34], [0.8, 2.8, 2.3, 4, 3.9, AT.coil + 0.44],
];
/** Two of them strike the sea, as the first struck her mast (BLOW, set down elsewhere): when, from her course x and z, 1 or -1 (the other hand). */
export const SLAPS: readonly (readonly [number, number, number, number])[] = [[AT.grip + 0.4, -13, -12, 1], [AT.thrown - 0.1, 15, -13, -1]];
/** All of its arms at `t`. `her`: where she is. */
export function limbs(t: number, her: BoatPose): Bent[] {
  const out: Bent[] = [], risen = (q: number): number => track([[AT.pass[0], 0], [AT.pass[1] - 0.2, 0.42], [AT.pass[1] + 0.3, 0.55], [AT.pass[2] - 0.15, 1.04], [AT.pass[2] + 0.4, 0.98], [AT.wind + 0.3, 1.02], [AT.sail + 0.5, -0.05]], q);
  // (Each comes in its own time, and bends as what has weight does: its root goes, and its tip comes after.)
  if (t > AT.pass[0] - 0.4 && t < AT.sail + 0.9) RING.forEach(([x, z, h, look, yaw], i) => {
    const q = t - 0.16 * hash(i, 41), up = risen(q);
    if (up > 0) out.push(standing(look, [x, -h * (1 - up) * 0.9 - h * 0.03 * up, z], yaw, h, up, (u) => 0.12 * Math.sin((t - 0.6 * u) * (1.3 + 0.5 * hash(i, 42)) - i * 1.3) + 0.25 * (1 - risen(q - 0.3 * u)), 100 * i, risen(q - 0.22)));
  });
  const far = track([[AT.bow, 0], [AT.bolt - 0.1, 0.9], [AT.bolt + 0.6, 1], [AT.speck + 0.9, 0]], t), [fx, fz] = ANCHOR.bolt;
  if (far > 0) FAR.forEach(([x, z, h, look, yaw], i) => out.push(standing(look, [fx + x, -h * (1.1 - 0.98 * far), fz + z], yaw, h, far, (u) => 0.16 * Math.sin((t - 0.5 * u) * 2.2 + i), 100 * i)));
  const [cx, cz] = course(t), by = her.at[1] * (1 - smooth(AT.grip - 0.1, AT.grip + 0.1, t)), here = (p: V3): V3 => [cx + p[0], p[1] + by, cz + p[2]];
  if (t > AT.arm && t < AT.lands + 0.1) {
    const w = wall(t), prof = w && profile(w.curl), gone = smooth(AT.thrown + 0.1, AT.lands + 0.1, t);
    CROWD.forEach(([x, z, h, look, yaw, from, pace], i) => {
      const up = smooth(from, from + 0.9, t) * (1 - gone), s = t * pace;
      if (up <= 0) return;
      const foot = w && prof ? Math.max(0, onWall(w, prof, cx + x, cz + z).y) * (1 - gone) : 0;
      out.push(standing(look, [cx + x, foot - h * (1 - up) * 1.05, cz + z], yaw + 0.35 * Math.sin(s * 0.6 + i), h * (1 + 0.06 * Math.sin(s * 0.8 + i * 2)), 0.62 + 0.38 * up + 0.16 * Math.sin(s + i * 1.9), (u) => 0.42 * Math.sin((s - 0.9 * u) * 1.1 + i * 2.3) + 0.12 * Math.sin((s - 1.3 * u) * 2.3 + i), 500 + 100 * i, 0.62 + 0.38 * up + 0.2 * Math.sin(s - 0.7 + i * 1.9)));
    });
    const back = smooth(AT.grip - 0.12, AT.grip + 0.3, t);
    if (back < 1) CLOSE.forEach(([x, z, h, look, yaw, from], i) => {
      // (Up past where it stands, and back to it.)
      const q = t, k = clamp((q - from) / 0.34), up = (k < 1 ? k * (2 - k) : 1) * (1 - back), s = q * 3.1 + i * 1.7;
      if (up > 0) out.push(standing(look, [cx + x, by - h * (0.4 + 0.7 * (1 - up)), cz + z], yaw + 0.3 * Math.sin(s * 0.7), h * (1 + 0.16 * Math.sin(Math.PI * Math.min(1, (q - from) / 0.7))), 0.5 + 0.5 * up, (u) => 0.46 * Math.sin(s - 1.1 * u), 2100 + 100 * i));
    });
    for (const [i, [at, x, z, hand]] of SLAPS.entries()) {
      const u = t - at + AT.blow;
      if (u < AT.arm - 0.55 || u > AT.blow + 1.6) continue;
      const v = lashed(blowStops, u, 0.045), p: V3[] = [[cx + x + hand * 18, -60, cz + z - 13]];
      for (let j = 0; j < v.length; j += 3) p.push([cx + x + hand * v[j]!, v[j + 1]!, cz + z + v[j + 2]!]);
      out.push(bent(curve(p), 100, 4.4, (_, a) => sub([cx + x, 0, cz + z + 2], a), 1300 + 100 * i));
    }
  }
  // The one that takes her: it rears, comes down on her mast, and does not let go; it is round her before it has done falling (HOLD).
  const struck = smooth(AT.blow + 0.05, AT.blow + 0.6, t);
  let blow: Bent | null = null;
  if (t > AT.arm - 0.55 && struck < 1) {
    const v = lashed(blowStops, t, 0.045), was = lashed(blowStops, t - 0.04, 0.045), p: V3[] = [here(ROOT)];
    for (let i = 0; i < v.length; i += 3) p.push(here([v[i]!, v[i + 1]!, v[i + 2]!]));
    const e = v.length - 3, k = 0.75 * smooth(AT.blow - 0.22, AT.blow - 0.1, t) * (1 - smooth(AT.blow, AT.blow + 0.06, t));
    blow = bent(curve(p), 100, 5.2, (_, a) => sub([cx, by, cz + 2], a), 400, k > 0 ? [(v[e]! - was[e]!) * k, (v[e + 1]! - was[e + 1]!) * k, (v[e + 2]! - was[e + 2]!) * k] : undefined);
    if (struck <= 0) out.push(blow);
  }
  const from = AT.blow + 0.05, gone = AT.lands + 0.3;
  if (t > from && t < gone) {
    // It comes up at her far rail, reaches over, goes round and round her, and closes. Let go of, it opens the same way, and swings on after her.
    const m = boatM(t < AT.thrown ? her : boat(AT.thrown)), free = smooth(AT.thrown, AT.thrown + 0.3, t), on = 1, wound = track([[from, 0.9], [AT.coil, 3], [AT.grip - 0.1, 9.6], [AT.grip + 0.1, 10.2]], t) * (1 - 0.86 * free);
    const loose = track([[from, 1.1], [AT.coil, 0.8], [AT.grip - 0.15, 0.32], [AT.grip + 0.1, 0]], t) + 2.2 * free, over = track([[AT.thrown, 0], [AT.thrown + 0.4, 1], [gone, 2.2]], t);
    const drop: V3 = [2.5 * (1 - on), -9 * (1 - on) - 16 * over * over, -3 * (1 - on) - 10 * over], put = (a: number): V3 => add(ofBoat(m, about(a, loose)), drop);
    const e0 = put(ENTRY), e1 = put(ENTRY + 0.12), way = unit(sub(e1, e0)), root = here(ROOT), l = Math.hypot(...sub(e0, root)), lift = smooth(AT.grip, AT.draw, t), line: V3[] = [];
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
    if (blow && struck > 0) {
      const mixAt = (a: Float32Array, b: Float32Array): Float32Array => a.map((x, i) => lerp(x, b[i]!, struck));
      out.push({ spine: mixAt(blow.spine, held.spine), under: mixAt(blow.under, held.under), ink: 400 });
    } else if (whip <= 0) out.push(held);
    else {
      const v = lashed(hurlStops, t, 0.06), p: V3[] = [here(ROOT)];
      for (let i = 0; i < v.length; i += 3) p.push(here([v[i]!, v[i + 1]!, v[i + 2]!]));
      const swung = bent(curve(p), 80, 3.4, (_, a) => sub(her.at, a), 400, undefined, 0.22), mixAt = (a: Float32Array, b: Float32Array): Float32Array => a.map((x, i) => lerp(x, b[i]!, whip));
      out.push({ spine: mixAt(held.spine, swung.spine), under: mixAt(held.under, swung.under), ink: 400 });
    }
  }
  return out;
}

/** What goes by under her, out of the storm's side and on into the wave: x, z, its heading, its length (0: none). */
export function beast(t: number): [number, number, number, number] {
  if (t < AT.speck - 0.4 || t > AT.eye - 0.2) return [0, 0, 0, 0];
  const [cx, cz] = course(AT.under + 0.05), k = (t - AT.under - 0.05) / 1.15;
  return [cx - 2 + 24 * k, cz - 4 - 22 * k - 8 * Math.max(0, k) ** 2, 2.25 + 0.3 * clamp(k, -1, 1), 84];
}
