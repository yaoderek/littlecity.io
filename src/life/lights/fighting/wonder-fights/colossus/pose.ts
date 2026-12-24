// Where the Colossus's west fist must be for its ball to hang or be dragged where the rules have it (Fighting 25; World 18). Pure.

import { ARM, BODY, type V3 } from './bones';
import { PLACE } from './place';

/** Its west shoulder at rest, about its middle; how far its fist goes from there. */
const S = { x: BODY.pelvis[0] - BODY.shoulder[0], y: BODY.pelvis[1] + BODY.waist[1] + BODY.shoulder[1], z: BODY.pelvis[2] };
const REACH = ARM.upper + ARM.fore + ARM.grip - 0.6, CHAIN = PLACE.ball.chain;

/** Its fist (about its middle) for the ball at (x, y, z) of the chart: over the ball by its chain's length, no farther than its arm goes, clear of its body. */
export function fistOver(bx: number, by: number, bz: number, taut: number, out: V3): V3 {
  const x = bx - PLACE.middle.x, z = bz - PLACE.middle.z, long = CHAIN * taut;
  // (Reached out toward the ball, not straight over it: a man swinging a weight leans his arm along the pull.)
  let hx = S.x + (x - S.x) * 0.45, hy = Math.min(by + long, S.y + 9), hz = S.z + (z - S.z) * 0.45;
  for (let i = 0; i < 12; i++) {
    let dx = hx - S.x, dy = hy - S.y, dz = hz - S.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    if (d > REACH) [hx, hy, hz] = [S.x + (dx / d) * REACH, S.y + (dy / d) * REACH, S.z + (dz / d) * REACH];
    dx = hx - x; dy = hy - by; dz = hz - z; d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    if (d > CHAIN) [hx, hy, hz] = [x + (dx / d) * CHAIN, by + (dy / d) * CHAIN, z + (dz / d) * CHAIN];
    // (Across its breast, never across its face.)
    if (hx > -8.5 && hz < 0) hy = Math.min(hy, 32 - 3 * Math.min(1, (hx + 8.5) / 4));
    if (hz > -5 && hx > -10.5 && hy < 40) hx = -10.5;
  }
  out[0] = hx; out[1] = hy; out[2] = hz;
  return out;
}
