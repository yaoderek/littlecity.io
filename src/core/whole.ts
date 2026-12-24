// Pieces that stand on several squares and are one thing (Home 19): Empire's Brickworks (1 × 2) and Factory (2 × 3), and since
// Home 19b its Sawpit and Quarry (1 × 2). Pure.
//
// Each square holds a block of the kind; its `color` says which part of the footprint it is (0 is the first) and its `rot`
// the way the whole runs, so any square alone tells where the rest are. They are laid together, make one structure
// (src/resolve/structures.ts), and go together (src/world/world.ts `eraseBlock`).

import { DIR4, inBounds, key, keyX, keyY, keyZ, NO_CELL, type CellKey, type Dir4 } from './grid';
import type { PlacedKind } from './kinds';

export type WholeKind = 'brickworks' | 'factory' | 'sawpit' | 'quarry' | 'boatyard';
/** Of those, the block works: each makes Blocks and takes a role of its name (a Boatyard builds boats: src/empire/lights/sea/boatyard.ts). */
export type BlockWorks = Exclude<WholeKind, 'boatyard'>;

/** Each kind's squares, by part: [along the way it runs, to the right of it]. */
const SQUARES: Readonly<Record<WholeKind, readonly (readonly [along: number, side: number])[]>> = {
  // The furnace, then the firing shed.
  brickworks: [[0, 0], [1, 0]],
  // The hall's back pair, its front pair, the loading bay.
  factory: [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]],
  // The saw shed, its log along both.
  sawpit: [[0, 0], [1, 0]],
  // The rail and the stones, then the cut face: it runs to the rock.
  quarry: [[0, 0], [1, 0]],
  // (Sea 43) The boathouse's back pair and the paint shop's, then the front of both, at the water: it runs out to sea.
  boatyard: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]],
};

export const isWhole = (kind: PlacedKind | string): kind is WholeKind => kind === 'brickworks' || kind === 'factory' || kind === 'sawpit' || kind === 'quarry' || kind === 'boatyard';
export const isBlockWorks = (kind: PlacedKind | string): kind is BlockWorks => isWhole(kind) && kind !== 'boatyard';
/** She turns it as she likes (R); a Quarry runs to its rock, whichever way that is. */
export const turnsWhole = (kind: PlacedKind | string): kind is WholeKind => isWhole(kind) && kind !== 'quarry';
/** How many squares a kind stands on. */
export const wholeSize = (kind: WholeKind): number => SQUARES[kind].length;

/** Its squares by part, the first at `first`, running `rot`; null: off the map. */
export function wholeCells(kind: WholeKind, first: CellKey, rot: Dir4): CellKey[] | null {
  if (first === NO_CELL) return null;
  const [ax, az] = DIR4[rot]!, [sx, sz] = DIR4[((rot + 1) & 3) as Dir4]!;
  const out: CellKey[] = [];
  for (const [a, s] of SQUARES[kind]) {
    const x = keyX(first) + ax * a + sx * s, y = keyY(first), z = keyZ(first) + az * a + sz * s;
    if (!inBounds(x, y, z)) return null;
    out.push(key(x, y, z));
  }
  return out;
}

/** The first square of the whole that `cell` is part `part` of. */
export function wholeFirst(kind: WholeKind, cell: CellKey, part: number, rot: Dir4): CellKey {
  const at = SQUARES[kind][part];
  if (!at) return NO_CELL;
  const [ax, az] = DIR4[rot]!, [sx, sz] = DIR4[((rot + 1) & 3) as Dir4]!;
  const x = keyX(cell) - ax * at[0] - sx * at[1], y = keyY(cell), z = keyZ(cell) - az * at[0] - sz * at[1];
  return inBounds(x, y, z) ? key(x, y, z) : NO_CELL;
}

interface Part { kind: PlacedKind; color: number; rot: number }

/** Every square standing of the whole that the block at `cell` belongs to, that square among them; just it for any other piece. */
export function wholeAt(blocks: { get(c: CellKey): Part | undefined }, cell: CellKey): CellKey[] {
  const b = blocks.get(cell);
  if (!b || !isWhole(b.kind)) return [cell];
  const kind = b.kind, rot = b.rot as Dir4, first = wholeFirst(kind, cell, b.color, rot);
  const all = wholeCells(kind, first, rot);
  if (!all) return [cell];
  return all.filter((c, part) => {
    const o = blocks.get(c);
    return o?.kind === kind && o.rot === rot && o.color === part;
  });
}
