// What one edit changed, read off the two towns (pure). The feedback system
// turns this into motion; nothing here knows about the stage.
//
// It is worked out from the saved worlds themselves, not from the
// `blockLanded` event, so floors, edge pieces, the Change tool, paint, undo
// and redo all get their answer too.

import { CELL_H, keyX, keyY, keyZ, unedge, type CellKey, type EdgeKey, SIZE_X } from '@/core/grid';
import { isWhole } from '@/core/whole';
import type { World } from '@/core/world';
import { newParts } from '@/resolve/parts';
import { FLOOR_ID_BASE, type ShapePlan, type Structure, type StructureId } from '@/resolve/plan';
import { movedColumns } from '@/terrain/moved';
import { deltaBetween } from '@/world/delta';

export interface EditDiff {
  /** Cells that gained a block. */
  placed: CellKey[];
  /** Cells whose block is gone. */
  erased: CellKey[];
  /** Cells whose block changed its kind, colour or turn in place (Change tool, paint). */
  altered: CellKey[];
  /** (Home 40) Pieces turned where they stand: a cell of each (in `next`), and the quarter turns it has come round (0: only its front moved). None is in the lists above. */
  turned: { cell: CellKey; quarters: number }[];
  floorsLaid: CellKey[];
  floorsLifted: CellKey[];
  edgesPlaced: EdgeKey[];
  edgesErased: EdgeKey[];
  /** Auto blocks that were there before and now resolve to another kind (F03). */
  morphed: CellKey[];
  /**
   * Shaping the land: columns whose ground rose (+1) or sank (-1), by column index, and the cells
   * (in `next`) of blocks that rode their column. A carried block, floor or edge piece is in none of
   * the lists above: it did not come or go, it moved with the ground.
   */
  ground: Map<number, 1 | -1>;
  carried: CellKey[];
  /** How many saved things changed (0: nothing the player did). */
  count: number;
  /** The middle of it all, in world units; null when count is 0. */
  centre: [number, number, number] | null;
}

function diffMaps<K, V>(a: ReadonlyMap<K, V>, b: ReadonlyMap<K, V>, added: K[], removed: K[], changed: K[] | null, same: (x: V, y: V) => boolean, touched?: readonly K[]): void {
  if (a === b) return;
  if (touched) {
    for (const k of touched) {
      const old = a.get(k), v = b.get(k);
      if (v === undefined) {
        if (old !== undefined) removed.push(k);
      } else if (old === undefined) added.push(k);
      else if (changed && !same(old, v)) changed.push(k);
    }
    return;
  }
  for (const [k, v] of b) {
    const old = a.get(k);
    if (old === undefined) added.push(k);
    else if (changed && !same(old, v)) changed.push(k);
  }
  for (const k of a.keys()) if (!b.has(k)) removed.push(k);
}

export function cellCentre(c: CellKey): [number, number, number] {
  return [keyX(c) + 0.5, (keyY(c) + 0.5) * CELL_H, keyZ(c) + 0.5];
}
export function edgeCentre(e: EdgeKey): [number, number, number] {
  const { cell, side } = unedge(e);
  return [keyX(cell) + (side === 'E' ? 1 : 0.5), keyY(cell) * CELL_H, keyZ(cell) + (side === 'S' ? 1 : 0.5)];
}

