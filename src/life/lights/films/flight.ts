// Between play and a film (Slice 06, Derek 2026-12-24: "a natural transition from the gameplay into the scene and seamless
// out as well"). Pure. Owner: Slice.
//
// One unbroken move from the eye she plays through to the film's, and the same way back. Both ends are live: her view goes
// on as her helm has it, the film's as its shot has it, and the move is the share between them, which starts and ends at
// rest. So its first frame is her last, its last frame is hers again, and nothing jumps there in place, angle, lens or
// speed. The eye goes round what the film is about (never through it), nearer or farther by its log; what it looks at
// slides from the one to the other.

import type { EyePose } from '@/render/api';
import { headingOf } from '@/empire/voyage/sailing';

const DEG = Math.PI / 180;
export const smooth = (t: number): number => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
/** Degrees from a to b the short way. */
export const turnOf = (a: number, b: number): number => ((((b - a) % 360) + 540) % 360) - 180;

/** How far before an eye the thing it looks at is taken to be: as far as the middle, within these (columns). */
const NEAR = 5, FAR = 60;
/** An eye is never read as nearer the middle than this: its way round would be a spin. */
const CORE = 1.5;

/** The eye `s` of the way (0 to 1, already eased) from `a` to `b`, round the middle (x, z). */
export function flight(a: EyePose, b: EyePose, s: number, mid: { readonly x: number; readonly z: number }): EyePose {
  if (s <= 0) return a;
  if (s >= 1) return b;
  const ax = a.eye[0] - mid.x, az = a.eye[2] - mid.z, bx = b.eye[0] - mid.x, bz = b.eye[2] - mid.z;
  const ra = Math.hypot(ax, az), rb = Math.hypot(bx, bz);
  let x = lerp(a.eye[0], b.eye[0], s), z = lerp(a.eye[2], b.eye[2], s);
  if (ra > CORE && rb > CORE) {
    const from = Math.atan2(ax, az), turn = turnOf(from / DEG, Math.atan2(bx, bz) / DEG) * DEG;
    const r = Math.exp(lerp(Math.log(ra), Math.log(rb), s)), at = from + turn * s;
    [x, z] = [mid.x + Math.sin(at) * r, mid.z + Math.cos(at) * r];
  }
  const y = lerp(a.eye[1], b.eye[1], s);
  const A = ahead(a, ra), B = ahead(b, rb);
  const dx = lerp(A[0], B[0], s) - x, dy = lerp(A[1], B[1], s) - y, dz = lerp(A[2], B[2], s) - z;
  return {
    eye: [x, y, z],
    yaw: headingOf(dx, dz),
    pitch: Math.atan2(dy, Math.hypot(dx, dz)) / DEG,
    fov: (2 * Math.atan(lerp(Math.tan((a.fov * DEG) / 2), Math.tan((b.fov * DEG) / 2), s))) / DEG,
  };
}
/** What an eye looks at: along its view, as far off as the middle is. */
function ahead(p: EyePose, r: number): [number, number, number] {
  const d = Math.max(NEAR, Math.min(FAR, r)), y = p.yaw * DEG, x = p.pitch * DEG;
  return [p.eye[0] - Math.sin(y) * Math.cos(x) * d, p.eye[1] + Math.sin(x) * d, p.eye[2] - Math.cos(y) * Math.cos(x) * d];
}

export const FLIGHT = {
  /** Seconds a flight takes at the least and the most; one skipped home. */
  least: 1.15,
  most: 1.8,
  skipped: 0.5,
  /** The world slows to a stand as it leaves and gathers way as it lands, over so long (seconds). */
  slows: 0.45,
} as const;

/** Seconds from one eye to the other: longer the farther it goes and the more it turns. `skipped`: about half a second, a little more from far off. */
export function flightSeconds(a: EyePose, b: EyePose, skipped = false): number {
  const far = Math.hypot(a.eye[0] - b.eye[0], a.eye[1] - b.eye[1], a.eye[2] - b.eye[2]);
  if (skipped) return FLIGHT.skipped + Math.min(0.25, far / 360);
  return Math.min(FLIGHT.most, FLIGHT.least + far / 90 + Math.abs(turnOf(a.yaw, b.yaw)) / 300);
}

/** The world's pace as the film leaves (`t` seconds into the flight) and as it lands (`t` seconds before it does). */
export const paceAt = (t: number, over: number = FLIGHT.slows): number => 1 - smooth(t / over);
/** How far something under way at 1 a second still goes from `t` seconds into its slowing. */
export function stillToGo(t: number, over: number = FLIGHT.slows): number {
  const u = Math.max(0, Math.min(1, t / over));
  // (The rest of the area under 1 − (3u² − 2u³).)
  return over * (0.5 - (u - u ** 3 + u ** 4 / 2));
}
