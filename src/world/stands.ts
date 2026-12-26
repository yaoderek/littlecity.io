// Does it still stand (Fighting 39)? Owner: Mischief. Pure.
//
// One rule for everything in the world: when what it stands on goes, it falls. A block is carried by the
// ground, by the solid block under it, or by the generated support the plan gives it (resolve/supports.ts: a
// bracket against a wall beside it, or a pillar down to the first solid top). With what was under it down (a
// ruin of stage 3) it holds on only if it is solid itself and has a solid block beside it that still stands on
// its own; else it comes down too, to the first thing below that is standing (`footOf`).

import { above, below, CELL_H, columnIndex, edgeCells, inColumnBounds, key, keyY, MAP_DEFAULT, neighbor, NO_CELL, SEA_Y, SIZE_X, SIZE_Y, type CellKey, type Dir4, type EdgeKey } from '@/core/grid';
import type { Terrain, World } from '@/core/world';
import { packRuin, ruinStage } from './damage';
import { insideTerrain, isSolid } from './world';

/** A block that is down: destroyed, or lifted out whole (./damage.ts LIFTED), and nothing stands on it (one being mended is down till it is whole). */
export const isDown = (w: World, c: CellKey): boolean => ruinStage(w.blocks.get(c)?.ruin) === 3;

/** The rule is the Empire's: a Free town's ruins lie as they always have (its drawings are kept to the last bit). */
export const footingCounts = (): boolean => SIZE_X > MAP_DEFAULT;

/** The paving, path or garden in this cell has lost the block it lay on (the Empire's rule). */
export const lostFloor = (w: World, c: CellKey): boolean => {
  if (!footingCounts() || w.blocks.has(c)) return false;
  const u = below(c);
  return u !== NO_CELL && isDown(w, u);
};
/** The fence or low wall on this edge has: one of the two blocks it stood between is down, and the other does not hold it. */
export function lostEdge(w: World, t: Terrain, e: EdgeKey): boolean {
  if (!footingCounts()) return false;
  let any = false;
  for (const c of edgeCells(e)) {
    const u = c === NO_CELL ? NO_CELL : below(c);
    if (u === NO_CELL) continue;
    if (isDown(w, u)) any = true;
    else if (w.blocks.has(u) || insideTerrain(t, u)) return false;
  }
  return any;
}

type Down = (c: CellKey) => boolean;
const downIn = (w: World): Down => (c) => isDown(w, c);

/** Carries the block over it: solid, or a mill under a mill. */
function carries(w: World, t: Terrain, c: CellKey, over: CellKey): boolean {
  return isSolid(w, t, c) || (w.blocks.get(c)?.kind === 'windmill' && w.blocks.get(over)?.kind === 'windmill');
}

/** A solid neighbour standing on its own foot (ground, or a solid block that is not down), itself not down. */
function heldBeside(w: World, t: Terrain, cell: CellKey, down: Down): boolean {
  for (let d = 0 as Dir4; d < 4; d = (d + 1) as Dir4) {
    const n = neighbor(cell, d);
    if (n === NO_CELL) continue;
    if (insideTerrain(t, n)) return true;
    if (!isSolid(w, t, n) || down(n)) continue;
    const u = below(n);
    if (u === NO_CELL || insideTerrain(t, u) || (isSolid(w, t, u) && !down(u))) return true;
  }
  return false;
}

/** The first thing under a cell that would carry it by the layout alone (ruins and all), or NO_CELL: the ground or the seabed. */
function footing(w: World, t: Terrain, cell: CellKey): CellKey {
  for (let c = below(cell); c !== NO_CELL; c = below(c)) {
    if (insideTerrain(t, c)) return NO_CELL;
    if (carries(w, t, c, cell)) return c;
  }
  return NO_CELL;
}

