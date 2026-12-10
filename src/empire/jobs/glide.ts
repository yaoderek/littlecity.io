// Into and out of a job (art-1 fix 6): a glide from the builder's view down to the worker's eyes and back,
// never a cut. Owner: Jobs. Pure.
//
// As fly mode's take-off (src/ui/fly.ts): first a dolly zoom from the builder's own picture (the eye far
// back with a narrow lens, which looks just as the builder's view does) to an ordinary lens; then the eye
// travels to where the job stands it, turning to look as the job looks. Across it stays high and comes down
// late, so it settles onto the spot from above rather than skimming through the town. The way out is the
// same path backwards.

import type { EyePose } from '@/render/api';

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
const wrap = (a: number): number => ((((a + 180) % 360) + 360) % 360) - 180;
/** A field of view between two, eased so the picture's scale changes evenly (by the tangent). */
const fovBetween = (a: number, b: number, t: number): number => (2 * Math.atan(lerp(Math.tan((a * DEG) / 2), Math.tan((b * DEG) / 2), t))) / DEG;

/**
 * The eye `s` of the way (0 to 1, already eased or not) from the builder's view to the job's eye `to`.
 * `builder(fov)` is the eye that draws the builder's picture with that lens (render/eyecam eyeMatchingOrbit).
 */
export function glidePose(builder: (fov: number) => EyePose, to: EyePose, s: number): EyePose {
  const k = Math.min(1, Math.max(0, s));
  if (k <= DOLLY) return builder(fovBetween(FLAT_FOV, MID_FOV, smooth(k / DOLLY)));
  const a = builder(MID_FOV);
  const u = smooth((k - DOLLY) / (1 - DOLLY));
  // Across first, down late: the height follows the square of the way along.
  const down = u * u;
  return {
    eye: [lerp(a.eye[0], to.eye[0], u), lerp(a.eye[1], to.eye[1], down), lerp(a.eye[2], to.eye[2], u)],
    yaw: a.yaw + wrap(to.yaw - a.yaw) * u,
    pitch: lerp(a.pitch, to.pitch, u),
    fov: lerp(MID_FOV, to.fov, u),
  };
}
