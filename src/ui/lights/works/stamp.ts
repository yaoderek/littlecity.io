// A block works laid by one click (Home 18): the Sawpit, the Quarry and the Brickworks on the build bar. Owner: Home. Pure.
//
// A works is a small House with two squares of Path beside it, joined to nothing (src/rules/roles/work-yard.lib.ts), and a
// Brickworks has its kiln, a Tower, at the end of the two squares. One click lays the whole of it. The square under the
// pointer may be any of its squares (the house first, so the house stands where she points), and it turns whichever way the
// ground is best: a quarry's yard finds the rock beside it, a sawpit's the woods. Trees on its squares are felled.
//
//      H Y Y        H Y        H Y Y T
//                     Y
//      sawpit, quarry          brickworks
//
// Nothing here decides what a works is: the last word is the resolved town's (`isWorks`), as it is once laid.

import { above, columnIndex, DIR4, inBounds, inColumnBounds, key, keyX, keyY, keyZ, neighbor, NO_CELL, type CellKey, type Dir4 } from '@/core/grid';
import { PALETTE_SIZE } from '@/core/kinds';
import type { Edit, Terrain, World } from '@/core/world';
import type { WorkKind } from '@/empire/lights/home/works';
import { groundAt } from '@/empire/lights/home/ground';
import { faceOf, WOOD_REACH } from '@/rules/roles/work-yard.lib';
import type { ShapePlan } from '@/resolve/plan';
import { applyEdit, bareGroundColor, canApply } from '@/world/world';
import { islandOf } from '@/terrain/land';
import type { Run } from '../../length';

/** Why no works goes here. `rule`: the game's own reason, in `Stamp.refusal`. */
export type NoWorks = 'flat' | 'room' | 'woods' | 'rock' | 'rock-by' | 'rule';

export interface Stamp extends Run {
  kind: WorkKind;
  /** It stands on its best ground (src/empire/lights/home/ground.ts). */
  good: boolean;
  /** Its house and its yard's squares, when it fits. */
  house: CellKey;
  yard: readonly CellKey[];
  /** Why it does not fit, when it does not. */
  no: NoWorks | null;
}

interface Shape {
  house: CellKey;
  yard: [CellKey, CellKey];
  kiln: CellKey | null;
}

/** The shapes with the pointed square as one of their squares: the house first, then the yard, then the kiln. */
function shapesAt(kind: WorkKind, at: CellKey): Shape[] {
  const out: Shape[] = [];
  const dirs: Dir4[] = [1, 2, 3, 0];
  const step = (c: CellKey, d: Dir4, n = 1): CellKey => {
    for (let i = 0; i < n && c !== NO_CELL; i++) c = neighbor(c, d);
    return c;
  };
  const add = (house: CellKey, d: Dir4, turn: Dir4): void => {
    const a = step(house, d), b = a === NO_CELL ? a : step(a, turn);
    const kiln = kind === 'brickworks' ? (b === NO_CELL ? b : step(b, turn)) : null;
    if ([house, a, b, kiln].includes(NO_CELL)) return;
    out.push({ house, yard: [a, b], kiln });
  };
  const back = (d: Dir4): Dir4 => ((d + 2) & 3) as Dir4;
  const turns = (d: Dir4): Dir4[] => (kind === 'brickworks' ? [d] : [d, ((d + 1) & 3) as Dir4, ((d + 3) & 3) as Dir4]);
  for (const place of [0, 1, 2, 3])
    for (const straight of [true, false])
      for (const d of dirs)
        for (const turn of turns(d)) {
          if ((turn === d) !== straight) continue;
          if (place === 0) add(at, d, turn);
          else if (place === 1) add(step(at, back(d)), d, turn);
          else if (place === 2) add(step(step(at, back(turn)), back(d)), d, turn);
          else if (kind === 'brickworks') add(step(at, back(d), 3), d, turn);
        }
  return out;
}

const isTree = (w: World, c: CellKey): boolean => w.blocks.get(c)?.kind === 'tree';

/** Is every square of it bare ground at one level, with nothing beside its yard or its kiln to join it? */
function clear(w: World, height: ArrayLike<number>, s: Shape): boolean {
  const mine = [s.house, ...s.yard, ...(s.kiln === null ? [] : [s.kiln])];
  const y = keyY(s.house);
  for (const c of mine) {
    const x = keyX(c), z = keyZ(c);
    if (!inColumnBounds(x, z) || height[columnIndex(x, z)] !== y || y <= 0) return false;
    if ((w.blocks.has(c) && !isTree(w, c)) || w.floors.has(c)) return false;
    const up = above(c);
    if (up !== NO_CELL && w.blocks.has(up)) return false;
  }
  // A path beside another path is one path; a house beside the yard could be taken for its house.
  for (const c of [...s.yard, ...(s.kiln === null ? [] : [s.kiln])])
    for (const [dx, dz] of DIR4)
      for (let dy = -1; dy <= 1; dy++) {
        const x = keyX(c) + dx, z = keyZ(c) + dz;
        if (!inBounds(x, y + dy, z)) continue;
        const n = key(x, y + dy, z);
        if (mine.includes(n)) continue;
        const f = w.floors.get(n);
        if (f === 'path' || f === 'plaza') return false;
        if (w.blocks.has(n) && !isTree(w, n)) return false;
      }
  return true;
}

