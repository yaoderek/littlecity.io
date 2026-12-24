// (Platform 33) The world's pieces the look asks for, found in one walk and kept for as long as that world is: the
// look walked every piece of the whole world eight times over, on every edit and every time a district came near
// (the very same world). A world never changes once made. Each list is in the world's own order. Owner: Platform.

import { below, keyY, type CellKey } from '@/core/grid';
import type { World } from '@/core/world';
import { layered } from '@/world/over';
import { cellsOfKind, keptCells } from '@/world/standing';

export interface Pieces {
  /** Docks at the water, sound. */
  docks: readonly CellKey[];
  /** Sound house blocks with nothing under them. */
  bases: readonly CellKey[];
  /** Trees, sound. */
  trees: readonly CellKey[];
  arches: readonly CellKey[];
  autos: readonly CellKey[];
  /** (Sea 43) Every square of a Boatyard's house. */
  boatyards: readonly CellKey[];
}

const kept = new WeakMap<World, { v: Pieces; along: boolean }>();
// (Kept along the edits, @/world/standing: one house more is one cell more.)
const docksOf = keptCells((b, c) => b.kind === 'dock' && !b.ruin && keyY(c) === 0);
const basesOf = keptCells((b, c, w) => b.kind === 'house' && !b.ruin && !w.blocks.has(below(c)));
const treesOf = keptCells((b) => b.kind === 'tree' && !b.ruin);

export function piecesOf(world: World): Pieces {
  const had = kept.get(world), along = layered();
  // (Asked again once edits are laid over, behind the loader: the lists are kept along them from then on. Not asked
  // until the first edit, they were four walks through the whole world in its frame.)
  if (had && (had.along || !along)) return had.v;
  const out: Pieces = { docks: docksOf(world), bases: basesOf(world), trees: treesOf(world), arches: cellsOfKind(world, 'arch'), autos: cellsOfKind(world, 'auto'), boatyards: cellsOfKind(world, 'boatyard') };
  kept.set(world, { v: out, along });
  return out;
}
