// A shaft of light, for the last battle's drawings (Fighting 52): from a lamp to a lens, from the generator to the shield it holds.
import { compose, rotationX, rotationY, translation, type Mat4Like } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { cached } from '@/parts/lights/art';
import { PALETTE } from '@/style/palette';

/** A shaft of light along +Z, one unit long and one across, hardly dying toward its end. */
export const shaftMesh = (): MeshData => cached('last-shaft', () => {
  const b = new MeshBuilder({ ink: 'last-shaft' }), n = 12;
  b.setColor(PALETTE.yellow).setPattern(PATTERN.beam).setInk('shaft');
  const p = (i: number, z: number): [number, number, number] => [Math.cos((i / n) * Math.PI * 2) * 0.5, Math.sin((i / n) * Math.PI * 2) * 0.5, z];
  for (let i = 0; i < n; i++) b.quad(p(i, 0), p(i + 1, 0), p(i + 1, 1), p(i, 1), { edge: [0, 0, 0.25, 0.25] });
  return b.build();
});
/** A frame at `from` whose +Z runs to `to`, `wide` across. */
export function along(from: readonly number[], to: readonly number[], wide: number): Mat4Like {
  const dx = to[0]! - from[0]!, dy = to[1]! - from[1]!, dz = to[2]! - from[2]!, flat = Math.hypot(dx, dz), d = Math.hypot(flat, dy);
  const m = [...compose(translation(from[0]!, from[1]!, from[2]!), rotationY(Math.atan2(dx, dz)), rotationX(-Math.atan2(dy, flat)))];
  for (let i = 0; i < 3; i++) {
    m[i]! *= wide;
    m[4 + i]! *= wide;
    m[8 + i]! *= d;
  }
  return m;
}
