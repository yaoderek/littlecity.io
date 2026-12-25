// Into and out of a job (art-1 fix 6; Sea 27): a glide from the builder's view down to the worker's eyes and back,
// never a cut. Owner: Jobs. Pure.
//
// (Sea 27, Derek 2026-12-16: "like fly mode, where it's super natural to take control of a ship… a really clean
// insertion") One move, not two: the view is an orbit round a point it looks at, and everything about it changes
// together and evenly from the builder's to the job's, eased in and out by the caller:
//   - the point it looks at slides from the middle of the builder's view to where the job's eye looks at the water;
//   - it turns round that point the short way from the builder's heading to the job's (so it comes round behind her
//     facing the way she points), and tilts from the builder's slope to the job's, levelling late;
//   - the picture's size at that point goes from the builder's to the job's evenly (by its log);
//   - and the lens opens from the builder's own picture (a lens so narrow, the eye so far back, that it draws as the
//     builder's flat view does: fly mode's dolly zoom, src/ui/fly.ts) to the job's, evenly in its tangent.
// The eye stands back from the point along the view by what that size and lens need. So the first frame is the
// builder's picture, the last is the job's eye exactly, and nothing between jumps, flashes or turns back. The way out
// is the same path backwards.

import { SEA_Y } from "@/core/grid";
import type { EyePose } from "@/render/api";
import { eyeFocus, streamBetween } from "@/render/stream";

/** Seconds: the way in, and the way out. */
export const GLIDE_IN = 1.1;
export const GLIDE_OUT = 1.0;
/** A glide that turns half way round takes this much longer again (a share of its seconds), so it never whips round. */
export const TURN_MORE = 0.45;
/** The seconds a glide takes, from the builder's heading to the job's eye's (degrees). */
export function glideSeconds(base: number, fromYaw: number, toYaw: number): number {
  return base * (1 + (TURN_MORE * Math.abs(turn(fromYaw, toYaw))) / 180);
}
/** The glide starts at this lens (the builder's picture, near enough: render/eyecam FOV_MIN). */
const FLAT_FOV = 0.5;
/** A second lens the builder's picture is read through, to find the point it looks at and its size there. */
const PROBE_FOV = 10;

const DEG = Math.PI / 180;
export const smooth = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
/** Degrees from a to b the short way (−180 to 180). */
const turn = (a: number, b: number): number => ((((b - a) % 360) + 540) % 360) - 180;

/** An eye as an orbit: the point it looks at, its heading and slope, the picture's half height there, its lens. */
export interface Orbit {
  at: [number, number, number];
  yaw: number;
  pitch: number;
  half: number;
  fov: number;
}

/** The builder's picture as an orbit: the point all its lenses' eyes look at, and its half height there. */
export function builderOrbit(builder: (fov: number) => EyePose): Orbit {
  const a = builder(FLAT_FOV), b = builder(PROBE_FOV);
  const f = forward(a);
  // Both eyes stand on one line through the point, `half / tan(fov / 2)` back from it.
  const ta = Math.tan((a.fov * DEG) / 2), tb = Math.tan((b.fov * DEG) / 2);
  const apart = Math.hypot(a.eye[0] - b.eye[0], a.eye[1] - b.eye[1], a.eye[2] - b.eye[2]);
  const half = apart / Math.max(1e-9, 1 / ta - 1 / tb);
  const d = half / ta;
  return { at: [a.eye[0] + f[0] * d, a.eye[1] + f[1] * d, a.eye[2] + f[2] * d], yaw: a.yaw, pitch: a.pitch, half, fov: a.fov };
}

/**
 * The job's eye as an orbit: it looks at the water (at the height of the builder's point, `floor`) where its view meets
 * it, never nearer than 4 or farther than 80 (a view looking up or flat).
 */
export function jobOrbit(to: EyePose, floor: number): Orbit {
  const f = forward(to);
  const d = f[1] < -0.02 ? Math.min(80, Math.max(4, (floor - to.eye[1]) / f[1])) : 40;
  return { at: [to.eye[0] + f[0] * d, to.eye[1] + f[1] * d, to.eye[2] + f[2] * d], yaw: to.yaw, pitch: to.pitch, half: d * Math.tan((to.fov * DEG) / 2), fov: to.fov };
}

