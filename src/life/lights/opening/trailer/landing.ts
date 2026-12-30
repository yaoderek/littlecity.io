// The landing (Slice 09, Derek's second notes): how the great wave brings her to the game's own beach, in one world seen through one eye.
// Pure. Owner: Slice.
//
// It breaks behind and round her and is a long slope of white water, and she runs on the front of it; the eye comes round with her as it
// falls, and goes behind her. The game's beach lies ahead: the drawn world is set down on the game's own (`laid`), so a point of the one is
// a point of the other, and the eye of the drawn picture is given to the game (`toGame`). What is drawn is taken away from ahead of her
// first: the cloud tears open over the land and the storm's dark runs off the water round it (`clear`); she is the game's own hull once the
// sand has her (`FILM.hers`); the white water goes last, sliding back.

import type { EyePose } from '@/render/api';
import { clamp, lerp, smooth, unit, type Eye, type V3 } from '../../films/ink/maths';
import { FILM, shore as beachAt } from './beats';
import type { BoatPose } from './crew';
import { flow } from './flow';
import { carried, sands, SPENT, type Sands } from './breaking';
import { AT, boat } from './way';

/** Her as the game has her: where, and how she lies (nose up +). */
export interface Her { x: number; y: number; z: number; yaw: number; pitch: number; roll: number }
/** The game's own beach, as the film must meet it. */
export interface Shore {
  /** The view of her on the beach, and her, at a moment of the beach's own clock. */
  eye(b: number): EyePose;
  her(b: number): Her;
  /** The water's edge on her way in, and the way the water comes; the sea's level, the strand's. */
  edge: { x: number; z: number };
  dir: { x: number; z: number };
  sea: number;
  strand: number;
  /** What is there: the sea, sand, other ground. */
  ground(x: number, z: number): 0 | 1 | 2;
}

