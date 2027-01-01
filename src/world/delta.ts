// Which pieces an edit touched (Platform 33). Owner: Logic (Perf).
//
// A world is never written to: an edit makes a new one, its maps copied. Whoever then wants to know what is new had
// to go through every piece of it, tens of thousands in a grown empire, for one house. The edit knows: it notes here
// what it touched (./world.ts applyEdit), and a reader who holds the world before asks `deltaBetween`.
//
// The notes name every piece that may differ, never fewer; some named may be as they were (a reader compares). No note
// (a world loaded or grown) means nobody knows, and the reader goes through it all as before. The world
// before is held weakly: a note keeps no old world alive past the job that made it. While a world is being made, a job
// may be thousands of edits, each a copy of all its maps: nothing is noted then (./over.ts `layered`), and nobody asks.
//
// A dab of land is noted too: what its columns carried (`rode`: those pieces keep their place in the world's order, so a
// reader who tells the order by what came last has to look again), and whether water came or went (`wet`). Which columns
// moved is no piece of the world's: a reader who minds the ground compares the two islands (@/terrain/moved).

import type { CellKey, EdgeKey } from '@/core/grid';
import type { World } from '@/core/world';
import { layered } from './over';

/** What may differ between two worlds: cells whose block or floor, and edges whose piece, may not be the same. */
export interface WorldDelta {
  cells: readonly CellKey[];
  edges: readonly EdgeKey[];
  /** How many edits lie between them (a run of damage is one); less than 0: the second is the earlier (an undo). */
  edits: number;
  /** Pieces were carried up or down with their ground: under other keys, in their old place among the others. */
  rode?: boolean;
  /** Land became water, or water land. */
  wet?: boolean;
}

interface Note {
  cells: readonly CellKey[];
  edges: readonly EdgeKey[];
  was: WeakRef<World>;
  /** How many edits it stands for. */
  n: number;
  rode?: boolean;
  wet?: boolean;
}
type Ground = Pick<WorldDelta, 'rode' | 'wet'>;
const both = (a: Ground, b: Ground): Ground => ({ rode: a.rode || b.rode, wet: a.wet || b.wet });
const notes = new WeakMap<World, Note>();
/**
 * (Home 43) What a whole step was: a row drawn, a run, a block works, is many edits, and the worlds between its two ends go with the
 * next clean-up of memory. The way back was lost with them, and one undo then went through every block of the world (112 ms).
 */
const spans = new WeakMap<World, Note>();
export interface Touched {
  cells: Set<CellKey>;
  edges: Set<EdgeKey>;
  n: number;
  ground?: Ground;
}
export const untouched = (): Touched => ({ cells: new Set(), edges: new Set(), n: 0 });
/** Adds what the edits from `was` to `next` touched (asked while they are fresh). False: not known. */
export function gather(was: World, next: World, sofar: Touched): boolean {
  const d = layered() ? back(next, was) : null;
  if (!d) return false;
  for (const c of d.cells) sofar.cells.add(c);
  for (const e of d.edges) sofar.edges.add(e);
  sofar.n += Math.abs(d.edits);
  sofar.ground = both(sofar.ground ?? {}, d);
  return true;
}
/** A whole step, from `was` to `next`, touched these. */
export function noteSpan(was: World, next: World, t: Touched): void {
  if (was !== next && layered()) spans.set(next, { cells: [...t.cells], edges: [...t.edges], was: new WeakRef(was), n: t.n, ...t.ground });
}
/** So many edits back and no further: past it a walk through the world is as quick. */
const MOST = 32;

export function noteEdit(was: World, next: World, cells: readonly CellKey[], edges: readonly EdgeKey[], ground: Ground = {}): void {
  if (was !== next && layered()) notes.set(next, { cells, edges, was: new WeakRef(was), n: 1, ...ground });
}

/** From `later` back to `earlier`, edit by edit. */
function back(later: World, earlier: World): WorldDelta | null {
  const cells = new Set<CellKey>(), edges = new Set<EdgeKey>();
  let w = later, edits = 0, ground: Ground = {};
  for (let n = 0; w !== earlier; n++) {
    if (n >= MOST) return null;
    const span = spans.get(w), over = span?.was.deref();
    let note = notes.get(w), was = note?.was.deref();
    if (span && over && (over === earlier || !was)) [note, was] = [span, over];
    if (!note || !was) return null;
    for (const c of note.cells) cells.add(c);
    for (const e of note.edges) edges.add(e);
    edits += note.n;
    ground = both(ground, note);
    w = was;
  }
  return { cells: [...cells], edges: [...edges], edits, ...ground };
}

/** Back along the edits `w` was made by to the nearest world `known` has something of, and the cells touched since. */
export function sinceKnown<T>(w: World, known: { get(w: World): T | undefined }): ({ was: World; v: T; cells: readonly CellKey[] } & Ground) | null {
  const cells = new Set<CellKey>();
  let ground: Ground = {};
  for (let n = 0; n < MOST; n++) {
    const p = before(w), was = p?.was;
    if (!p || !was) return null;
    for (const c of p.note.cells) cells.add(c);
    ground = both(ground, p.note);
    const v = known.get(was);
    if (v !== undefined) return { was, v, cells: [...cells], ...ground };
    w = was;
  }
  return null;
}

/** The world an edit, or the whole step, before `w` (`whole`: the step first, for the worlds inside it are many and soon gone). */
const before = (w: World, whole = false): { note: Note; was: World } | null => {
  for (const note of whole ? [spans.get(w), notes.get(w)] : [notes.get(w), spans.get(w)]) {
    const was = note?.was.deref();
    if (note && was) return { note, was };
  }
  return null;
};
/** (Home 43) Two worlds made from a third: what each has touched since (a step taken back that keeps what was done to the town meanwhile). */
function aside(a: World, b: World): WorldDelta | null {
  const seen = new Map<World, number>(), way: Note[] = [], cells = new Set<CellKey>(), edges = new Set<EdgeKey>();
  let ground: Ground = {};
  const add = (n: Note): void => {
    ground = both(ground, n);
    for (const c of n.cells) cells.add(c);
    for (const e of n.edges) edges.add(e);
  };
  for (let w = a; ; ) {
    seen.set(w, way.length);
    const p = way.length < MOST ? before(w, true) : null;
    if (!p) break;
    way.push(p.note);
    w = p.was;
  }
  for (let w = b, n = 0; n <= MOST; n++) {
    const at = seen.get(w);
    if (at !== undefined) {
      way.slice(0, at).forEach(add);
      return { cells: [...cells], edges: [...edges], edits: -(at + n), ...ground };
    }
    const p = before(w, true);
    if (!p) return null;
    add(p.note);
    w = p.was;
  }
  return null;
}

/** What may differ from world `a` to world `b`, one made from the other by edits (an undo goes back) or both from a third, or null: not known. */
export function deltaBetween(a: World, b: World): WorldDelta | null {
  const on = back(b, a);
  if (on) return on;
  const undone = back(a, b);
  return undone ? { ...undone, edits: -undone.edits } : aside(a, b);
}