export function diffTowns(prev: ShapePlan, next: ShapePlan): EditDiff {
  const a: World = prev.world, b: World = next.world;
  const d: EditDiff = { placed: [], erased: [], altered: [], turned: [], floorsLaid: [], floorsLifted: [], edgesPlaced: [], edgesErased: [], morphed: [], ground: new Map(), carried: [], count: 0, centre: null };
  // (Platform 33) What the edits between them touched, when it is known: a big world is not gone through for a house.
  const t = deltaBetween(a, b) ?? undefined;
  diffMaps(a.blocks, b.blocks, d.placed, d.erased, d.altered, (x, y) => x.kind === y.kind && x.color === y.color && x.rot === y.rot && x.front === y.front, t?.cells);
  turnedIn(a, b, d);
  // A floor or an edge piece that changes kind in place is a fresh one.
  diffMaps(a.floors, b.floors, d.floorsLaid, d.floorsLifted, d.floorsLaid, (x, y) => x === y, t?.cells);
  diffMaps(a.edges, b.edges, d.edgesPlaced, d.edgesErased, d.edgesPlaced, (x, y) => x === y, t?.edges);
  if (prev.terrain !== next.terrain) carriedByGround(prev, next, d);
  d.count = d.placed.length + d.erased.length + d.altered.length + d.turned.length + d.floorsLaid.length + d.floorsLifted.length + d.edgesPlaced.length + d.edgesErased.length + d.ground.size + d.carried.length;
  if (d.count === 0) return d;
  if (prev.kinds !== next.kinds) {
    // (A district that is the same plan has the same kinds.)
    for (const p of newParts(prev, next)) for (const [c, block] of p.world.blocks) {
      if (block.kind !== 'auto' || a.blocks.get(c)?.kind !== 'auto') continue;
      const was = prev.kinds.get(c);
      if (was !== undefined && was !== next.kinds.get(c)) d.morphed.push(c);
    }
  }
  let x = 0, y = 0, z = 0, n = 0;
  const add = (p: [number, number, number]): void => {
    x += p[0]; y += p[1]; z += p[2]; n++;
  };
  for (const c of d.placed) add(cellCentre(c));
  for (const c of d.erased) add(cellCentre(c));
  for (const c of d.altered) add(cellCentre(c));
  for (const q of d.turned) add(cellCentre(q.cell));
  for (const c of d.floorsLaid) add(cellCentre(c));
  for (const c of d.floorsLifted) add(cellCentre(c));
  for (const e of d.edgesPlaced) add(edgeCentre(e));
  for (const e of d.edgesErased) add(edgeCentre(e));
  for (const [i, dy] of d.ground) add([(i % SIZE_X) + 0.5, (next.terrain.height[i]! + (dy > 0 ? 0 : 0.5)) * CELL_H, Math.floor(i / SIZE_X) + 0.5]);
  d.centre = [x / n, y / n, z / n];
  return d;
}

/** (Home 40) A piece whose front came round, and a building laid whole that stands on other squares with the very same blocks: turned, not altered, taken away or put down. */
function turnedIn(a: World, b: World, d: EditDiff): void {
  const quarters = (from: number, to: number): number => ((to - from + 5) & 3) - 1;
  d.altered = d.altered.filter((c) => {
    const was = a.blocks.get(c)!, now = b.blocks.get(c)!;
    if (was.seq !== now.seq || was.kind !== now.kind || was.color !== now.color) return true;
    if (was.front === now.front) return true;
    if (was.kind === 'dock') return true;
    d.turned.push({ cell: c, quarters: was.kind === 'house' ? 0 : was.front && now.front ? quarters(was.front, now.front) : now.front ? 1 : -1 });
    return false;
  });
  const moved = new Map<number, CellKey>();
  for (const c of [...d.erased, ...d.altered]) if (isWhole(a.blocks.get(c)!.kind)) moved.set(a.blocks.get(c)!.seq, c);
  if (!moved.size) return;
  const gone = new Set<CellKey>(), come = new Set<CellKey>();
  for (const c of [...d.placed, ...d.altered]) {
    const now = b.blocks.get(c)!, from = moved.get(now.seq);
    if (from === undefined || a.blocks.get(from)!.rot === now.rot) continue;
    gone.add(from);
    come.add(c);
    if (now.color === 0) d.turned.push({ cell: c, quarters: quarters(a.blocks.get(from)!.rot, now.rot) });
  }
  d.placed = d.placed.filter((c) => !come.has(c));
  d.erased = d.erased.filter((c) => !gone.has(c));
  d.altered = d.altered.filter((c) => !come.has(c) && !gone.has(c));
}

/**
 * Shaping the land: which columns moved, and which of the blocks, floors and edge pieces that look
 * erased and placed again simply rode their column one level up or down.
 */