/** Whether what a block stands on (or hangs from) still stands. `down`: which blocks are, if not as the world has them. */
export function carried(w: World, t: Terrain, cell: CellKey, down: Down = downIn(w)): boolean {
  const u = below(cell);
  if (u === NO_CELL || insideTerrain(t, u)) return true;
  if (carries(w, t, u, cell)) return !down(u) || (isSolid(w, t, cell) && heldBeside(w, t, cell, down));
  // On a generated support: against the wall beside it, or on a pillar down to what is below.
  if (heldBeside(w, t, cell, down)) return true;
  if (heldBeside(w, t, cell, () => false)) return false;
  const f = footing(w, t, cell);
  return f === NO_CELL || !down(f);
}

/** The level (cells) a thing that falls from this cell comes down to: the top of the first block below that stands, or the ground (0 over water). */
export function footOf(w: World, t: Terrain, cell: CellKey, down: Down = downIn(w)): number {
  for (let c = below(cell); c !== NO_CELL; c = below(c)) {
    if (insideTerrain(t, c) || (isSolid(w, t, c) && !down(c))) return keyY(c) + 1;
  }
  return 0;
}

/** Something right under it holds it: the ground, or a solid block that is not down. */
function footed(w: World, t: Terrain, cell: CellKey, down: Down = downIn(w)): boolean {
  const u = below(cell);
  return u === NO_CELL || insideTerrain(t, u) || (isSolid(w, t, u) && !down(u));
}

/** A destroyed block with nothing under it any more: how far down its rubble lies (a level), or −1 if it lies where it stood. */
export function fellTo(w: World, t: Terrain, cell: CellKey, down: Down = downIn(w)): number {
  if (!footingCounts() || !down(cell) || footed(w, t, cell, down)) return -1;
  const y = footOf(w, t, cell, down);
  return y < keyY(cell) ? y : -1;
}

/**
 * What comes down after `from` went down: every block that stood on it, or hung from it, and what stood on those, in
 * the order they go. `down` must already say yes to `from`; `fell` marks each as it goes (`down` then says yes to it).
 * About `most` fall at a time: those still to be asked about are given back, for next time, with the same `asked` (what
 * has fallen once does not fall again).
 */
export function undermined(w: World, t: Terrain, from: Iterable<CellKey>, down: Down, fell: (c: CellKey, by: CellKey) => void, most = Infinity, asked = new Set<CellKey>()): CellKey[] {
  if (!footingCounts()) return [];
  const queue = [...from];
  for (const c of queue) asked.add(c);
  let n = 0;
  const ask = (c: CellKey, by: CellKey): void => {
    // (Rubble that lay on it falls on, once.)
    if (!w.blocks.has(c) || asked.has(c) || carried(w, t, c, down)) return;
    asked.add(c);
    n++;
    fell(c, by);
    if (down(c)) queue.push(c);
  };
  for (let i = 0; i < queue.length; i++) {
    if (n >= most || i >= most * 12) return queue.slice(i);
    const c = queue[i]!;
    // Over it, across any gap a pillar stood in, up to the next thing that stands by itself.
    for (let up = above(c); up !== NO_CELL; up = above(up)) {
      if (!w.blocks.has(up)) continue;
      ask(up, c);
      if (isSolid(w, t, up)) break;
    }
    for (let d = 0 as Dir4; d < 4; d = (d + 1) as Dir4) {
      const n = neighbor(c, d);
      if (n === NO_CELL) continue;
      ask(n, c);
      // (What hung on it by the block over its own foot.)
      const nu = above(n);
      if (nu !== NO_CELL) ask(nu, c);
    }
    // Held by the one that stood on it.
    const up = above(c);
    if (up !== NO_CELL) for (let d = 0 as Dir4; d < 4; d = (d + 1) as Dir4) {
      const n = neighbor(up, d);
      if (n !== NO_CELL) ask(n, c);
    }
  }
  return [];
}

/** For a debug handle and the film's count: every block that has nothing under it and still stands. */
export function hanging(w: World, t: Terrain): CellKey[] {
  const out: CellKey[] = [];
  for (const c of w.blocks.keys()) if (!isDown(w, c) && !carried(w, t, c)) out.push(c);
  return out;
}