/** The eye of an orbit. */
export function eyeOf(o: Orbit): EyePose {
  const f = forward(o);
  const d = o.half / Math.tan((o.fov * DEG) / 2);
  return { eye: [o.at[0] - f[0] * d, o.at[1] - f[1] * d, o.at[2] - f[2] * d], yaw: o.yaw, pitch: o.pitch, fov: o.fov };
}

/**
 * The eye `s` of the way (0 to 1, already eased) from the builder's view to the job's eye `to`.
 * `builder(fov)` is the eye that draws the builder's picture with that lens (render/eyecam eyeMatchingOrbit).
 * (Platform 24) `home`: the middle of the builder's view (columns x, z). Given, the eye carries where a big world's
 * stream centres (EyePose.stream): from there, sliding to where the job's own eye has it.
 */
export function glidePose(
  builder: (fov: number) => EyePose,
  to: EyePose,
  s: number,
  home?: readonly [number, number],
): EyePose {
  const k = Math.min(1, Math.max(0, s));
  const stream = home ? { stream: streamBetween([home[0], home[1], 0], eyeFocus(to.eye, to.yaw), k) } : {};
  if (k <= 0) return { ...builder(FLAT_FOV), ...stream };
  if (k >= 1) return { eye: [to.eye[0], to.eye[1], to.eye[2]], yaw: to.yaw, pitch: to.pitch, fov: to.fov, ...stream };
  const a = builderOrbit(builder);
  const b = jobOrbit(to, a.at[1]);
  const fov = (2 * Math.atan(lerp(Math.tan((a.fov * DEG) / 2), Math.tan((b.fov * DEG) / 2), k))) / DEG;
  const pose = eyeOf({
    at: [lerp(a.at[0], b.at[0], k), lerp(a.at[1], b.at[1], k), lerp(a.at[2], b.at[2], k)],
    yaw: (((a.yaw + turn(a.yaw, b.yaw) * k) % 360) + 360) % 360,
    // (It keeps the builder's slope a little longer and levels late, so the eye settles onto her from above and never
    // skims a roof on the way.)
    pitch: lerp(a.pitch, b.pitch, k * k),
    half: Math.exp(lerp(Math.log(a.half), Math.log(b.half), k)),
    fov,
  });
  return { ...pose, ...stream };
}

/** The way an eye looks (render/eyecam's convention: yaw 0 looks along −z, pitch up positive). */
function forward(p: { yaw: number; pitch: number }): [number, number, number] {
  const y = p.yaw * DEG,
    x = p.pitch * DEG;
  return [-Math.sin(y) * Math.cos(x), Math.sin(x), -Math.cos(y) * Math.cos(x)];
}

/**
 * (Sea 27) From one job's eye to another's, `s` of the way (already eased): the helm passing to another ship of hers.
 * Both are read as orbits round where they look at the water, and moved between as the glide moves (the point slid,
 * turned the short way, the picture's size and the lens evenly), so the view carries across to her with no cut.
 */
export function eyeBetween(from: EyePose, to: EyePose, s: number): EyePose {
  const k = Math.min(1, Math.max(0, s));
  if (k <= 0) return from;
  if (k >= 1) return to;
  const a = jobOrbit(from, SEA_Y), b = jobOrbit(to, SEA_Y);
  return eyeOf({
    at: [lerp(a.at[0], b.at[0], k), lerp(a.at[1], b.at[1], k), lerp(a.at[2], b.at[2], k)],
    yaw: (((a.yaw + turn(a.yaw, b.yaw) * k) % 360) + 360) % 360,
    pitch: lerp(a.pitch, b.pitch, k),
    half: Math.exp(lerp(Math.log(a.half), Math.log(b.half), k)),
    fov: (2 * Math.atan(lerp(Math.tan((a.fov * DEG) / 2), Math.tan((b.fov * DEG) / 2), k))) / DEG,
  });
}
