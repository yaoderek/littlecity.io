// A place in the town, and which of the town's plans the Empire keeps from the crowd. Owner: Work. Pure.
//
// (Home 12, 12b) Every place works the moment it stands, and nothing of a shut place is drawn (its board,
// shutters, sheet and still mill were deleted in 12b; Platform 26 took `isShut`). Kept: `planShut` and CARRIED_LEGS
// (the base town's carrying legs, never offered in an Empire: Platform 29, nothing walks goods between buildings).

import { neighbor, NO_CELL, type CellKey, type Dir4 } from '@/core/grid';
import type { StructureId } from '@/resolve/plan';
import type { ProducerKind } from '../empire';
import type { StepLike } from './hooks';

/** A shut place as the town shows it. */
export interface ShutPlace {
  key: string;
  kind: ProducerKind;
  /** Its building (a stall, a shop, a mill, a field), or null (an orchard's trees, a paddock). */
  structure: StructureId | null;
  /** Its cells: the building's, a field's squares, an orchard's trees. */
  cells: readonly CellKey[];
  /** Where its gold rises (outside its door, before a stall's counter, the pier's head). */
  at: CellKey;
  /** The way out of its door or counter (from the building to `at`), or null where it has none. */
  out: Dir4 | null;
}

/** The chains whose plans are work or trade (src/life/town/chains): none of them goes to a shut place. */
export const WORK_CHAINS: ReadonlySet<string> = new Set(['bread', 'apples', 'fish', 'harvest', 'cargo', 'trade', 'smith', 'vend', 'pick', 'market']);

/** What the town keeps away from: shut buildings (no going in at their doors) and the cells about shut places. */
export interface Vetoes {
  structures: ReadonlySet<StructureId>;
  cells: ReadonlySet<CellKey>;
}

/** The vetoes for a list of shut places: their buildings, and their cells with the cells beside them (where people stand to work). */
export function vetoesOf(places: readonly Pick<ShutPlace, 'structure' | 'cells' | 'at'>[]): Vetoes {
  const structures = new Set<StructureId>();
  const cells = new Set<CellKey>();
  for (const p of places) {
    if (p.structure !== null) structures.add(p.structure);
    for (const c of [...p.cells, p.at]) {
      cells.add(c);
      for (let d = 0 as Dir4; d < 4; d = (d + 1) as Dir4) {
        const n = neighbor(c, d);
        if (n !== NO_CELL) cells.add(n);
      }
    }
  }
  return { structures, cells };
}

/**
 * The base town's own carrying legs (the miller's sacks, the baker's trays to the stall, apples and the catch
 * to market): never offered in an Empire (Platform 29: a building pays its own plain rate, and nothing is
 * carried between buildings, so nobody is drawn carrying as if it were). Work at the source (the baker baking,
 * the fisher fishing, the pickers) and the buyers stay.
 */
export const CARRIED_LEGS: ReadonlySet<string> = new Set(['bread:sack', 'bread:lift', 'bread:grain', 'bread:fill', 'bread:deliver', 'apples:lift', 'apples:deliver', 'fish:deliver']);

/** A plan would show work at a shut place, or carry a link the Empire carries itself. */
export function planShut(v: Vetoes, chain: string, steps: readonly StepLike[]): boolean {
  if (steps.some((s) => s.tag !== undefined && CARRIED_LEGS.has(s.tag))) return true;
  const work = WORK_CHAINS.has(chain);
  for (const s of steps) {
    if (s.door && v.structures.has(s.door.structure)) return true;
    if (work && v.cells.has(s.cell)) return true;
  }
  return false;
}