function carriedByGround(prev: ShapePlan, next: ShapePlan, d: EditDiff): void {
  const ha = prev.terrain.height, hb = next.terrain.height;
  const set = (i: number): void => {
    if (ha[i] !== hb[i]) d.ground.set(i, hb[i]! > ha[i]! ? 1 : -1);
  };
  const moved = movedColumns(prev.terrain, next.terrain);
  if (moved) moved.forEach(set);
  else for (let i = 0; i < ha.length; i++) set(i);
  if (d.ground.size === 0) return;
  const dyOf = (c: CellKey): number => d.ground.get(keyX(c) + keyZ(c) * SIZE_X) ?? 0;
  const step = 1 << 12;
  const a = prev.world, b = next.world;
  const placed = new Set(d.placed);
  const gone = new Set<CellKey>();
  for (const c of d.erased) {
    const dy = dyOf(c);
    const to = c + dy * step;
    if (dy !== 0 && placed.has(to) && a.blocks.get(c)?.seq === b.blocks.get(to)?.seq) {
      gone.add(c);
      placed.delete(to);
      d.carried.push(to);
    }
  }
  // A carried block that also landed where another one was (a stack shifting by one) shows as altered.
  for (const c of d.altered) {
    const dy = dyOf(c);
    if (dy !== 0 && a.blocks.get(c - dy * step)?.seq === b.blocks.get(c)?.seq) d.carried.push(c);
  }
  d.altered = d.altered.filter((c) => !(dyOf(c) !== 0 && a.blocks.get(c - dyOf(c) * step)?.seq === b.blocks.get(c)?.seq));
  d.erased = d.erased.filter((c) => !gone.has(c));
  d.placed = d.placed.filter((c) => placed.has(c));
  const laid = new Set(d.floorsLaid);
  const lifted: CellKey[] = [];
  for (const c of d.floorsLifted) {
    const to = c + dyOf(c) * step;
    if (dyOf(c) !== 0 && laid.has(to) && a.floors.get(c) === b.floors.get(to)) laid.delete(to);
    else lifted.push(c);
  }
  d.floorsLifted = lifted;
  d.floorsLaid = d.floorsLaid.filter((c) => laid.has(c));
  const put = new Set(d.edgesPlaced);
  const erased: EdgeKey[] = [];
  for (const e of d.edgesErased) {
    // It rode the column on either of its sides.
    const c = e >> 1;
    const dy = dyOf(c) || dyOf(c + (e & 1 ? 64 : 1));
    const to = e + dy * step * 2;
    if (dy !== 0 && put.has(to)) put.delete(to);
    else erased.push(e);
  }
  d.edgesErased = erased;
  d.edgesPlaced = d.edgesPlaced.filter((e) => put.has(e));
}

/** The middle of a structure's foot: where it stands, for rocking it. */
export function footOf(s: Structure): [number, number, number] {
  if (s.cells.length === 0) {
    let x = 0, y = 0, z = 0;
    for (const e of s.edges) {
      const p = edgeCentre(e);
      x += p[0]; y += p[1]; z += p[2];
    }
    const n = Math.max(1, s.edges.length);
    return [x / n, y / n, z / n];
  }
  let low = Infinity;
  for (const c of s.cells) low = Math.min(low, keyY(c));
  let x = 0, z = 0, n = 0;
  for (const c of s.cells) {
    if (keyY(c) !== low) continue;
    x += keyX(c) + 0.5;
    z += keyZ(c) + 0.5;
    n++;
  }
  return [x / n, low * CELL_H, z / n];
}

/** Structures of `next` that are new or drawn differently from `prev` (their hash changed). */
export function changedStructures(prev: ShapePlan, next: ShapePlan): Structure[] {
  const out: Structure[] = [];
  for (const p of newParts(prev, next)) p.structures.forEach((_s, id) => {
    // (As the world's plan has it: the object it was, if it is the same.)
    const s = next.structures.get(id)!;
    if (prev.structures.get(id)?.hash !== s.hash) out.push(s);
  });
  return out;
}

export const isFloorStructure = (id: StructureId): boolean => id >= FLOOR_ID_BASE && id < FLOOR_ID_BASE * 2;
