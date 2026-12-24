// Courtyards: up to 16 connected empty ground cells fully enclosed by blocks,
// walls or cliffs (design section 10).

import { keyX, keyY, keyZ, neighbor, NO_CELL, type CellKey, SCAN_X0, SCAN_Z0, SCAN_X1, SCAN_Z1 } from '@/core/grid';
import { KINDS } from '@/core/kinds';
import { FACTS } from '@/style/facts';
import { defineFact, type Facts } from './api';
import { BoxTable } from './box-table';
import { edgeBetween, ground, groundCell } from './lib';

export interface Courtyard {
  /** Ground cells, ascending. Each lies on the terrain top and holds no solid block, fence or wall. */
  cells: readonly CellKey[];
  area: number;
  /** The terrain level they lie at. */
  level: number;
  /** Cells holding nothing at all (no block, no floor). */
  empty: readonly CellKey[];
}

export interface Courtyards {
  list: readonly Courtyard[];
  byCell: ReadonlyMap<CellKey, Courtyard>;
}

/**
 * A courtyard cell: on the terrain top, no solid block, no fence or wall
 * piece (those are its boundary). Trees, fountains, stalls, stairs and
 * floors may stand in it.
 */
function yardCell(f: Facts, c: CellKey): boolean {
  if (c === NO_CELL || keyY(c) !== ground(f, keyX(c), keyZ(c)) || keyY(c) === 0) return false;
  const k = f.kinds.get(c);
  return k === undefined || (!KINDS[k].solid && k !== 'fence' && k !== 'wall');
}

/** What lies beside a yard cell on one side: 'yard' (same region), 'closed' (block, wall, cliff), or 'open'. */
function side(f: Facts, c: CellKey, d: 0 | 1 | 2 | 3): 'yard' | 'closed' | 'open' {
  if (edgeBetween(f, c, d)) return 'closed';
  const n = neighbor(c, d);
  if (n === NO_CELL) return 'open';
  const k = f.kinds.get(n);
  if (k !== undefined && (KINDS[k].solid || k === 'fence' || k === 'wall')) return 'closed';
  const y = keyY(c);
  const nh = ground(f, keyX(n), keyZ(n));
  if (nh === 0) return 'open'; // water
  if (Math.abs(nh - y) >= 2) return 'closed'; // a cliff up or down
  if (nh !== y) return 'open'; // a walkable step
  return yardCell(f, n) ? 'yard' : 'closed';
}

/** North and west first: the columns gone through before. */
const BEFORE_FIRST = [0, 3, 1, 2] as const;

export const courtyards = defineFact<Courtyards>('courtyards', (f) => {
  const list: Courtyard[] = [];
  const byCell = new Map<CellKey, Courtyard>();
  const max = FACTS.courtyardMax;
  // (Platform 33) What is known of a column's yard cell: 1, its region is open or too big; 2, it is in the list. A region
  // is given up at the first side that opens, the first cell too many, or the first neighbour known to be in one given up:
  // nearly every column is told by the one before it. (Every meadow was flooded to its end, 3 ms a house laid.)
  const known = new BoxTable();
  for (let z = SCAN_Z0; z < SCAN_Z1; z++) for (let x = SCAN_X0; x < SCAN_X1; x++) {
    const start = groundCell(f, x, z);
    if (start === NO_CELL || known.get(x, z) !== 0 || !yardCell(f, start)) continue;
    const cells: CellKey[] = [start];
    let open = false;
    for (let i = 0; i < cells.length && !open; i++) {
      const c = cells[i]!;
      for (const d of BEFORE_FIRST) {
        const s = side(f, c, d);
        if (s === 'closed') continue;
        const n = s === 'yard' ? neighbor(c, d) : NO_CELL;
        if (n !== NO_CELL && cells.includes(n)) continue;
        if (n === NO_CELL || known.get(keyX(n), keyZ(n)) === 1 || cells.length >= max) {
          open = true;
          break;
        }
        cells.push(n);
      }
    }
    for (const c of cells) known.set(keyX(c), keyZ(c), open ? 1 : 2);
    if (open) continue;
    cells.sort((a, b) => a - b);
    const yard: Courtyard = {
      cells,
      area: cells.length,
      level: keyY(start),
      empty: cells.filter((c) => !f.kinds.has(c) && !f.world.floors.has(c)),
    };
    list.push(yard);
    for (const c of cells) byCell.set(c, yard);
  }
  list.sort((a, b) => a.cells[0]! - b.cells[0]!);
  return { list, byCell };
});
