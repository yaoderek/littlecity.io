// Felling by a right-click (Slice 04f; Platform 29: direct). Owner: Home (src/ui/lights).
//
// No mark on the trees (Slice 04d) and no Axe (Slice 04f: Derek, 2026-12-16, "It's confusing how it's right-click to
// delete when you can just right-click delete most trees anyway"). A right-click on a tree she may fell (the rules'
// `fellable`) fells it where she clicked: it comes down and its Block comes (src/life/lights/work/fell.system.ts).
// `fellAt` is asked by the interface's erase first. The trees are asked only at a right-click.

import type { CellKey } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import type { LifeStage } from '@/life/api';
import { empireOf, landingOf } from '@/life/lights/empire';
import { fellableTrees, fellTree } from '@/life/lights/work/fell.system';

/** (Slice 04) The trees looked at for the one under the pointer, and how near (px) the pointer must be to it. */
const HOVER_TREES = 80;
const HOVER = 26;

export interface Felling {
  /**
   * (Slice 04f) A right-click at this point of the screen (CSS px over the layer), on block `cell` (null: the ground):
   * the tree she may fell there is felled. False: no tree of hers there, the click erases as before.
   */
  fellAt(x: number, y: number, cell: CellKey | null): boolean;
}

export function createFelling(stage: LifeStage, worldToScreen: (p: Vec3) => readonly [number, number]): Felling {
  type Tree = { cell: CellKey; x: number; y: number; z: number };
  /** (Slice 04d) The tree nearest this point of the screen within HOVER px (on its crown or trunk), or null. */
  const under = (trees: readonly Tree[], x: number, y: number): Tree | null => {
    let best: Tree | null = null;
    let bd = HOVER;
    for (const q of trees) {
      const [sx, sy] = worldToScreen([q.x, q.y, q.z]);
      // (The point is over the crown: the pointer on the trunk or the crown both count.)
      const d = Math.hypot(sx - x, Math.max(0, y - sy - HOVER * 1.6) + Math.max(0, sy - y - HOVER * 0.6));
      if (d < bd) [bd, best] = [d, q];
    }
    return best;
  };
  return {
    fellAt(x, y, cell) {
      // (Home 04: until the first roof is up nothing is felled.)
      if (empireOf(stage)?.homes === 0) return false;
      // The block picked: a tree of hers is felled; anything else is erased.
      if (cell !== null && fellTree(stage, cell)) return true;
      // The ground picked: a tree whose crown stands over the point (the pick sees only its trunk's square).
      const fire = landingOf(stage)?.fire ?? null;
      const q = under(fellableTrees(stage, HOVER_TREES, fire ? { x: fire.x + 0.5, z: fire.z + 0.5 } : null), x, y);
      return !!q && fellTree(stage, q.cell);
    },
  };
}
