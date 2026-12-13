// Home 05's prepared scene: `?empire=new&ready=second-block`. The first afternoon at the landing: the first
// roof is up by the fire, five Blocks are left and one is in the hand. The note says to try a Block beside the
// house, or on top, and both squares are marked; whichever is taken is the first Discovery
// (../first-shape/first-shape.rules.ts): a pencil line round it, its name on the ground, its Blocks.

import { defineScene } from '@/app/ready/scene';
import type { Piece, Stage } from '@/app/lights-ready';

/** The first roof: one House Block where the prepared town's first house begins (seed 7's frame, turned to fit any landing). */
export const ROOF: Piece = { id: 'roof', kind: 'house', cols: [[68, 96]], floors: 1, color: 2, phase: 'first' };

/** Back to the landing as it was at the hand-over, then the one roof (the night scene's house and hours are not wanted). */
export function firstRoof(st: Stage): [number, number] {
  st.b.world = st.g.world;
  st.plans = null;
  st.play = 0;
  st.e = st.fresh(null);
  st.look();
  const before = st.e.blocks;
  st.build([ROOF]);
  st.look();
  // WRITTEN: the roof took one Block (the builder sets pieces down without the hand's price).
  st.grant({ setBlocks: before - 1 });
  st.tick(2);
  return st.at.get('roof')?.[0] ?? st.colsOf(ROOF)[0]!;
}

export default defineScene({
  id: 'second-block',
  name: 'The second Block',
  sees: 'Afternoon at the landing: one roof by the fire, a Block in hand, the squares beside it and on top of it marked. Set it down: a pencil line runs round the new house, its name is written beside it, its Blocks fly to the count.',
  from: 'night',
  make({ st }) {
    const [x, z] = firstRoof(st);
    return { x: (x + 0.5 + st.fire.x) / 2, z: (z + 0.5 + st.fire.z) / 2, zoom: 3.4 };
  },
});
