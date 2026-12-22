// How the Colossus holds its arm (Fighting 25): where its fist must be for the ball to hang or be dragged where the rules have it, and
// its elbow between. Pure.

import { PLACE } from './place';

export type V3 = [number, number, number];
const { shoulder: S, arm: A, ball: B } = PLACE;
const REACH = A.upper + A.fore - 0.3;

/** Its fist for the ball at (x, y, z): over the ball by its chain's length, no farther from its shoulder than its arm. */
export function fistOver(x: number, y: number, z: number, taut: number, out: V3): V3 {
  const long = B.chain * taut;
  let hx = x, hy = Math.min(y + long, S.y + 6), hz = z;
  for (let i = 0; i < 10; i++) {
    let dx = hx - S.x, dy = hy - S.y, dz = hz - S.z, d = Math.hypot(dx, dy, dz);
    if (d > REACH) [hx, hy, hz] = [S.x + (dx / d) * REACH, S.y + (dy / d) * REACH, S.z + (dz / d) * REACH];
    dx = hx - x; dy = hy - y; dz = hz - z; d = Math.hypot(dx, dy, dz);
    if (d > B.chain) [hx, hy, hz] = [x + (dx / d) * B.chain, y + (dy / d) * B.chain, z + (dz / d) * B.chain];
  }
  out[0] = hx; out[1] = hy; out[2] = hz;
  return out;
}

/** Its elbow, its fist at `h`: bent out to its side and down. */
export function elbowFor(h: Readonly<V3>, out: V3): V3 {
  const dx = h[0] - S.x, dy = h[1] - S.y, dz = h[2] - S.z, d = Math.max(1e-3, Math.min(REACH, Math.hypot(dx, dy, dz)));
  const a = Math.min(A.upper, (A.upper ** 2 - A.fore ** 2 + d * d) / (2 * d)), off = Math.sqrt(Math.max(0, A.upper ** 2 - a * a));
  const ux = dx / d, uy = dy / d, uz = dz / d;
  // (West, a little down and back, square to the line from shoulder to fist.)
  let ex = -0.9, ey = -0.35, ez = 0.35;
  const k = ex * ux + ey * uy + ez * uz;
  ex -= k * ux; ey -= k * uy; ez -= k * uz;
  const l = Math.hypot(ex, ey, ez) || 1;
  out[0] = S.x + ux * a + (ex / l) * off;
  out[1] = S.y + uy * a + (ey / l) * off;
  out[2] = S.z + uz * a + (ez / l) * off;
  return out;
}

/** The frame of a length of arm hung from `from` toward `to` (its mesh hangs down −Y, front toward −Z). */
export function limb(from: Readonly<V3>, to: Readonly<V3>, m: number[]): number[] {
  let yx = from[0] - to[0], yy = from[1] - to[1], yz = from[2] - to[2];
  const l = Math.hypot(yx, yy, yz) || 1;
  yx /= l; yy /= l; yz /= l;
  // Its side stays level where it can: X square to its length and to the way it faces (+Z behind it).
  let xx = yy * 1 - yz * 0, xy = yz * 0 - yx * 1, xz = 0;
  const xl = Math.hypot(xx, xy, xz);
  if (xl < 0.15) [xx, xy, xz] = [1, 0, 0];
  else [xx, xy, xz] = [xx / xl, xy / xl, xz / xl];
  const zx = xy * yz - xz * yy, zy = xz * yx - xx * yz, zz = xx * yy - xy * yx;
  m[0] = xx; m[1] = xy; m[2] = xz; m[3] = 0;
  m[4] = yx; m[5] = yy; m[6] = yz; m[7] = 0;
  m[8] = zx; m[9] = zy; m[10] = zz; m[11] = 0;
  m[12] = from[0]; m[13] = from[1]; m[14] = from[2]; m[15] = 1;
  return m;
}
