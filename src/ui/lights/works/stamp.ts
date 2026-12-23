// A block works laid by one click (Home 18): the Sawpit, the Quarry and the Brickworks on the build bar. Owner: Home. Pure.
//
// A Sawpit or a Quarry is a small House with two squares of Path beside it, joined to nothing
// (src/rules/roles/work-yard.lib.ts). One click lays the whole of it. The square under the
// pointer may be any of its squares (the house first, so the house stands where she points), and it turns whichever way the
// ground is best: a quarry's yard finds the rock beside it, a sawpit's the woods. Trees on its squares are felled.
//
//      H Y Y        H Y
//                     Y
//      sawpit, quarry
//
// (Home 19) The Brickworks and the Factory are pieces of their own, one by two squares and two by three (@/core/whole.ts):
// bare level ground is all they ask. They stand the way they are turned (R), and until then whichever way there is room,
// the open side toward the usual view first.
//
// Nothing here decides what a works is: the last word is the resolved town's (`isWorks`), as it is once laid.

import { above, columnIndex, DIR4, inBounds, inColumnBounds, key, keyX, keyY, keyZ, neighbor, NO_CELL, type CellKey, type Dir4 } from '@/core/grid';
import { PALETTE_SIZE } from '@/core/kinds';
import { isWhole, wholeCells, wholeFirst, wholeSize, type WholeKind } from '@/core/whole';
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
  /** The way a Brickworks or a Factory runs. */
  turn?: Dir4;
}

interface Shape {
  house: CellKey;
  yard: [CellKey, CellKey];
}

/** The shapes with the pointed square as one of their squares: the house first, then the yard. */
function shapesAt(at: CellKey): Shape[] {
  const out: Shape[] = [];
  const dirs: Dir4[] = [1, 2, 3, 0];
  const step = (c: CellKey, d: Dir4, n = 1): CellKey => {
    for (let i = 0; i < n && c !== NO_CELL; i++) c = neighbor(c, d);
    return c;
  };
  const add = (house: CellKey, d: Dir4, turn: Dir4): void => {
    const a = step(house, d), b = a === NO_CELL ? a : step(a, turn);
    if ([house, a, b].includes(NO_CELL)) return;
    out.push({ house, yard: [a, b] });
  };
  const back = (d: Dir4): Dir4 => ((d + 2) & 3) as Dir4;
  const turns = (d: Dir4): Dir4[] => [d, ((d + 1) & 3) as Dir4, ((d + 3) & 3) as Dir4];
  for (const place of [0, 1, 2])
    for (const straight of [true, false])
      for (const d of dirs)
        for (const turn of turns(d)) {
          if ((turn === d) !== straight) continue;
          if (place === 0) add(at, d, turn);
          else if (place === 1) add(step(at, back(d)), d, turn);
          else if (place === 2) add(step(step(at, back(turn)), back(d)), d, turn);
        }
  return out;
}

const isTree = (w: World, c: CellKey): boolean => w.blocks.get(c)?.kind === 'tree';

