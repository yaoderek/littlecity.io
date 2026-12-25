// The opening's view (Home 15): from right behind her, riding the same sea, then up and round to her on the beach and
// out to the builder's view. Pure: a function of her course, her voyage, the storm's water and the film's clock. Owner: Home.
//
// Derek, 2026-12-16: "it would be better from a different perspective, like maybe right behind the ship."
//
// A perspective eye (the helm's and fly mode's: src/render/eyecam.ts), because a view from astern is a view from
// inside the water she is in: the swells stand up between the eye and the shore, her hull is near and the land far.
//
//   the chase     the eye follows her wake: it stands on her own course a few columns astern of her (so it is over
//                 water wherever she has been), a little to one side, a little over the water. It is a float of its own
//                 on the same sea (the water under it lifts it, on a soft spring), so a swell lifts the eye first, passes
//                 under it, and is then seen from behind lifting her; the great wave too. It keeps its place astern on
//                 a spring along her course, so when the wave takes her she draws ahead of it and it comes after. It
//                 looks at her (a spring again) and a little past her at the shore.
//   the beach     once she has struck, the eye comes up and round off her quarter to a view of her on the strand;
//   the town      and from there out to the builder's own picture, as a job's glide does (src/empire/jobs/glide.ts):
//                 the point looked at slides, the heading turns the short way, the picture's size changes evenly by its
//                 log and the lens narrows evenly in its tangent, down to a lens so narrow that the picture is the
//                 builder's flat one. The hand-over then swaps the eye for the builder's camera with nothing to see.
//
// Every part is read as an orbit (a point looked at, a heading, a slope, the picture's half height there, a lens) and
// the three are blended by the film's clock, so the whole move is one path with no corner in it. Worked out once
// (the springs stepped through the film) and read from a table after: a held moment is the same picture every time.

import { CELL_H, MAP_DEFAULT, SEA_Y } from '@/core/grid';
import type { CameraPose, EyePose } from '@/render/api';
import { ease, OPENING, TURNED } from './beats';
import type { Course } from './course';
import type { Voyage } from './voyage';

/**
 * The chase: columns astern of her (along her course) and aside, how high over the water, how far past her it looks
 * and how high over the sea's level there, and its lens (degrees, up and down).
 */
export const CHASE = { back: 8, aside: 2.2, up: 2.1, ahead: 4, lookUp: 0.7, fov: 38 } as const;
/** Never nearer the water under it than this, nor nearer the ground. */
export const CLEAR = 0.42;
/** The view of her on the beach: round from astern toward the builder's heading by this share, its slope, the picture's half height at her, its lens; it looks this far over her and up the strand from her (less sea, more of where they go). (Slice 07) From low on the sand now, the morning's sky over her: the film's title is written there. */
export const BEACH = { round: 0.42, pitch: -4.5, half: 4.1, fov: 40, up: 2.1, inland: 1.2 } as const;
/** Seconds: the eye leaves the chase for the beach from… to…, and the beach for the builder's view from… to… */
export const MOVES = { up: [OPENING.strike + 0.4, OPENING.strike + 3.7], out: [OPENING.strike + 3.3, OPENING.length - TURNED] } as const;
/** The lens the builder's picture is drawn through at the hand-over (render/eyecam FOV_MIN: its picture is the flat one). */
const FLAT_FOV = 0.5;
/** The springs (each critically damped; a rate, per second): her place along the course, the eye's lift, what it looks at, and her heave as it is looked at. */
const RATE = { along: 3.4, lift: 2.6, look: 5.5, heave: 2.4 } as const;
const STEP = 1 / 120;
/** The eye's lift is told the water this many seconds ahead; and the line to her waterline clears a crest between by this much. */
const LEAD = 0.45, SEEN = 0.06;
/** What of her is kept in sight over a crest: her rail, this far over her keel (her hull may sink behind a swell; she never does). */
const RAIL = 0.2;
/**
 * The water close astern of her (past this share of the way from the eye to her) is not looked over: on the great
 * wave's face its crest stands right at her stern, and an eye that cleared it would be looking down on her from the
 * sky. Nor does the eye ever go more than CRANE higher than it floats for the sake of seeing her.
 */
const NEAR_HER = 0.72, CRANE = 1.5;
const DEG = Math.PI / 180;

const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
/** Degrees from a to b the short way (−180 to 180). */
const turn = (a: number, b: number): number => ((((b - a) % 360) + 540) % 360) - 180;

/** A view as an orbit: the point looked at, the heading and slope (EyePose's), the picture's half height there, the lens. */
export interface Orbit {
  at: [number, number, number];
  yaw: number;
  pitch: number;
  half: number;
  fov: number;
}

