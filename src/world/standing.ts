// What stands in a world, kept along its edits (Platform 33). Owner: Logic (Perf).
//
// A score of readers each want a little of a world: the docks, what is in ruins, her own pieces, which columns are
// built on. Each went through every block of it to find them, after every edit: 77,900 blocks twenty times over for
// one house, in one or two frames. An edit is known by the few cells it touched (./delta.ts), so an answer is kept and
// put right by those:
//
//   keptCells    the blocks that pass a test, in the order the world holds them
//   keptWhile    anything made of a world, the same thing for as long as no cell it minds is touched
//   builtColumns which columns hold a block
//
// The answers are the ones a walk gives, to the last bit and in its order. Where the touched cells do not settle it
// (a piece that rode its ground up or down, a world loaded, an undo that puts a piece back among the others) the world is walked as before; and
// always while a world is being made (`layered`), when its maps are written to in place.

import { columnIndex, keyX, keyY, keyZ, SIZE_X, SIZE_Z, type CellKey } from '@/core/grid';
import type { PlacedKind } from '@/core/kinds';
import type { Block, World } from '@/core/world';
import { deltaBetween, sinceKnown } from './delta';
import { layered } from './over';

/**
 * The world's order told by its pieces' numbers (`seq`, given as they are placed): it runs up, or up in a few stretches
 * (one after another as the world's parts were made), none with numbers of another's. Null: it cannot be told so.
 */
type Order = { lo: number; hi: number }[] | null;
/** More stretches than this, and it is not told by numbers. */
const STRETCHES = 64;
/** One world's, asked by several lists after the same edit; each keeps it from there on (an edit changes no piece's place). */
const orders = new WeakMap<World, { order: Order }>();
function orderOf(w: World): Order {
  const had = orders.get(w);
  if (had) return had.order;
  const order = readOrder(w);
  orders.set(w, { order });
  return order;
}
function readOrder(w: World): Order {
  const runs: { lo: number; hi: number }[] = [];
  let run: { lo: number; hi: number } | null = null;
  for (const b of w.blocks.values()) {
    if (run && b.seq > run.hi) run.hi = b.seq;
    else if (runs.length === STRETCHES) return null;
    else runs.push((run = { lo: b.seq, hi: b.seq }));
  }
  const by = [...runs].sort((a, b) => a.lo - b.lo);
  return by.every((r, i) => i === 0 || r.lo > by[i - 1]!.hi) ? runs : null;
}
/** Which stretch a number is of (after the last: it was placed since), or −1: not known. */
function stretchOf(order: { lo: number; hi: number }[], seq: number): number {
  let top = -1;
  for (let i = 0; i < order.length; i++) {
    const r = order[i]!;
    if (seq >= r.lo && seq <= r.hi) return i;
    top = Math.max(top, r.hi);
  }
  return seq > top ? order.length : -1;
}

/**
 * The cells whose block passes `test`, in the world's order: the same list while none comes or goes. The test may look
 * at the block, its cell, and the cell under it (an edit touches the cell over its own too); at nothing else.
 */
export function keptCells(test: (b: Block, c: CellKey, w: World) => boolean): (w: World) => readonly CellKey[] {
  /** `order`: asked for with the first piece that stood there and only now passes; undefined till then. */
  type Kept = { list: readonly CellKey[]; order: Order | undefined };
  const known = new WeakMap<World, Kept>();
  /** The list of the world before put right for `w`, or null: not to be told from the cells touched. */
  const follow = (w: World): Kept | null => {
    const since = sinceKnown(w, known);
    if (!since) return null;
    const { was, v: { list } } = since;
    // (Once told, the order goes with the world from edit to edit, for the list that first asks for it ten edits on.)
    const told = orders.get(was);
    if (told && !orders.has(w)) orders.set(w, told);
    let order = since.v.order;
    let gone: Set<CellKey> | null = null;
    const come: { c: CellKey; seq: number }[] = [], among: { c: CellKey; seq: number }[] = [];
    for (const c of since.cells) {
      const a = was.blocks.get(c), b = w.blocks.get(c);
      const before = a !== undefined && test(a, c, was), now = b !== undefined && test(b, c, w);
      // The same piece stands where it stood in the world's order (and where that is among the others is not known);
      // another one in its cell comes last.
      const same = a !== undefined && a.seq === b?.seq;
      if (same && before === now) continue;
      // (One carried by its ground keeps its place under another key: walked for.)
      if (since.rode && (before || now)) return null;
      if (same && now) {
        among.push({ c, seq: b!.seq });
        continue;
      }
      if (before) (gone ??= new Set()).add(c);
      if (now) come.push({ c, seq: b!.seq });
    }
    if (!gone && come.length === 0 && among.length === 0) return since.v;
    let out = gone ? list.filter((c) => !gone!.has(c)) : list.slice();
    if (among.length) {
      // Each to its place in the world's order: a blast's hundred into the list of ruins.
      if (order === undefined) order = orderOf(was);
      if (!order) return null;
      const all: { c: CellKey; seq: number; at: number }[] = [];
      for (const c of out) all.push({ c, seq: w.blocks.get(c)!.seq, at: 0 });
      all.push(...among.map((x) => ({ ...x, at: 0 })));
      for (const x of all) if ((x.at = stretchOf(order, x.seq)) < 0) return null;
      out = all.sort((x, y) => x.at - y.at || x.seq - y.seq).map((x) => x.c);
    }
    for (const x of come.sort((x, y) => x.seq - y.seq)) out.push(x.c);
    return { list: out, order };
  };
  return (w) => {
    let kept = layered() ? known.get(w) : undefined;
    if (kept) return kept.list;
    kept = (layered() ? follow(w) : null) ?? undefined;
    if (!kept) {
      const list: CellKey[] = [];
      w.blocks.forEach((b, c) => {
        if (test(b, c, w)) list.push(c);
      });
      kept = { list, order: undefined };
    }
    if (layered()) known.set(w, kept);
    return kept.list;
  };
}