const T0 = AT.falls;
/** Seconds after the fall: she touches the sand (from there she goes as the beach's own storm carries her). */
export const TOUCH = FILM.touch - T0;
/** How far off that is from the landing (columns). */
const OFF = 34;
const wrap = (a: number): number => ((((a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
const DEG = Math.PI / 180;

/** The drawn world set down on the game's: turned, and the other way round where the game's eye will stand on her other side. */
export interface Laid { flip: boolean; from: readonly [number, number]; to: readonly [number, number]; turn: number; sea: number }
export function laid(s: Shore, flip: boolean): Laid {
  const at = s.her(beachAt(FILM.touch));
  return { flip, from: [56.81, -10.59], to: [at.x - s.dir.x * OFF, at.z - s.dir.z * OFF], turn: Math.atan2(s.dir.x, s.dir.z), sea: s.sea };
}
/** On which side of her way the game's eye will stand: true, and the film is seen in a mirror (its own eye stands on the left). */
export function other(s: Shore): boolean {
  const e = s.eye(beachAt(FILM.sand)).eye, h = s.her(beachAt(FILM.sand));
  return (e[0] - h.x) * s.dir.z - (e[2] - h.z) * s.dir.x > 0;
}
export function drawn(l: Laid, x: number, y: number, z: number): V3 {
  const dx = x - l.to[0], dz = z - l.to[1], c = Math.cos(l.turn), s = Math.sin(l.turn), a = dx * c - dz * s;
  return [l.from[0] + (l.flip ? -a : a), y - l.sea, l.from[1] + dx * s + dz * c];
}
/** How far up from the water's edge each place of the bay lies, as the film's picture is told it (../../films/ink/stage.ts `shore`): over these columns of the drawn world. */
export const BAY = { x: 26, z: -22, wide: 48, long: 56 } as const;
export function bayOf(l: Laid, ground: Shore['ground']): Uint8Array {
  const { wide: w, long: h } = BAY, c = Math.cos(l.turn), s = Math.sin(l.turn), R = 16, on = new Uint8Array((w + 2 * R) * (h + 2 * R)), W = w + 2 * R, out = new Uint8Array(w * h);
  for (let j = 0; j < h + 2 * R; j++) for (let i = 0; i < W; i++) {
    const a = (BAY.x + i - R + 0.5 - l.from[0]) * (l.flip ? -1 : 1), b = BAY.z + j - R + 0.5 - l.from[1];
    on[j * W + i] = ground(l.to[0] + a * c + b * s, l.to[1] - a * s + b * c);
  }
  // (To the nearest place of the other kind, in rings: most find it at once.)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const it = on[(j + R) * W + i + R]!, mine = it > 0;
    let best = R;
    for (let r = 1; r < best + 1 && r <= R; r++) for (let q = -r; q <= r; q++) for (const [x, y] of [[q, -r], [q, r], [-r, q], [r, q]] as const) if (on[(j + R + y) * W + i + R + x]! > 0 !== mine) best = Math.min(best, Math.hypot(x, y) - 0.5);
    // (What is not sand it never wets.)
    if (it === 2) best = R;
    out[j * w + i] = Math.round(((mine ? best : -best) + 16) * 7.96875);
  }
  return out;
}
const put = (l: Laid, h: Her): V3 => drawn(l, h.x, h.y, h.z);
/** The drawn picture's eye as the game's (its lens opened as the drawn one's is on a narrow picture). */
export function toGame(l: Laid, e: Eye, aspect: number): EyePose {
  const c = Math.cos(l.turn), s = Math.sin(l.turn), m = l.flip ? -1 : 1, a = (e.eye[0] - l.from[0]) * m, b = e.eye[2] - l.from[1], d = unit([e.at[0] - e.eye[0], e.at[1] - e.eye[1], e.at[2] - e.eye[2]]);
  const x = d[0] * m * c + d[2] * s, z = -d[0] * m * s + d[2] * c;
  return { eye: [l.to[0] + a * c + b * s, e.eye[1] + l.sea, l.to[1] - a * s + b * c], yaw: Math.atan2(-x, -z) / DEG, pitch: Math.asin(clamp(d[1], -1, 1)) / DEG, fov: (2 * Math.atan(Math.tan((e.fov * DEG) / 2) * wide(aspect))) / DEG, roll: -(e.roll ?? 0) * m };
}
const wide = (aspect: number): number => (aspect < 1.15 ? Math.min(1.7, Math.sqrt(1.15 / aspect) * 1.06) : 1);

/** When the builder's own view takes over (the beach's clock then: OPENING.length - TURNED): nothing of the eye's own drift may be left by it. */
const TURNS = FILM.length - 0.32;
/** The game's own view of her on the sand, still going round her the way it came, and nearer, until it lifts to the town (as the game's eye). */
export function resting(s: Shore, flip: boolean, t: number): EyePose {
  const b = beachAt(t), g = s.eye(Math.max(b, beachAt(FILM.sand))), h = s.her(b), go = flow([[FILM.touch, 0], [FILM.down, 1], [FILM.length - 0.9, 0]], t, 0.4) * smooth(TURNS - 0.1, TURNS - 1.7, t), a = go * 0.21 * (flip ? 1 : -1), near = 1 - 0.14 * go;
  if (go < 1e-4) return g;
  const x = (g.eye[0]! - h.x) * near, z = (g.eye[2]! - h.z) * near, c = Math.cos(a), n = Math.sin(a);
  return { ...g, eye: [h.x + x * c + z * n, g.eye[1]! + 0.25 * go, h.z - x * n + z * c], yaw: g.yaw + a / DEG };
}

/** The land seen from the top of the wave, before it falls: a tear in the storm over the landing, so wide on the water, so far over the sky. */
const LAND = { far: 32, sky: 0.62 } as const;
/** ...and once they are over the top, all of the water there is: the storm's own sea is gone down behind the wave. */
const OPEN = 6000;
/** The dawn there is already as the wave falls. */
export const DAWN = 0.35;
export function ahead(t: number, s: Shore | null, l: Laid | null): Moment['clear'] | null {
  // (It has torn before the eye comes round to it: nothing of the storm is wiped away before one's eyes.)
  if (!s || !l || t < FILM.under) return null;
  const h = put(l, s.her(beachAt(FILM.touch))), k = smooth(FILM.under, AT.top - 0.35, t);
  return { at: [h[0], h[2] + 6], far: LAND.far * k + OPEN * smooth(AT.top - 0.35, AT.over + 0.1, t) ** 3, sky: LAND.sky * k + 0.26 * smooth(AT.top - 0.1, AT.over + 0.3, t) };
}

/** One moment of it. */
export interface Moment {
  her: BoatPose;
  eye: Eye;
  /** The bay and the beach under the wave (null: as they are). */
  sands: Sands | null;
  /** How far the storm has opened: round the landing (columns), and over the sky (0 none to 1 all); the landing. */
  clear: { at: readonly [number, number]; far: number; sky: number };
  /** The dawn on what is drawn, 0 to 1. */
  day: number;
}

/** Her run in, at a second of the film (the eye's way is ./eye.ts): in the wave (./breaking.ts); from the sand on, as the beach's own storm has her. Without a beach (the film alone on a page) she runs on over the sea. */
export function run(t: number, shore: Shore | null, l: Laid | null, rock = 0): Omit<Moment, 'eye'> {
  const s = t - T0, c = carried(Math.min(t, SPENT)), b0 = boat(Math.min(t, T0), rock), beach = shore && l ? shore.her(beachAt(t)) : null, touch = shore && l ? put(l, shore.her(beachAt(FILM.touch))) : ([c.at[0], 0.1, c.at[2]] as V3);
  const land = beach && l ? put(l, beach) : touch, k = smooth(TOUCH - 0.3, TOUCH + 0.15, s), u = s - TOUCH, m = l?.flip ? -1 : 1, lies = beach ?? { yaw: 0, pitch: 0, roll: 0.3 }, yaw1 = beach && l ? wrap((beach.yaw - l.turn) * m) : 0, struck = u > 0 ? 1 - smooth(0.9, 1.25, u) : 0;
  const her: BoatPose = {
    ...b0, at: [lerp(c.at[0], land[0], k), Math.max(lerp(c.at[1], land[1], k), land[1] - 0.4 * (1 - k)), lerp(c.at[2], land[2], k)], yaw: c.yaw + wrap(yaw1 - c.yaw) * smooth(TOUCH - 0.75, TOUCH + 0.25, s),
    // (Her bow digs in and her stern swings up; she goes over on her side, further than she will lie, and comes back.)
    pitch: lerp(c.pitch, -lies.pitch, k) + 0.2 * Math.exp(-3.4 * u) * Math.sin(7.5 * u) * struck, roll: lerp(c.roll, lies.roll * m, k) + m * 0.34 * Math.exp(-2.6 * u) * Math.sin(5.4 * u) * struck,
    up: false, fill: lerp(b0.fill ?? 0.6, 0.4, smooth(0, 1, s)),
  };
  return { her, sands: sands(t), clear: { at: [touch[0], touch[2] + 6], far: LAND.far + OPEN + 1e4 * smooth(TOUCH - 0.6, TOUCH - 0.15, s) ** 3, sky: lerp(LAND.sky + 0.26, 1, smooth(0.4, TOUCH - 0.2, s)) }, day: lerp(DAWN, 1, smooth(0.2, TOUCH - 0.15, s)) };
}