export interface ChaseWorld {
  /** How far the storm's water stands over the sea's level at a place and a moment (world units). */
  water(t: number, x: number, z: number): number;
  /** The top of the ground at a place (world units; the sea's level over water). */
  ground(x: number, z: number): number;
}

export interface Chase {
  /** The eye at `t` seconds of the film. */
  at(t: number): EyePose;
  /** The chase alone (no beach, no hand-over): the eye and what it looks at. */
  rig(t: number): { eye: [number, number, number]; look: [number, number, number] };
  /** The heading of the chase when it is left (degrees, EyePose's): the bolts face it. */
  readonly yaw: number;
}

/** The way an eye looks (render/eyecam's convention: yaw 0 looks along −z, pitch up positive). */
function forward(yaw: number, pitch: number): [number, number, number] {
  const y = yaw * DEG, p = pitch * DEG;
  return [-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)];
}

/** The eye of an orbit. */
export function eyeOf(o: Orbit): EyePose {
  const f = forward(o.yaw, o.pitch);
  const d = o.half / Math.tan((o.fov * DEG) / 2);
  return { eye: [o.at[0] - f[0] * d, o.at[1] - f[1] * d, o.at[2] - f[2] * d], yaw: o.yaw, pitch: o.pitch, fov: o.fov };
}

/** The builder's picture as an orbit (render/camera frameOf: orthographic, MAP_DEFAULT / zoom columns tall), through the flat lens. */
export function builderOrbit(home: CameraPose): Orbit {
  return { at: [home.target[0], home.target[1] * CELL_H, home.target[2]], yaw: home.yaw, pitch: -home.pitch, half: MAP_DEFAULT / 2 / home.zoom, fov: FLAT_FOV };
}

/** `k` of the way from one orbit to another: the point slid, turned the short way, the size by its log, the lens by its tangent. */
export function between(a: Orbit, b: Orbit, k: number): Orbit {
  if (k <= 0) return a;
  if (k >= 1) return b;
  return {
    at: [lerp(a.at[0], b.at[0], k), lerp(a.at[1], b.at[1], k), lerp(a.at[2], b.at[2], k)],
    yaw: a.yaw + turn(a.yaw, b.yaw) * k,
    pitch: lerp(a.pitch, b.pitch, k),
    half: Math.exp(lerp(Math.log(a.half), Math.log(b.half), k)),
    fov: (2 * Math.atan(lerp(Math.tan((a.fov * DEG) / 2), Math.tan((b.fov * DEG) / 2), k))) / DEG,
  };
}

/**
 * The film's view for a course and a voyage. `side` (1 or −1): which side of her wake the eye stands. `wreck`: where
 * she ends. `home`: the builder's pose the film hands over in.
 */
