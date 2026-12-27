// The landing (Slice 09, Derek's second notes): how the great wave brings her to the game's own beach, in one world seen through one eye.
// Pure. Owner: Slice.
//
// It breaks behind and round her and is a long slope of white water, and she runs on the front of it; the eye comes round with her as it
// falls, and goes behind her. The game's beach lies ahead: the drawn world is set down on the game's own (`laid`), so a point of the one is
// a point of the other, and the eye of the drawn picture is given to the game (`toGame`). What is drawn is taken away from ahead of her
// first: the cloud tears open over the land and the storm's dark runs off the water round it (`clear`); she is the game's own hull once the
// sand has her (`FILM.hers`); the white water goes last, sliding back.

import type { EyePose } from '@/render/api';
import { clamp, lerp, smooth, unit, wander, type Eye, type V3 } from '../../films/ink/maths';
import { FILM, shore as beachAt } from './beats';
import type { BoatPose } from './crew';
import { flow } from './flow';
import { AT, boat, lipAt, track } from './way';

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
}

const T0 = AT.falls;
/** Seconds after the fall: she touches the sand (from there she goes as the beach's own storm carries her). */
export const TOUCH = FILM.touch - T0;
/** How far off she is as it falls (columns). */
const OFF = 34;
/** How far she has come (0 to 1) `u` of the way through her run: at the pace the wave gave her, and down to a walk as the sand comes. */
const gone = (u: number): number => (u < 0.72 ? u : u - (0.82 * (u - 0.72) ** 2) / 0.56) / (1 - (0.82 * 0.28 ** 2) / 0.56);
/** How far she still has to go, `s` seconds after the fall. */
const left = (s: number): number => OFF * (1 - gone(clamp(s / TOUCH)));

