// Into and out of a job (art-1 fix 6): a glide from the builder's view down to the worker's eyes and back,
// never a cut. Owner: Jobs. Pure.
//
// As fly mode's take-off (src/ui/fly.ts): first a dolly zoom from the builder's own picture (the eye far
// back with a narrow lens, which looks just as the builder's view does) to an ordinary lens; then the eye
// travels to where the job stands it, looking all the while at a point sliding from the middle of the
// builder's view to the job's own. Across it stays high and comes down late, so it settles onto the spot from above rather than skimming through the town. The way out is the
// same path backwards.

import type { EyePose } from "@/render/api";
import { eyeFocus, streamBetween } from "@/render/stream";

/** Seconds: the way in, and the way out. */
export const GLIDE_IN = 1.0;
export const GLIDE_OUT = 0.9;
/** The dolly zoom starts at this lens (the builder's picture, near enough), and ends at MID_FOV. */
const FLAT_FOV = 0.5;
const MID_FOV = 50;
/** The share of the glide that is the dolly zoom. */
const DOLLY = 0.35;

const DEG = Math.PI / 180;
export const smooth = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
/** A field of view between two, eased so the picture's scale changes evenly (by the tangent). */
const fovBetween = (a: number, b: number, t: number): number =>
  (2 * Math.atan(lerp(Math.tan((a * DEG) / 2), Math.tan((b * DEG) / 2), t))) /
  DEG;

/**
 * The eye `s` of the way (0 to 1, already eased or not) from the builder's view to the job's eye `to`.
 * `builder(fov)` is the eye that draws the builder's picture with that lens (render/eyecam eyeMatchingOrbit).
 * (Platform 24) `home`: the middle of the builder's view (columns x, z). Given, the eye carries where a big world's
 * stream centres (EyePose.stream): there through the dolly zoom, then sliding to the job's own eye's.
 */
export function glidePose(
  builder: (fov: number) => EyePose,
  to: EyePose,
  s: number,
  home?: readonly [number, number],
): EyePose {
  const k = Math.min(1, Math.max(0, s));
  const stream = (u: number): { stream?: [number, number, number] } =>
    home ? { stream: streamBetween([home[0], home[1], 0], eyeFocus(to.eye, to.yaw), u) } : {};
  if (k <= DOLLY)
    return { ...builder(fovBetween(FLAT_FOV, MID_FOV, smooth(k / DOLLY))), ...stream(0) };
  const a = builder(MID_FOV);
  const u = smooth((k - DOLLY) / (1 - DOLLY));
  // Across first, down late: the height follows the square of the way along.
  const down = u * u;
  const eye: [number, number, number] = [
    lerp(a.eye[0], to.eye[0], u),
    lerp(a.eye[1], to.eye[1], down),
    lerp(a.eye[2], to.eye[2], u),
  ];
  // It looks all the way at a point that slides from the middle of the builder's view (where its view meets
  // the ground at the job's height) to a little ahead of the job's eye, so the place stays in the picture.
  const fa = forward(a),
    fb = forward(to);
  const reach = fa[1] < -0.05 ? (to.eye[1] - a.eye[1]) / fa[1] : 30;
  const from = [
    a.eye[0] + fa[0] * reach,
    a.eye[1] + fa[1] * reach,
    a.eye[2] + fa[2] * reach,
  ];
  const ahead = [
    to.eye[0] + fb[0] * 6,
    to.eye[1] + fb[1] * 6,
    to.eye[2] + fb[2] * 6,
  ];
  const dx = lerp(from[0]!, ahead[0]!, u) - eye[0],
    dy = lerp(from[1]!, ahead[1]!, u) - eye[1],
    dz = lerp(from[2]!, ahead[2]!, u) - eye[2];
  return {
    eye,
    yaw: Math.atan2(-dx, -dz) / DEG,
    pitch: Math.atan2(dy, Math.hypot(dx, dz)) / DEG,
    fov: lerp(MID_FOV, to.fov, u),
    ...stream(u),
  };
}

/** The way an eye looks (render/eyecam's convention: yaw 0 looks along −z, pitch up positive). */
function forward(p: EyePose): [number, number, number] {
  const y = p.yaw * DEG,
    x = p.pitch * DEG;
  return [-Math.sin(y) * Math.cos(x), Math.sin(x), -Math.cos(y) * Math.cos(x)];
}