export function chaseOf(c: Course, v: Voyage, w: ChaseWorld, wreck: { x: number; y: number; z: number }, home: CameraPose, side: number, look: Partial<typeof CHASE> = {}): Chase {
  const C = { ...CHASE, ...look };
  // Her course, run on astern of its first point along its first heading (the open sea she came from).
  const first = c.at(0);
  const on = (s: number): { x: number; z: number; yaw: number } => {
    if (s >= 0) return c.at(s);
    return { x: first.x + Math.sin(first.yaw) * s, z: first.z + Math.cos(first.yaw) * s, yaw: first.yaw };
  };
  const n = Math.ceil(OPENING.length / STEP) + 2;
  const T = { ex: new Float32Array(n), ey: new Float32Array(n), ez: new Float32Array(n), lx: new Float32Array(n), ly: new Float32Array(n), lz: new Float32Array(n) };
  const a0 = v.at(0);
  // (Begun where it would have settled had she always sailed so: a spring after a steady pace trails it by 2 v / rate.)
  let sA = a0.s - (2 * a0.speed) / RATE.along, vA = a0.speed;
  let px = a0.x - Math.sin(a0.yaw) * ((2 * a0.speed) / RATE.look), pz = a0.z - Math.cos(a0.yaw) * ((2 * a0.speed) / RATE.look), vpx = Math.sin(a0.yaw) * a0.speed, vpz = Math.cos(a0.yaw) * a0.speed;
  let heave = a0.y - SEA_Y, vh = 0;
  const e0 = on(sA - C.back);
  let lift = w.water(0, e0.x + Math.cos(e0.yaw) * C.aside * side, e0.z - Math.sin(e0.yaw) * C.aside * side), vl = 0;
  const a = {} as ReturnType<Voyage['at']>, b = {} as ReturnType<Voyage['at']>;
  for (let i = 0; i < n; i++) {
    const t = i * STEP;
    v.at(t, a);
    // Its place astern, on her course.
    vA += (RATE.along * RATE.along * (a.s - sA) - 2 * RATE.along * vA) * STEP;
    sA += vA * STEP;
    const e = on(sA - C.back);
    const ex = e.x + Math.cos(e.yaw) * C.aside * side, ez = e.z - Math.sin(e.yaw) * C.aside * side;
    // A float of its own: lifted by the water under it (or standing over the ground, should its place be a bank)…
    // (Its spring is told the water a moment ahead, LEAD, so it rises with a swell and not after it.)
    const tl = t + LEAD;
    const under = Math.max(SEA_Y + w.water(tl, ex, ez), w.ground(ex, ez)) - SEA_Y;
    // …and never so low that the water between hides her: over every crest between the eye and her, the line from
    // the eye to her waterline clears it (so the great wave, come between, is looked over, down at her in its trough;
    // and she is seen carried on its face from over its back).
    v.at(tl, b);
    let need = -Infinity;
    for (let f = 0.12; f < NEAR_HER; f += 0.11) {
      const x = ex + (b.x - ex) * f, z = ez + (b.z - ez) * f;
      need = Math.max(need, (w.water(tl, x, z) + SEEN - (b.y + RAIL - SEA_Y) * f) / (1 - f));
    }
    const want = Math.max(under, Math.min(need - C.up, under + CRANE));
    vl += (RATE.lift * RATE.lift * (want - lift) - 2 * RATE.lift * vl) * STEP;
    lift += vl * STEP;
    const ey = SEA_Y + Math.max(lift + C.up, w.water(t, ex, ez) + CLEAR, w.ground(ex, ez) - SEA_Y + CLEAR);
    // What it looks at: her, and a little past her.
    vpx += (RATE.look * RATE.look * (a.x - px) - 2 * RATE.look * vpx) * STEP;
    vpz += (RATE.look * RATE.look * (a.z - pz) - 2 * RATE.look * vpz) * STEP;
    px += vpx * STEP;
    pz += vpz * STEP;
    vh += (RATE.heave * RATE.heave * (a.y - SEA_Y - heave) - 2 * RATE.heave * vh) * STEP;
    heave += vh * STEP;
    // (Past her along the way the eye itself is going, not along the line from the eye to her: standing aside of her
    // wake it sees her off the picture's middle, her quarter toward it, and the shore ahead beside her sail.)
    const fx = Math.sin(e.yaw), fz = Math.cos(e.yaw);
    T.ex[i] = ex;
    T.ey[i] = ey;
    T.ez[i] = ez;
    T.lx[i] = px + fx * C.ahead;
    T.ly[i] = SEA_Y + C.lookUp + 0.7 * heave;
    T.lz[i] = pz + fz * C.ahead;
  }
  const rig = (t: number): { eye: [number, number, number]; look: [number, number, number] } => {
    const f = clamp(t / STEP, 0, n - 1), i = Math.min(n - 2, Math.floor(f)), k = f - i;
    const rd = (arr: Float32Array): number => arr[i]! + (arr[i + 1]! - arr[i]!) * k;
    return { eye: [rd(T.ex), rd(T.ey), rd(T.ez)], look: [rd(T.lx), rd(T.ly), rd(T.lz)] };
  };
  const chaseOrbit = (t: number): Orbit => {
    const r = rig(t);
    const dx = r.look[0] - r.eye[0], dy = r.look[1] - r.eye[1], dz = r.look[2] - r.eye[2];
    const flat = Math.hypot(dx, dz), d = Math.hypot(flat, dy);
    return { at: r.look, yaw: Math.atan2(-dx, -dz) / DEG, pitch: Math.atan2(dy, flat) / DEG, half: d * Math.tan((C.fov * DEG) / 2), fov: C.fov };
  };
  const town = builderOrbit(home);
  const left = chaseOrbit(MOVES.up[0]);
  const beach: Orbit = { at: [wreck.x + v.dir.x * BEACH.inland, wreck.y + BEACH.up, wreck.z + v.dir.z * BEACH.inland], yaw: left.yaw + turn(left.yaw, town.yaw) * BEACH.round, pitch: BEACH.pitch, half: BEACH.half, fov: BEACH.fov };
  return {
    rig,
    yaw: left.yaw,
    at(t) {
      const up = ease((t - MOVES.up[0]) / (MOVES.up[1] - MOVES.up[0])), out = ease((t - MOVES.out[0]) / (MOVES.out[1] - MOVES.out[0]));
      const o = between(between(chaseOrbit(t), beach, up), town, out);
      // (Where a big world's stream centres, src/render/stream.ts: never round an eye that the narrowing lens has sent
      // thousands of columns back. Home 16: and not round what is looked at either, but round the town's own picture all
      // through: the world round it is in already when the film begins, her water is well inside its reach, and a centre
      // that travelled with her built the sea's and the bank's chunks on her side afresh, most of the film's garbage.)
      return { ...eyeOf(o), stream: [home.target[0], home.target[2], 0] };
    },
  };
}
