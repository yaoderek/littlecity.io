// A Boatyard laid by one click (Sea 43): its house on level ground at the shore and its slip of Docks straight out from its
// doors, together, as one undo step. Owner: Sea. Pure.
//
// The square under the pointer may be any of the house's or the slip's, on the land or on the water; where nothing fits
// there, the nearest place along the shore that does (within NEAR squares) is offered, so she need only point at the
// shore. It stands the way she turned it (R), and until then whichever way there is water, its doors toward the usual view
// first. Trees on its ground are felled.

import { above, columnIndex, DIR4, inColumnBounds, key, keyX, keyZ, NO_CELL, type CellKey, type Dir4 } from '@/core/grid';
import { wholeCells, wholeSize } from '@/core/whole';
import type { Edit, Terrain, World } from '@/core/world';
import { HOUSE_LEVEL, slipCells, slipOfHouse } from '@/empire/lights/sea/boatyard';
import { applyEdit, canApply } from '@/world/world';
import { islandOf } from '@/terrain/land';
import type { NoWorks, Stamp } from '../works/stamp';

/** How far from the pointer a place may be found, squares. */
const NEAR = 5;
const WAYS: readonly Dir4[] = [2, 1, 3, 0];

export function stampBoatyard(at: CellKey, world: World, terrain: Terrain, turn: Dir4 | null = null, kept: (c: CellKey) => boolean = () => false): Stamp {
  const none = (no: NoWorks, refusal: string | null = null): Stamp => ({ kind: 'boatyard', edits: [], world, dir: null, placed: 0, wanted: 1, at, refusal: refusal ?? no, good: false, house: NO_CELL, yard: [], no });
  if (at === NO_CELL) return none('rule');
  const height = islandOf(world, terrain).height;
  const land = (x: number, z: number): number => (inColumnBounds(x, z) ? height[columnIndex(x, z)]! : -1);
  const isTree = (c: CellKey): boolean => world.blocks.get(c)?.kind === 'tree';
  const bare = (c: CellKey): boolean => {
    const up = above(c);
    return land(keyX(c), keyZ(c)) === HOUSE_LEVEL && !kept(c) && (!world.blocks.has(c) || isTree(c)) && !world.floors.has(c) && !(up !== NO_CELL && world.blocks.has(up));
  };
  const wet = (c: CellKey): boolean => {
    const up = above(c);
    return land(keyX(c), keyZ(c)) === 0 && !kept(c) && !world.blocks.has(c) && !world.floors.has(c) && !(up !== NO_CELL && world.blocks.has(up));
  };
  const px = keyX(at), pz = keyZ(at);
  // Every place whose house or slip is within NEAR of the pointer, the nearest first; of two as near, the way first asked for.
  const places: { first: CellKey; rot: Dir4; far: number }[] = [];
  (turn === null ? WAYS : [turn]).forEach((rot, way) => {
    const [ax, az] = DIR4[rot]!;
    for (let x = px - NEAR - 7; x <= px + NEAR + 7; x++)
      for (let z = pz - NEAR - 7; z <= pz + NEAR + 7; z++) {
        // (Its front row's first square on the shore, the next one on the water: nearly every square fails here.)
        if (land(x, z) !== HOUSE_LEVEL || land(x + ax, z + az) !== HOUSE_LEVEL || land(x + 2 * ax, z + 2 * az) !== 0) continue;
        const first = key(x, HOUSE_LEVEL, z);
        const cells = wholeCells('boatyard', first, rot);
        if (!cells) continue;
        const squares = [...cells.map((c) => ({ x: keyX(c), z: keyZ(c) })), ...slipOfHouse(first, rot)];
        const far = Math.min(...squares.map((q) => Math.hypot(q.x - px, q.z - pz)));
        if (far <= NEAR) places.push({ first, rot, far: far + way * 0.01 + 0.001 * Math.hypot(x + ax - px, z + az - pz) });
      }
  });
  places.sort((a, b) => a.far - b.far || a.first - b.first);
  let reason: string | null = null;
  for (const { first, rot } of places) {
    const cells = wholeCells('boatyard', first, rot)!, slip = slipCells(first, rot);
    if (cells.length !== wholeSize('boatyard') || !cells.every(bare) || !slip.every(wet)) continue;
    const edits: Edit[] = [
      ...cells.filter(isTree).map((cell): Edit => ({ type: 'eraseBlock', cell })),
      ...cells.map((cell, color): Edit => ({ type: 'placeBlock', cell, kind: 'boatyard', color, rot, from: null })),
      ...slip.map((cell): Edit => ({ type: 'placeBlock', cell, kind: 'dock', color: 0, rot, from: null })),
    ];
    let now = world, why: string | null = null;
    for (const e of edits) {
      const v = canApply(now, terrain, e);
      if (!v.ok) {
        why = v.reason;
        break;
      }
      now = applyEdit(now, terrain, e);
    }
    if (why !== null) {
      reason ??= why;
      continue;
    }
    return { kind: 'boatyard', edits, world: now, dir: null, placed: 1, wanted: 1, at: first, refusal: null, good: false, house: first, yard: cells.filter((c) => c !== first), no: null, turn: rot };
  }
  return reason !== null ? none('rule', reason) : none('shore');
}