const wrap = (a: number): number => ((((a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
const DEG = Math.PI / 180;

/** The drawn world set down on the game's: turned, and the other way round where the game's eye will stand on her other side. */
export interface Laid { flip: boolean; from: readonly [number, number]; to: readonly [number, number]; turn: number; sea: number }
export function laid(s: Shore, flip: boolean): Laid {
  const at = s.her(beachAt(FILM.touch)), was = boat(T0).at;
  return { flip, from: [was[0], was[2]], to: [at.x - s.dir.x * OFF, at.z - s.dir.z * OFF], turn: Math.atan2(s.dir.x, s.dir.z), sea: s.sea };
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

/** The white water she runs on: its front, how high it stands behind it and how fast that rises on, how far it reaches to each side, how much of it is gone; the water's edge and the strand's height over the sea. */
export interface Surge { x: number; front: number; high: number; rise: number; wide: number; thin: number; edge: number; strand: number }
/** How high it stands at a place (./../../films/ink/glsl.ts SURGE_V `surgeAt`, without its own small waves). */
export function onSurge(s: Surge, x: number, z: number): number {
  const v = x - s.x, d = s.front - z - 0.011 * v * v;
  return d <= 0 ? 0 : (s.high * (1 - Math.exp(-d / 1.3)) + s.rise * clamp(d - 2, 0, 40)) * (1 - smooth(0.55, 1, Math.abs(v) / s.wide)) + s.strand * smooth(s.edge - 0.4, s.edge + 0.5, z);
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
  surge: Surge | null;
  /** How far the storm has opened: round the landing (columns), and over the sky (0 none to 1 all); the landing. */
  clear: { at: readonly [number, number]; far: number; sky: number };
  /** The dawn on what is drawn, 0 to 1. */
  day: number;
}

/** Her run in, at a second of the film (the eye's way is ./eye.ts). Without a beach (the film alone on a page) she runs on over the sea. */
export function run(t: number, shore: Shore | null, l: Laid | null, rock = 0): Omit<Moment, 'eye'> {
  const s = t - T0, b0 = boat(T0, rock), x0 = b0.at[0], z0 = b0.at[2];
  // Her: lifted and slewed round as it takes her, bow down on its front; from the sand on, as the beach's own storm has her.
  const beach = shore && l ? shore.her(beachAt(t)) : null, touch = shore && l ? shore.her(beachAt(FILM.touch)) : null, end = touch && l ? put(l, touch) : ([x0, 0.1, z0 + OFF] as const);
  const z = z0 + OFF - left(s), land = beach && l ? put(l, beach) : end, k = smooth(TOUCH - 0.35, TOUCH + 0.1, s);
  const at0: V3 = [lerp(x0, end[0], smooth(0.4, TOUCH, s)) + 0.5 * wander(s * 1.1, 4) * smooth(0.3, 0.9, s) * (1 - smooth(1.6, TOUCH, s)), 0, z];
  const edge = shore && l ? drawn(l, shore.edge.x, 0, shore.edge.z)[2] : z0 + OFF + 1, strand = shore ? shore.strand - shore.sea : 0.4, rest = shore && l ? put(l, shore.her(beachAt(FILM.sand)))[2] : z0 + OFF + 2;
  const reach = z + track([[0.05, -12], [0.3, 1.9], [2, 2.4], [TOUCH, 2.6]], s), up = rest + 2.7;
  const u = s - TOUCH, home = track([[0, 2.6], [0.55, 4.3], [0.95, 2.6], [1.25, 3.4], [1.7, 1.6], [2.3, -1.6], [3.1, -5], [3.7, -9]], u), front = lerp(Math.min(reach, up), rest + home, smooth(-0.15, 0.25, u));
  const surge: Surge | null = s < 0.05 ? null : {
    x: at0[0], front, high: track([[0.05, 2.4], [0.95, 1.5], [1.8, 0.8], [TOUCH, 0.42], [TOUCH + 0.7, 0.2], [TOUCH + 1.25, 0.26], [TOUCH + 2, 0.06]], s), rise: track([[0.05, 0.14], [0.9, 0.05], [1.7, 0.012], [TOUCH - 0.2, 0]], s),
    wide: track([[0.2, 150], [1.2, 90], [2.1, 34], [TOUCH, 24], [FILM.sand - T0, 20]], s), thin: 0.42 * smooth(TOUCH + 0.9, TOUCH + 2.2, s) + 0.58 * smooth(TOUCH + 2, FILM.sand - T0 - 0.05, s), edge, strand,
  };
  const lift = surge ? onSurge(surge, at0[0], z) : 0, bow = surge ? onSurge(surge, at0[0], z + 1.5) : 0, stern = surge ? onSurge(surge, at0[0], z - 1.5) : 0, on = smooth(0.08, 0.52, s);
  const yaw1 = beach && l ? wrap((beach.yaw - l.turn) * (l.flip ? -1 : 1)) : 0, m = l?.flip ? -1 : 1, lies = beach ?? { pitch: 0, roll: 0.3 };
  const ridden = s < 0.9 ? Math.max(lipAt(t), lerp(0, (lift + Math.max(bow, stern)) / 2 - 0.05, on)) : (lift + Math.max(bow, stern)) / 2 - 0.05, pitch = lerp(b0.pitch ?? 0, Math.atan2(stern - bow, 3) * 0.75 + 0.07 * wander(s * 2.6, 1), on), roll = lerp(b0.roll ?? 0, 0.13 * wander(s * 2.1, 2), on);
  const yaw = lerp(b0.yaw, 0.12 * wander(s * 1.4, 3), smooth(0.08, 0.95, s));
  const her: BoatPose = {
    ...b0, at: [lerp(at0[0], land[0], k), Math.max(lerp(ridden, land[1], k), lerp(ridden, land[1], smooth(TOUCH + 0.2, FILM.hers - T0 - 0.05, s))), lerp(z, land[2], k)], yaw: yaw + wrap(yaw1 - yaw) * smooth(TOUCH - 1.25, TOUCH + 0.1, s), 
    // (Her bow digs in and her stern swings up; she goes over on her side, further than she will lie, and comes back.)
    pitch: lerp(pitch, -lies.pitch, k) + (u > 0 ? 0.2 * Math.exp(-3.4 * u) * Math.sin(7.5 * u) * (1 - smooth(0.9, 1.25, u)) : 0),
    roll: lerp(roll, lies.roll * m, k) + (u > 0 ? m * (0.34 * Math.exp(-2.6 * u) * Math.sin(5.4 * u)) * (1 - smooth(0.9, 1.25, u)) : 0),
    up: false, fill: lerp(b0.fill ?? 0.6, 0.4, smooth(0, 1, s)),
  };
  return { her, surge, clear: { at: [end[0], end[2] + 6], far: LAND.far + OPEN + 1e4 * smooth(1.8, 2.3, s) ** 3, sky: lerp(LAND.sky + 0.26, 1, smooth(0.5, 2.25, s)) }, day: lerp(DAWN, 1, smooth(0.2, 2.3, s)) };
}
