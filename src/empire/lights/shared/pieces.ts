// (Platform 33) The world's pieces the look asks for, found in one walk and kept for as long as that world is: the
// look walked every piece of the whole world eight times over, on every edit and every time a district came near
// (the very same world). A world never changes once made. Each list is in the world's own order. Owner: Platform.

import { below, keyY, type CellKey } from '@/core/grid';
import type { World } from '@/core/world';
import { ruinUninhabitable } from '@/world/damage';

export interface Pieces {
  /** Docks at the water, sound. */
  docks: readonly CellKey[];
  /** Sound house blocks with nothing under them. */
  bases: readonly CellKey[];
  /** Trees, sound. */
  trees: readonly CellKey[];
  arches: readonly CellKey[];
  autos: readonly CellKey[];
  /** Pieces so broken that their building is a ruin nobody lives in. */
  ruins: readonly CellKey[];
}

const kept = new WeakMap<World, Pieces>();

export function piecesOf(world: World): Pieces {
  const had = kept.get(world);
  if (had) return had;
  const docks: CellKey[] = [], bases: CellKey[] = [], trees: CellKey[] = [], arches: CellKey[] = [], autos: CellKey[] = [], ruins: CellKey[] = [];
  world.blocks.forEach((b, c) => {
    if (b.ruin && ruinUninhabitable(b.ruin)) ruins.push(c);
    switch (b.kind) {
      case 'dock':
        if (!b.ruin && keyY(c) === 0) docks.push(c);
        break;
      case 'house':
        if (!b.ruin && !world.blocks.has(below(c))) bases.push(c);
        break;
      case 'tree':
        if (!b.ruin) trees.push(c);
        break;
      case 'arch':
        arches.push(c);
        break;
      case 'auto':
        autos.push(c);
        break;
    }
  });
  const out: Pieces = { docks, bases, trees, arches, autos, ruins };
  kept.set(world, out);
  return out;
}
