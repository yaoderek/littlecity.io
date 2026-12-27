// (Look 09) The white water round a small rock, as the shores have it: a thin wash close to the stone, now wider and now
// narrower, and past it two or three brush strokes that taper. In the sea's own ink, so no pen line runs round it (a pen
// line round a white pad reads as a paper cut-out, and by night as a violet one). Owner: Look.

import type { Vec3 } from '@/core/mat4';
import type { MeshBuilder } from '@/gen/mesh';
import { PATTERN } from '@/gen/mesh';
import { PALETTE } from '@/style/palette';
import { seaInk } from '../actors/kit';

const UP: Vec3 = [0, 1, 0], NORMALS = [UP, UP, UP, UP];

/** Round (x, z), a rock of radius `r` at the waterline `y`; `look` turns it, so no two stand alike. Leaves the builder's ink on the sea's. */
export function surf(b: MeshBuilder, x: number, y: number, z: number, r: number, look: number): void {
  b.setPattern(PATTERN.none).setColor(PALETTE.foam).setInkId(seaInk());
  const at = (a: number, d: number, h: number): Vec3 => [x + Math.cos(a) * d, y + h, z - Math.sin(a) * d];
  const band = (from: number, long: number, n: number, line: (a: number, k: number) => [number, number], h: number): void => {
    for (let i = 0; i < n; i++) {
      const p = from + (long * i) / n, q = from + (long * (i + 1)) / n, [p0, p1] = line(p, i / n), [q0, q1] = line(q, (i + 1) / n);
      b.quad(at(p, p0, h), at(p, p1, h), at(q, q1, h), at(q, q0, h), { normals: NORMALS });
    }
  };
  // Close to the stone: from under its foot to just past it.
  band(0, Math.PI * 2, 26, (a) => [r * 0.8, r * (1.045 + 0.035 * Math.sin(a * 3 + look * 1.9) + 0.025 * Math.sin(a * 5 + look))], 0.012);
  // Past it: strokes lifted off the paper at both ends.
  let a0 = look * 1.7;
  for (const [long, gap, off] of [[1.5, 0.75, 1.2], [0.9, 0.95, 1.27], [1.2, 0.9, 1.22]] as const) {
    band(a0, long, 9, (_a, k) => {
      const wide = 0.5 * Math.min(0.045, r * 0.04) * Math.sin(Math.PI * k);
      return [r * off - wide, r * off + wide];
    }, 0.014);
    a0 += long + gap;
  }
}
