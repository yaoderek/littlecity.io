// Shut means shut (discovery round A, proposal 3: Hands wanted), the pure part. Owner: Work.
//
// A producer the rules leave without a worker (`Producer.worker` null) is shut, and the town shows it:
// its shutters closed, a stall's goods under a sheet, a mill's sails still, nobody at work there and a
// "Hands wanted" board by the door. This file says which places are shut, what each one is in the town
// (its structure, its cells, where its board stands) and which of the town's plans would show work at one.
// shut.system.ts draws it and keeps the town's people away.
//
// (Home 12) Since every place works, whatever the people, the rules give every place of the player's a worker
// (`worker` is never null), so `isShut` is never true for an Empire's producer and nothing is drawn shut. Kept:
// `planShut` and CARRIED_LEGS (the base town's carrying legs the Empire carries itself), which still apply, and
// the drawing, which src/ui/lights/wanted.ts reads (`wantedOn`) until the interface drops it.

import { CELL_H, DIR4, keyX, keyY, keyZ, neighbor, NO_CELL, type CellKey, type Dir4 } from '@/core/grid';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import type { Producer, ProducerKind } from '../empire';
import type { StepLike } from './hooks';

/** Kinds with no building of the player's to shut: a trade route, a rock fisher, a big ship's berth. */
const NOT_A_PLACE: ReadonlySet<ProducerKind> = new Set<ProducerKind>(['route', 'fisher', 'quay']);

/** Whether the rules leave a producer without a worker. (`worker` is always given since Round A; a fake without it says `staffed`.) */
export function isShut(p: Producer): boolean {
  if (NOT_A_PLACE.has(p.kind)) return false;
  return p.worker !== undefined ? p.worker === null : !p.staffed;
}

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
  /** Where the Hands wanted board stands, and which way it faces (a person's heading: 0 faces +z). */
  board: { x: number; y: number; z: number; yaw: number };
  /** The way out of its door or counter (from the building to `at`), or null where it has none. */
  out: Dir4 | null;
}

/** The anchor of a producer's key (`kind@anchor`). */
export function anchorOf(key: string): CellKey {
  return Number(key.slice(key.lastIndexOf('@') + 1));
}

/** The cells a producer is: its structure's (a building, a field), else an orchard's trees about its anchor, else its anchor. */
export function placeCells(shape: ShapePlan, p: Producer): { structure: StructureId | null; cells: CellKey[] } {
  const a = anchorOf(p.key);
  const sid = shape.structureAt.get(a) ?? shape.floorAt.get(a);
  const s = sid !== undefined ? shape.structures.get(sid) : undefined;
  if (s && s.kind !== 'tree') return { structure: s.id, cells: [...s.cells] };
  if (p.kind === 'orchard') {
    const out: CellKey[] = [];
    for (const t of shape.structures.values()) {
      if (t.kind !== 'tree') continue;
      const c = t.cells[0]!;
      if (Math.abs(keyX(c) - keyX(a)) <= 4 && Math.abs(keyZ(c) - keyZ(a)) <= 4) out.push(c);
    }
    return { structure: null, cells: out.length ? out : [a] };
  }
  return { structure: null, cells: [a] };
}

/** The side of a building `at` stands on: the direction from its cells to `at` (a column beside it, at any level: a stoop), or null. */
export function outOf(cells: readonly CellKey[], at: CellKey): Dir4 | null {
  const cols = new Set(cells.map((c) => `${keyX(c)},${keyZ(c)}`));
  for (let d = 0 as Dir4; d < 4; d = (d + 1) as Dir4) {
    const [dx, dz] = DIR4[d]!;
    if (cols.has(`${keyX(at) - dx},${keyZ(at) - dz}`)) return d;
  }
  return null;
}

/** Headings that face each way (0 faces +z): N E S W as DIR4. */
const HEADING = (d: Dir4): number => Math.atan2(DIR4[d]![0], DIR4[d]![1]);

/** Where the board of a shut place stands: beside its door (or before its counter), facing out; else at its anchor, facing the usual view. */
export function boardSpot(kind: ProducerKind, cells: readonly CellKey[], at: CellKey, out: Dir4 | null): ShutPlace['board'] {
  const x = keyX(at) + 0.5, z = keyZ(at) + 0.5, y = keyY(at) * CELL_H;
  if (out !== null) {
    const [dx, dz] = DIR4[out]!;
    // Beside the doorway, close to the wall (a stall's: at the counter's end), turned a little toward the street.
    const side = kind === 'stall' ? 0.34 : 0.3;
    const back = kind === 'stall' ? -0.18 : -0.26;
    return { x: x - dz * side + dx * back, y, z: z + dx * side + dz * back, yaw: HEADING(out) + 0.35 };
  }
  // A field, an orchard, a pier: on the ground just off its first cell (its smallest x and z), never on the
  // crop, facing the default view (from +x +z); a pier's on its deck.
  void cells;
  if (kind === 'pier') return { x: x + 0.3, y: y + 0.02, z: z + 0.3, yaw: Math.PI / 4 };
  return { x: x - 0.5 - 0.22, y, z: z + 0.1, yaw: Math.PI / 4 };
}

/** Every shut place of the town, in the producers' order. */
export function shutPlaces(shape: ShapePlan, producers: readonly Producer[]): ShutPlace[] {
  const out: ShutPlace[] = [];
  for (const p of producers) {
    if (!isShut(p)) continue;
    const { structure, cells } = placeCells(shape, p);
    const o = structure !== null && !cells.includes(p.at) ? outOf(cells, p.at) : null;
    out.push({ key: p.key, kind: p.kind, structure, cells, at: p.at, out: o, board: boardSpot(p.kind, cells, p.at, o) });
  }
  return out;
}

/** The chains whose plans are work or trade (src/life/town/chains): none of them goes to a shut place. */
export const WORK_CHAINS: ReadonlySet<string> = new Set(['bread', 'apples', 'fish', 'harvest', 'cargo', 'trade', 'smith', 'vend', 'pick', 'market']);

/** What the town keeps away from: shut buildings (no going in at their doors) and the cells about shut places. */
export interface Vetoes {
  structures: ReadonlySet<StructureId>;
  cells: ReadonlySet<CellKey>;
}

/** The vetoes for a list of shut places: their buildings, and their cells with the cells beside them (where people stand to work). */
export function vetoesOf(places: readonly ShutPlace[]): Vetoes {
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
 * to market): in Empire the chains' links are carried by the rules' measure (work/carry.system.ts), so these
 * are not offered (two carriers on one link would say the wrong thing about it). Work at the source (the
 * baker baking, the fisher fishing, the pickers) and the buyers stay.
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

/** A job's workplace is shut: its building, or (a job without one) its first station's cell. */
export function jobShut(v: Vetoes, structure: number | undefined, cell: CellKey): boolean {
  return structure !== undefined ? v.structures.has(structure) : v.cells.has(cell);
}