/** The house's colour: the ground's own, moved on where a house beside it has it (so it stands as a house of its own). */
function colourAt(w: World, cell: CellKey): number {
  const near = new Set<number>();
  for (const d of [0, 1, 2, 3] as Dir4[]) {
    const n = neighbor(cell, d);
    const b = n === NO_CELL ? undefined : w.blocks.get(n);
    if (b && b.kind !== 'tree') near.add(b.color);
  }
  let c = bareGroundColor(w.seed, cell, 'house');
  for (let i = 0; i < PALETTE_SIZE && near.has(c); i++) c = (c + 1) % PALETTE_SIZE;
  return c;
}

/** The edits that lay it, and the world after them; or the game's own reason why not. */
function lay(w: World, t: Terrain, s: Shape): { edits: Edit[]; world: World } | { reason: string } {
  const edits: Edit[] = [];
  let now = w;
  const put = (e: Edit): string | null => {
    const v = canApply(now, t, e);
    if (!v.ok) return v.reason;
    now = applyEdit(now, t, e);
    edits.push(e);
    return null;
  };
  const cells = [s.house, ...s.yard, ...(s.kiln === null ? [] : [s.kiln])];
  const all: Edit[] = [
    ...cells.filter((c) => isTree(w, c)).map((cell): Edit => ({ type: 'eraseBlock', cell })),
    { type: 'placeBlock', cell: s.house, kind: 'house', color: colourAt(w, s.house), from: null },
    ...s.yard.map((cell): Edit => ({ type: 'placeFloor', cell, floor: 'path' })),
    ...(s.kiln === null ? [] : [{ type: 'placeBlock', cell: s.kiln, kind: 'tower', color: bareGroundColor(w.seed, s.kiln, 'tower'), from: null } as Edit]),
  ];
  for (const e of all) {
    const reason = put(e);
    if (reason !== null) return { reason };
  }
  return { edits, world: now };
}

/** The town's facts as the ground is read once these squares are clear: the trees felled for it are not its woods. */
function factsWithout(facts: ShapePlan['facts'], w: World, gone: readonly CellKey[]): ShapePlan['facts'] {
  const kinds = { get: (c: CellKey) => (gone.includes(c) ? undefined : (w.blocks.get(c)?.kind ?? undefined)) };
  return Object.create(facts, { kinds: { value: kinds } }) as ShapePlan['facts'];
}

/**
 * The works laid at the pointed square: the first shape that fits its ground, the best ground before the rest. `isWorks`
 * asks the resolved town whether what is laid is one (the caller's preview); a shape it says no to is passed over.
 */
export function stampWorks(kind: WorkKind, at: CellKey, world: World, terrain: Terrain, facts: ShapePlan['facts'], isWorks: (after: World, house: CellKey) => boolean = () => true): Stamp {
  const none = (no: NoWorks, refusal: string | null = null): Stamp => ({ kind, edits: [], world, dir: null, placed: 0, wanted: 1, at, refusal: refusal ?? no, good: false, house: NO_CELL, yard: [], no });
  if (at === NO_CELL) return none('rule');
  const height = islandOf(world, terrain).height;
  // The ground of the column pointed at (a tree there is felled for it), never a roof or the water.
  const x = keyX(at), z = keyZ(at);
  const h = inColumnBounds(x, z) ? height[columnIndex(x, z)]! : 0;
  if (h <= 0) return none('flat');
  at = key(x, h, z);
  if (world.blocks.has(at) && !isTree(world, at)) return none('flat');
  const fits: { s: Shape; good: boolean }[] = [];
  let room = false, rockBy = false;
  for (const s of shapesAt(kind, at)) {
    if (!clear(world, height, s)) continue;
    room = true;
    const felled = [s.house, ...s.yard, ...(s.kiln === null ? [] : [s.kiln])];
    const g = groundAt(kind, factsWithout(facts, world, felled), s.yard);
    if (kind === 'sawpit' && !g.fits && faceOf(facts, s.yard)) rockBy = true;
    if (g.fits) fits.push({ s, good: g.good });
  }
  if (!room) return none('room');
  if (fits.length === 0) return none(kind === 'quarry' ? 'rock' : rockBy ? 'rock-by' : 'woods');
  let reason: string | null = null, tried = 0;
  for (const { s, good } of [...fits.filter((f) => f.good), ...fits.filter((f) => !f.good)]) {
    const l = lay(world, terrain, s);
    if ('reason' in l) {
      reason ??= l.reason;
      continue;
    }
    if (++tried > 3) break;
    if (!isWorks(l.world, s.house)) continue;
    return { kind, edits: l.edits, world: l.world, dir: null, placed: 1, wanted: 1, at: s.house, refusal: null, good, house: s.house, yard: s.yard, no: null };
  }
  return reason !== null ? none('rule', reason) : none('room');
}

/** How far a sawpit's woods reach (the line that says so). */
export const WOODS = WOOD_REACH;
