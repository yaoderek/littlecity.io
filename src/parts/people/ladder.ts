// A ladder the town puts up against a face in the ground where its people need to climb it
// (src/life/people/footing.ts, drawn by src/life/people/ladders.system.ts). Two rough rails and rungs in
// the hand-drawn wood of the town's carts and sheds, leaning on the face: its feet LADDER_FOOT out from
// it on the low ground, its top over the lip, a little above it. World units, one mesh per height.
//
// Its frame: the face is the plane z = 0, the low ground y = 0 on the side z < 0; +z goes into the face.

import { compose, rotationX, translation } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';

const RAIL_W = 0.026;
const RAIL_D = 0.03;
const HALF = 0.115;
const RUNG = 0.17;
/** How far its top stands above the lip, to step off onto it. */
const OVER = 0.16;

const cache = new Map<string, MeshData>();

/** A ladder `rise` high (world units), its feet `foot` out from the face. */
export function ladderMesh(rise: number, foot: number): MeshData {
  const k = `${rise.toFixed(3)}:${foot.toFixed(3)}`;
  let m = cache.get(k);
  if (m) return m;
  const b = new MeshBuilder({ ink: 'ladder' });
  // Leaning back from upright by the angle that puts its feet `foot` out and its top just past the lip.
  const len = Math.hypot(rise + OVER, foot);
  const lean = Math.atan2(foot, rise + OVER);
  b.at(compose(translation(0, 0, -foot), rotationX(lean)), () => {
    b.setColor('#b98656').setPattern(PATTERN.planks);
    // The rails, and the rungs between them.
    b.box([-HALF - RAIL_W, 0, -RAIL_D / 2], [-HALF, len, RAIL_D / 2]);
    b.box([HALF, 0, -RAIL_D / 2], [HALF + RAIL_W, len, RAIL_D / 2]);
    b.setColor('#d3a674');
    const n = Math.max(2, Math.floor((len - 0.08) / RUNG));
    for (let i = 1; i <= n; i++) {
      const y = i * ((len - 0.06) / n);
      b.box([-HALF, y - 0.014, -0.016], [HALF, y + 0.014, 0.016]);
    }
  });
  m = b.build();
  cache.set(k, m);
  return m;
}