/** Is every square of it bare ground at one level, with nothing beside its yard to join it? */
function clear(w: World, height: ArrayLike<number>, s: Shape): boolean {
  const mine = [s.house, ...s.yard];
  const y = keyY(s.house);
  for (const c of mine) {
    const x = keyX(c), z = keyZ(c);
    if (!inColumnBounds(x, z) || height[columnIndex(x, z)] !== y || y <= 0) return false;
    if ((w.blocks.has(c) && !isTree(w, c)) || w.floors.has(c)) return false;
    const up = above(c);
    if (up !== NO_CELL && w.blocks.has(up)) return false;
  }
  // A path beside another path is one path; a house beside the yard could be taken for its house.
  for (const c of s.yard)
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
  const cells = [s.house, ...s.yard];
  const all: Edit[] = [
    ...cells.filter((c) => isTree(w, c)).map((cell): Edit => ({ type: 'eraseBlock', cell })),
    { type: 'placeBlock', cell: s.house, kind: 'house', color: colourAt(w, s.house), from: null },
    ...s.yard.map((cell): Edit => ({ type: 'placeFloor', cell, floor: 'path' })),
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

/** The ways each stands before it is turned: its open side toward the usual view, from the south-east, first. */
const WAYS: Readonly<Record<WholeKind, readonly Dir4[]>> = { brickworks: [1, 0, 3, 2], factory: [2, 1, 0, 3] };

/** A Brickworks or a Factory with the pointed square as one of its squares; null: no room for it there. */
function stampWhole(kind: WholeKind, at: CellKey, world: World, terrain: Terrain, height: ArrayLike<number>, facts: ShapePlan['facts'], turn: Dir4 | null, kept: (c: CellKey) => boolean): Stamp | null {
  const y = keyY(at);
  const bare = (c: CellKey): boolean => {
    const x = keyX(c), z = keyZ(c), up = above(c);
    return inColumnBounds(x, z) && !kept(c) && height[columnIndex(x, z)] === y && (!world.blocks.has(c) || isTree(world, c)) && !world.floors.has(c) && !(up !== NO_CELL && world.blocks.has(up));
  };
  let refusal: string | null = null;
  for (let part = 0; part < wholeSize(kind); part++)
    for (const rot of turn === null ? WAYS[kind] : [turn]) {
      const first = wholeFirst(kind, at, part, rot);
      const cells = wholeCells(kind, first, rot);
      if (!cells?.every(bare)) continue;
      const edits: Edit[] = [
        ...cells.filter((c) => isTree(world, c)).map((cell): Edit => ({ type: 'eraseBlock', cell })),
        ...cells.map((cell, color): Edit => ({ type: 'placeBlock', cell, kind, color, rot, from: null })),
      ];
      let now = world, why: string | null = null;
      for (const e of edits) {
        const v = canApply(now, terrain, e);
        if (!v.ok) {
          why = v.reason;
          break;
        }
        now = applyEdit(now, terrain, e);
      }
      if (why !== null) {
        refusal ??= why;
        continue;
      }
      // (Its producer is known by its smallest square: src/empire/lights/home/gold.ts.)
      const house = Math.min(...cells) as CellKey;
      const good = groundAt(kind, factsWithout(facts, world, cells), cells).good;
      return { kind, edits, world: now, dir: null, placed: 1, wanted: 1, at: house, refusal: null, good, house, yard: cells.filter((c) => c !== house), no: null, turn: rot };
    }
  return refusal === null ? null : { kind, edits: [], world, dir: null, placed: 0, wanted: 1, at, refusal, good: false, house: NO_CELL, yard: [], no: 'rule' };
}

/**
 * The works laid at the pointed square: the first shape that fits its ground, the best ground before the rest. `isWorks`
 * asks the resolved town whether what is laid is one (the caller's preview); a shape it says no to is passed over. `turn`: the
 * way she turned it (a Brickworks, a Factory); null: whichever way there is room. `kept`: squares nothing is laid on (the landing's fire, a great work's own: ../gate.ts).
 */
export function stampWorks(kind: WorkKind, at: CellKey, world: World, terrain: Terrain, facts: ShapePlan['facts'], isWorks: (after: World, house: CellKey) => boolean = () => true, turn: Dir4 | null = null, kept: (c: CellKey) => boolean = () => false): Stamp {
  const none = (no: NoWorks, refusal: string | null = null): Stamp => ({ kind, edits: [], world, dir: null, placed: 0, wanted: 1, at, refusal: refusal ?? no, good: false, house: NO_CELL, yard: [], no });
  if (at === NO_CELL) return none('rule');
  const height = islandOf(world, terrain).height;
  // The ground of the column pointed at (a tree there is felled for it), never a roof or the water.
  const x = keyX(at), z = keyZ(at);
  const h = inColumnBounds(x, z) ? height[columnIndex(x, z)]! : 0;
  if (h <= 0) return none('flat');
  at = key(x, h, z);
  if (world.blocks.has(at) && !isTree(world, at)) return none('flat');
  if (isWhole(kind)) return stampWhole(kind, at, world, terrain, height, facts, turn, kept) ?? none('room');
  const fits: { s: Shape; good: boolean }[] = [];
  let room = false, rockBy = false;
  for (const s of shapesAt(at)) {
    if ([s.house, ...s.yard].some(kept) || !clear(world, height, s)) continue;
    room = true;
    const felled = [s.house, ...s.yard];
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
