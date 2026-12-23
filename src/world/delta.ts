// Which pieces an edit touched (Platform 33). Owner: Logic (Perf).
//
// A world is never written to: an edit makes a new one, its maps copied. Whoever then wants to know what is new had
// to go through every piece of it, tens of thousands in a grown empire, for one house. The edit knows: it notes here
// what it touched (./world.ts applyEdit), and a reader who holds the world before asks `deltaBetween`.
//
// The notes name every piece that may differ, never fewer; some named may be as they were (a reader compares). No note
// (a dab of land, a world loaded or grown) means nobody knows, and the reader goes through it all as before. The world
// before is held weakly: a note keeps no old world alive past the job that made it. While a world is being made, a job
// may be thousands of edits, each a copy of all its maps: nothing is noted then (./over.ts `layered`), and nobody asks.

import type { CellKey, EdgeKey } from '@/core/grid';
import type { World } from '@/core/world';
import { layered } from './over';

/** What may differ between two worlds: cells whose block or floor, and edges whose piece, may not be the same. */
export interface WorldDelta {
  cells: readonly CellKey[];
  edges: readonly EdgeKey[];
  /** How many edits lie between them (a run of damage is one); less than 0: the second is the earlier (an undo). */
  edits: number;
}

const notes = new WeakMap<World, { cells: readonly CellKey[]; edges: readonly EdgeKey[]; was: WeakRef<World> }>();
/** So many edits back and no further: past it a walk through the world is as quick. */
const MOST = 32;

export function noteEdit(was: World, next: World, cells: readonly CellKey[], edges: readonly EdgeKey[]): void {
  if (was !== next && layered()) notes.set(next, { cells, edges, was: new WeakRef(was) });
}

/** From `later` back to `earlier`, edit by edit. */
function back(later: World, earlier: World): WorldDelta | null {
  const cells = new Set<CellKey>(), edges = new Set<EdgeKey>();
  let w = later, n = 0;
  for (; w !== earlier; n++) {
    const note = n < MOST ? notes.get(w) : undefined;
    const was = note?.was.deref();
    if (!note || !was) return null;
    for (const c of note.cells) cells.add(c);
    for (const e of note.edges) edges.add(e);
    w = was;
  }
  return { cells: [...cells], edges: [...edges], edits: n };
}

/** Back along the edits `w` was made by to the nearest world `known` has something of, and the cells touched since. */
export function sinceKnown<T>(w: World, known: { get(w: World): T | undefined }): { was: World; v: T; cells: readonly CellKey[] } | null {
  const cells = new Set<CellKey>();
  for (let n = 0; n < MOST; n++) {
    const note = notes.get(w), was = note?.was.deref();
    if (!note || !was) return null;
    for (const c of note.cells) cells.add(c);
    const v = known.get(was);
    if (v !== undefined) return { was, v, cells: [...cells] };
    w = was;
  }
  return null;
}

/** What may differ from world `a` to world `b`, one made from the other by edits (an undo goes back), or null: not known. */
export function deltaBetween(a: World, b: World): WorldDelta | null {
  const on = back(b, a);
  if (on) return on;
  const undone = back(a, b);
  return undone && { ...undone, edits: -undone.edits };
}
