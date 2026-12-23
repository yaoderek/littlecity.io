// The ground a block works stands on (Home 18): what a yard laid here would be, and whether it is the best ground for it.
// Owner: Home. Pure. Read for a standing yard (gold.ts) and for one not placed yet (the piece in hand: `readGround`).
//
//   a sawpit      by the woods (3 trees within 3 columns); best in deep woods (8 or more)
//   a quarry      at the foot of rock 2 levels high; best under a high face (3 levels or more)
//   a brickworks  anywhere on land; best by the water, where the clay is (within 2 columns)

import { columnIndex, inColumnBounds, keyX, keyZ, type CellKey } from '@/core/grid';
import type { ShapePlan, Structure } from '@/resolve/plan';
import { faceOf, treesNear, WOOD_REACH, WOOD_TREES } from '@/rules/roles/work-yard.lib';
import type { WorkKind } from './works';

export const BEST = { trees: 8, rise: 3, water: 2 } as const;

/** Whether a yard of these squares may be this kind of works (`fits`), and stands on its best ground (`good`). */
export function groundAt(kind: WorkKind, facts: ShapePlan['facts'], yard: readonly CellKey[]): { fits: boolean; good: boolean } {
  if (kind === 'sawpit') {
    const n = treesNear(facts, yard, WOOD_REACH);
    return { fits: n >= WOOD_TREES && !faceOf(facts, yard), good: n >= BEST.trees };
  }
  if (kind === 'quarry') {
    const f = faceOf(facts, yard);
    return { fits: !!f, good: !!f && f.rise >= BEST.rise };
  }
  return { fits: true, good: byWater(facts, yard) };
}

/** Water within BEST.water columns of any of the squares. */
function byWater(facts: ShapePlan['facts'], yard: readonly CellKey[]): boolean {
  const r = BEST.water;
  for (const c of yard)
    for (let dz = -r; dz <= r; dz++)
      for (let dx = -r; dx <= r; dx++) {
        const x = keyX(c) + dx, z = keyZ(c) + dz;
        if (inColumnBounds(x, z) && facts.terrain.height[columnIndex(x, z)]! === 0) return true;
      }
  return false;
}

/** The yard's squares of a works' house: the path region its 'work-yard' socket lies in. */
export function yardCells(shape: ShapePlan, house: Structure): readonly CellKey[] {
  return yardAt(shape, house, shape.sockets.find((s) => s.type === 'work-yard' && s.structure === house.id)?.cell);
}

/** …with that socket's cell known already (undefined: it has none, and the house's own squares stand in). */
export function yardAt(shape: ShapePlan, house: Structure, socket: CellKey | undefined): readonly CellKey[] {
  if (socket === undefined) return house.cells;
  const id = shape.facts.floorAt.get(socket);
  return (id !== undefined ? shape.structures.get(id)?.cells : undefined) ?? [socket];
}
