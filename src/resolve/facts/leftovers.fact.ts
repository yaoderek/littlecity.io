// Leftovers (catalogue part U): a connected patch of bare grass bounded on
// every side by structures, floors, fences, walls, cliffs or water.

import { DIR4, key, keyX, keyY, keyZ, type CellKey, SCAN_X0, SCAN_Z0, SCAN_X1, SCAN_Z1 } from '@/core/grid';
import type { StructureId } from '../plan';
import { defineFact } from './api';
import { wildGrass } from './grass.fact';
import { DIRS, edgeBetween, ground } from './lib';

export type LeftoverBound = 'structure' | 'floor' | 'fence' | 'wall' | 'cliff' | 'water';

export interface Leftover {
  /** Bare grass cells (see wildGrass), ascending. Side by side, or one terrain step apart, and not split by an edge piece. */
  cells: readonly CellKey[];
  area: number;
  /** What bounds it. */
  bounds: ReadonlySet<LeftoverBound>;
  /** Street (path) regions and plaza regions it touches. */
  streets: readonly StructureId[];
  plazas: readonly StructureId[];
  /** Block structures it touches. */
  structures: readonly StructureId[];
}

export interface Leftovers {
  list: readonly Leftover[];
  byCell: ReadonlyMap<CellKey, Leftover>;
}

export const leftovers = defineFact<Leftovers>('leftovers', (f) => {
  const grass = wildGrass(f);
  const list: Leftover[] = [];
  const byCell = new Map<CellKey, Leftover>();
  // (Platform 33) Tables of the scan box's columns, not sets of cells: bare grass lies on the ground, one cell a column.
  const X0 = SCAN_X0, Z0 = SCAN_Z0, X1 = SCAN_X1, Z1 = SCAN_Z1, wide = Math.max(0, X1 - X0);
  const seen = new Uint8Array(wide * Math.max(0, Z1 - Z0));
  /** The columns with an edge piece on a side: the others need not be asked for theirs. */
  const lined = new Uint8Array(seen.length);
  const line = (x: number, z: number): void => {
    if (x >= X0 && x < X1 && z >= Z0 && z < Z1) lined[x - X0 + (z - Z0) * wide] = 1;
  };
  f.world.edges.forEach((_, e) => {
    const c = e >> 1, x = keyX(c), z = keyZ(c);
    line(x, z);
    line(x + 1 - (e & 1), z + (e & 1));
  });
  for (const start of grass.cells) {
    const from = keyX(start) - X0 + (keyZ(start) - Z0) * wide;
    if (seen[from] === 1) continue;
    const cells: CellKey[] = [];
    const bounds = new Set<LeftoverBound>();
    const streets = new Set<StructureId>();
    const plazas = new Set<StructureId>();
    const structures = new Set<StructureId>();
    let open = false;
    const stack = [start];
    seen[from] = 1;
    while (stack.length) {
      const c = stack.pop()!;
      cells.push(c);
      const x = keyX(c), y = keyY(c), z = keyZ(c), edges = lined[x - X0 + (z - Z0) * wide] === 1;
      for (const d of DIRS) {
        const nx = x + DIR4[d]![0], nz = z + DIR4[d]![1];
        if (nx < X0 || nx > X1 - 1 || nz < Z0 || nz > Z1 - 1) {
          open = true;
          continue;
        }
        const edge = edges ? edgeBetween(f, c, d) : undefined;
        if (edge) {
          bounds.add(edge);
          continue;
        }
        const nh = ground(f, nx, nz), at = nx - X0 + (nz - Z0) * wide, bare = grass.at(nx, nz);
        // Bare grass at this level: nothing stands there. (Most steps are this one.)
        if (bare && nh === y) {
          if (seen[at] === 0) {
            seen[at] = 1;
            stack.push(key(nx, nh, nz));
          }
          continue;
        }
        // What bounds a patch that is not one is not asked for: only how far it goes.
        if (open && !bare) continue;
        // Something standing at this level beside it.
        const same = key(nx, y, nz);
        const sameKind = f.kinds.get(same);
        if (sameKind !== undefined) {
          bounds.add(sameKind === 'fence' || sameKind === 'wall' ? sameKind : 'structure');
          structures.add(f.structureAt.get(same)!);
          continue;
        }
        if (nh === 0) {
          bounds.add('water');
          continue;
        }
        if (Math.abs(nh - y) >= 2) {
          bounds.add('cliff');
          continue;
        }
        const g = key(nx, nh, nz);
        if (bare) {
          if (seen[at] === 0) {
            seen[at] = 1;
            stack.push(g);
          }
          continue;
        }
        const k = f.kinds.get(g);
        if (k !== undefined) {
          bounds.add(k === 'fence' || k === 'wall' ? k : 'structure');
          structures.add(f.structureAt.get(g)!);
          continue;
        }
        const floor = f.world.floors.get(g);
        if (floor) {
          bounds.add('floor');
          if (floor === 'path') streets.add(f.floorAt.get(g)!);
          if (floor === 'plaza') plazas.add(f.floorAt.get(g)!);
          continue;
        }
        open = true; // bare sand or open ground of another kind
      }
    }
    if (open) continue;
    cells.sort((a, b) => a - b);
    const asc = (a: number, b: number): number => a - b;
    const patch: Leftover = {
      cells,
      area: cells.length,
      bounds,
      streets: [...streets].sort(asc),
      plazas: [...plazas].sort(asc),
      structures: [...structures].sort(asc),
    };
    list.push(patch);
    for (const c of cells) byCell.set(c, patch);
  }
  return { list, byCell };
});