/** Things that come down whole when they lose their place: a flag on its pole, a tree, a gun. */
export const WHOLE_KINDS: ReadonlySet<string> = new Set(['flag', 'tree', 'cannon', 'longgun', 'greatgun', 'mortar', 'greatmortar']);
/** How many columns out one may lie. */
export const WHOLE_REACH = 3;

/** A piece fallen whole (its one cell): what lies round it says how it lies, so its drawing's hash covers that. */
export function fellWhole(s: { kind: string; cells: readonly CellKey[] }, w: World, t: Terrain): boolean {
  return footingCounts() && WHOLE_KINDS.has(s.kind) && s.cells.length > 0 && isDown(w, s.cells[0]!) && (s.kind === 'flag' || !footed(w, t, s.cells[0]!));
}

/**
 * (Platform 35) The levels of a column that hold something, from its ground up. A wonder broken asks of the same columns
 * for each of hundreds of trees and flags fallen round it, 64 levels each time: 90 ms of one frame. Only which levels are
 * kept, never what is in them, and looked for again when the land or the number of blocks is another.
 */
interface Stack { h: number; levels: number[] }
const stacks = new WeakMap<World['blocks'], { size: number; of: Map<number, Stack> }>();
function levelsOf(w: World, x: number, z: number, col: number, h: number): readonly number[] {
  let known = stacks.get(w.blocks);
  if (!known || known.size !== w.blocks.size) stacks.set(w.blocks, (known = { size: w.blocks.size, of: new Map() }));
  let s = known.of.get(col);
  if (!s || s.h !== h) {
    s = { h, levels: [] };
    for (let k = h; k < SIZE_Y; k++) if (w.blocks.has(key(x, k, z))) s.levels.push(k);
    known.of.set(col, s);
  }
  return s.levels;
}

/** How high (world y) a thing fallen from level `from` lies in a column: on what stands there, on its rubble, or on the ground. Null: something there still stands as high. */
export function liesOn(w: World, t: Terrain, x: number, z: number, from: number): { y: number; sea: boolean } | null {
  if (!inColumnBounds(x, z)) return null;
  const col = columnIndex(x, z), h = t.height[col]!;
  if (h > from) return null;
  let y = h === 0 ? SEA_Y : h * CELL_H, sea = h === 0, pile = 0;
  for (const k of levelsOf(w, x, z, col, h)) {
    const c = key(x, k, z), b = w.blocks.get(c);
    if (!b) continue;
    if (isDown(w, c)) {
      // (A dock's boards go down in the water: nothing to lie on.)
      if (b.kind !== 'dock') pile = 0.22;
      continue;
    }
    if (k >= from) return null;
    // (A roof is higher than its walls.)
    y = (k + 1) * CELL_H + (b.kind === 'house' || b.kind === 'auto' ? 0.4 : 0);
    sea = false;
    pile = 0;
  }
  // (Rubble fills a column of the sea to its foot.)
  if (pile > 0 && sea) return { y: Math.max(y, pile), sea: false };
  return { y: y + pile, sea };
}

/** A world opened from before this rule, with what hung in it down (the same world when nothing did). Nothing else is touched. */
export function settled(w: World, t: Terrain): World {
  const from: CellKey[] = [];
  w.blocks.forEach((_b, c) => void (isDown(w, c) && from.push(c)));
  const gone = new Set(from), fell: CellKey[] = [];
  undermined(w, t, from, (c) => gone.has(c), (c) => {
    if (gone.has(c)) return;
    gone.add(c);
    fell.push(c);
  });
  if (fell.length === 0) return w;
  const blocks = new Map(w.blocks);
  for (const c of fell) blocks.set(c, { ...blocks.get(c)!, ruin: packRuin({ stage: 3, cause: 'blast' }) });
  return { ...w, blocks };
}
