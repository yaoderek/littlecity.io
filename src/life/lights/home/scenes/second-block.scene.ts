// Home 05's prepared scene: `?empire=new&ready=second-block`. The first afternoon at the landing: the first
// roof is up by the fire, five Blocks are left and one is in the hand. The note says to try a Block beside the
// house, or on top, and both squares are marked; whichever is taken is the first Discovery
// (../first-shape/first-shape.rules.ts): a pencil line round it, its name on the ground, its Blocks.

import { columnIndex } from '@/core/grid';
import { MAT } from '@/core/world';
import { defineScene } from '@/app/ready/scene';
import type { Piece, Stage } from '@/app/lights-ready';

/** The first roof in seed 7's frame as first drawn (kept for what reads it; the scene finds its own place, roofPiece). */
export const ROOF: Piece = { id: 'roof', kind: 'house', cols: [[68, 96]], floors: 1, color: 2, phase: 'first' };

/**
 * The first roof where the guide would mark it: two or three columns from the fire on level grass with level
 * ground three columns round (room for the second Block, and no cliff beside: a roof alone at a cliff's edge is
 * the rules' Lookout cottage, a Discovery of its own). In seed 7's frame, so later pieces are set beside it.
 */
export function roofPiece(st: Stage): Piece {
  const g = st.g.terrain;
  const h = (x: number, z: number): number => g.height[columnIndex(x, z)] ?? -1;
  let best: [number, number] | null = null, bestD = Infinity;
  for (let x = 52; x <= 88; x++) {
    for (let z = 80; z <= 112; z++) {
      const [cx, cz] = st.colsOf({ ...ROOF, cols: [[x, z]] })[0]!;
      const d = Math.hypot(cx + 0.5 - st.fire.x, cz + 0.5 - st.fire.z);
      if (d < 2 || d > 6) continue;
      const h0 = h(cx, cz);
      if (h0 <= 0) continue;
      let level = true;
      for (let dx = -3; dx <= 3 && level; dx++) for (let dz = -3; dz <= 3 && level; dz++) level = h(cx + dx, cz + dz) === h0 && g.material[columnIndex(cx + dx, cz + dz)] !== MAT.sand;
      if (!level) continue;
      const score = Math.abs(d - 3);
      if (score < bestD) {
        bestD = score;
        best = [x, z];
      }
    }
  }
  return best ? { ...ROOF, cols: [best] } : ROOF;
}

/** Back to the landing as it was at the hand-over, then the one roof (the night scene's house and hours are not wanted). */
export function firstRoof(st: Stage, roof: Piece = roofPiece(st)): [number, number] {
  st.b.world = st.g.world;
  st.plans = null;
  st.play = 0;
  st.e = st.fresh(null);
  st.look();
  const before = st.e.blocks;
  st.build([roof]);
  st.look();
  // WRITTEN: the roof took one Block (the builder sets pieces down without the hand's price).
  st.grant({ setBlocks: before - 1 });
  st.tick(2);
  return st.at.get('roof')?.[0] ?? st.colsOf(roof)[0]!;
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
  up() {
    // The Block in the hand, picked up as the player picks it up.
    setTimeout(() => {
      const house = document.querySelector<HTMLElement>('.lc-item[data-item="house"]');
      if (house && house.getAttribute('aria-pressed') !== 'true') house.click();
    }, 700);
  },
});