/**
 * What `read` makes of a world: the very same thing for as long as no cell an edit touches is one it minds, asked of
 * the world before and of the world after (`w`'s block, floor or the cell under). Edges are not looked at. `had`: what
 * the asker read of this very world before anything was kept (behind the loader): it is the one kept from here on, not
 * another like it, which its readers would take for a change at the first edit. `wet`: it asks where the water is, and is read
 * again once land became water or water land.
 */
export function keptWhile<T>(read: (w: World) => T, minds: (w: World, c: CellKey) => boolean, wet = false): (w: World, had?: T) => T {
  const known = new WeakMap<World, { v: T }>();
  return (w, had) => {
    if (!layered()) return had ?? read(w);
    let k = known.get(w);
    if (k) return k.v;
    if (had !== undefined) {
      known.set(w, { v: had });
      return had;
    }
    const since = sinceKnown(w, known);
    k = since && !(wet && since.wet) && !since.cells.some((c) => minds(since.was, c) || minds(w, c)) ? since.v : { v: read(w) };
    known.set(w, k);
    return k.v;
  };
}

const laid = (w: World, c: CellKey): boolean => {
  const f = w.floors.get(c);
  return f === 'path' || f === 'plaza';
};
/** The squares of Path and Plaza, in the order the world holds them. */
export const laidCells = keptWhile((w): readonly CellKey[] => [...w.floors.keys()].filter((c) => laid(w, c)), laid);

/** The squares with a floor on them, in the order the world holds them: read once, and again only when one is laid, lifted or changed. */
export const floorCells = keptWhile((w): readonly CellKey[] => [...w.floors.keys()], (w, c) => w.floors.has(c));

/** How many blocks each column of one world holds, that world's: put right from world to world as they are asked for. */
let counted: { w: World; n: Uint8Array } | null = null;
function countsOf(w: World): Uint8Array {
  if (counted?.w === w) return counted.n;
  const size = SIZE_X * SIZE_Z;
  const d = counted && counted.n.length === size ? deltaBetween(counted.w, w) : null;
  if (d) {
    const { w: was, n } = counted!;
    for (const c of d.cells) {
      const by = (w.blocks.has(c) ? 1 : 0) - (was.blocks.has(c) ? 1 : 0);
      if (by) n[columnIndex(keyX(c), keyZ(c))]! += by;
    }
    counted = { w, n };
    return n;
  }
  const n = new Uint8Array(size);
  w.blocks.forEach((_b, c) => n[columnIndex(keyX(c), keyZ(c))]!++);
  counted = { w, n };
  return n;
}

/** The columns (`columnIndex`) of a world with a block in them, at any height, and how many blocks each holds. */
export function builtColumns(w: World): { has(column: number): boolean; count(column: number): number } {
  if (layered()) return { has: (i) => countsOf(w)[i]! > 0, count: (i) => countsOf(w)[i]! };
  const out = new Map<number, number>();
  for (const c of w.blocks.keys()) {
    const i = columnIndex(keyX(c), keyZ(c));
    out.set(i, (out.get(i) ?? 0) + 1);
  }
  return { has: (i) => out.has(i), count: (i) => out.get(i) ?? 0 };
}

/** The blocks at the sea's level. */
export const groundCells = keptCells((_b, c) => keyY(c) === 0);
/** The blocks in ruins, any stage of it. */
export const ruinedCells = keptCells((b) => Boolean(b.ruin));

/** The world just made: what the first blast or fire will ask of it, asked behind the loader and not in that frame. */
export function readAhead(w: World): void {
  orderOf(w);
  groundCells(w);
  ruinedCells(w);
  laidCells(w);
}

const kinds = new Map<PlacedKind, (w: World) => readonly CellKey[]>();
/** The blocks of one kind, ruins and all. */
export function cellsOfKind(w: World, kind: PlacedKind): readonly CellKey[] {
  let ask = kinds.get(kind);
  if (!ask) kinds.set(kind, (ask = keptCells((b) => b.kind === kind)));
  return ask(w);
}
