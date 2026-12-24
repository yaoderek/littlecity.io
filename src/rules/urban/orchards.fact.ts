// Orchards (discovery round 1, RC-04): trees planted on a grid. Nobody
// plants a wild grove in rows, so trees standing in a lattice of spacing 2
// are an orchard.
//
// Reads only the shape-stage base (kinds, terrain, floors), so a roles rule
// may read it too: R-P01 (tree species) could make every orchard tree a
// fruit tree (see docs/swarm/requests/disc1-fill.md). U18 dresses it.
//
// A lattice tree: a tree block on the ground (its terrain top), on grass or a
// garden (not a plaza, not sand), with another such tree exactly 2 cells away
// along x or z on the same level, and no tree right beside it (1 away along x
// or z). Lattice trees 2 apart along x or z, or diagonally (2, 2), belong to
// one orchard. An orchard has `orchardMin()` or more trees (six; four on the
// Empire's chart) and holds at least
// one full 2 × 2 of the lattice (four trees at the corners of a square of
// side 2).
//
// `cells`: the ground cells of the orchard's bounding box (its trees' span),
// for dressing: the grass between the rows.

import { columnIndex, inColumnBounds, keyX, keyY, keyZ, NO_CELL, type CellKey, key, SIZE_X, SIZE_Z } from '@/core/grid';
import { MAT } from '@/core/world';
import { defineFact } from '@/resolve/facts/api';
import { joinable } from '@/resolve/joined';

/** The fewest lattice trees that make an orchard. */
export const ORCHARD_MIN = 6;
/** (Fighting 29, Derek 2026-12-17: "4 trees in Empire") The same on the Empire's chart: one full 2 × 2. */
export const ORCHARD_MIN_EMPIRE = 4;
/** The Free game's largest map (columns a side); the Empire's chart is wider. */
const FREE_WIDEST = 256;
let asked: number | null = null;
/** For a test that plays the Empire's landing on a map of its own size: the fewest trees asked for (null: by the map). */
export function setOrchardMin(n: number | null): void {
  asked = n;
}
export const orchardMin = (): number => asked ?? (SIZE_X > FREE_WIDEST ? ORCHARD_MIN_EMPIRE : ORCHARD_MIN);

export interface Orchard {
  /** Its trees' cells, ascending. */
  trees: readonly CellKey[];
  /** The ground cells of the box the trees span (trees included), ascending. */
  cells: readonly CellKey[];
}

export interface Orchards {
  list: readonly Orchard[];
  /** The orchard a tree cell belongs to. */
  byTree: ReadonlyMap<CellKey, Orchard>;
}

export const orchards = defineFact<Orchards>('orchards', (f) => {
  const ground = (x: number, z: number): number => (x < 0 || z < 0 || x > SIZE_X - 1 || z > SIZE_Z - 1 ? -1 : f.terrain.height[columnIndex(x, z)]!);
  const grassy = (c: CellKey): boolean => {
    const floor = f.world.floors.get(c);
    if (floor === 'plaza' || floor === 'path') return false;
    return f.terrain.material[columnIndex(keyX(c), keyZ(c))] !== MAT.sand;
  };
  const trees = new Set<CellKey>();
  for (const [c, kind] of f.kinds) if (kind === 'tree' && keyY(c) === ground(keyX(c), keyZ(c)) && grassy(c)) trees.add(c);
  const at = (c: CellKey, dx: number, dz: number): CellKey => {
    const x = keyX(c) + dx, z = keyZ(c) + dz;
    return inColumnBounds(x, z) ? key(x, keyY(c), z) : NO_CELL;
  };
  const lattice = new Set<CellKey>();
  for (const t of trees) {
    const beside = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => f.kinds.get(at(t, dx!, dz!)) === 'tree');
    if (beside) continue;
    if ([[2, 0], [-2, 0], [0, 2], [0, -2]].some(([dx, dz]) => trees.has(at(t, dx!, dz!)))) lattice.add(t);
  }
  const list: Orchard[] = [];
  const byTree = new Map<CellKey, Orchard>();
  const seen = new Set<CellKey>();
  for (const start of [...lattice].sort((a, b) => a - b)) {
    if (seen.has(start)) continue;
    const group: CellKey[] = [];
    const stack = [start];
    seen.add(start);
    while (stack.length) {
      const t = stack.pop()!;
      group.push(t);
      for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [2, -2], [-2, 2], [-2, -2]] as const) {
        const n = at(t, dx, dz);
        if (lattice.has(n) && !seen.has(n)) {
          seen.add(n);
          stack.push(n);
        }
      }
    }
    if (group.length < orchardMin()) continue;
    const g = new Set(group);
    if (!group.some((t) => g.has(at(t, 2, 0)) && g.has(at(t, 0, 2)) && g.has(at(t, 2, 2)))) continue;
    group.sort((a, b) => a - b);
    const xs = group.map(keyX), zs = group.map(keyZ);
    const cells: CellKey[] = [];
    for (let z = Math.min(...zs); z <= Math.max(...zs); z++) {
      for (let x = Math.min(...xs); x <= Math.max(...xs); x++) {
        const h = ground(x, z);
        if (h > 0) cells.push(key(x, h, z));
      }
    }
    const orchard: Orchard = { trees: group, cells: cells.sort((a, b) => a - b) };
    list.push(orchard);
    for (const t of group) byTree.set(t, orchard);
  }
  return { list, byTree };
});

// A world resolved district by district (Empire): its districts' orchards, joined (src/resolve/joined.ts).
joinable(orchards, (parts, one) => ({ list: parts.flatMap((p) => p.list), byTree: one.cells(parts.map((p) => p.byTree)) }));
