// A block works laid by one click (Home 18, 19): the Sawpit, the Quarry, the Brickworks and the Factory on the build bar.
// Owner: Home. Pure.
//
// Each is a piece of its own, one by two squares (the Factory two by three: @/core/whole.ts), on bare level ground; trees on
// its squares are felled. The square under the pointer may be any of its squares.
//
//   Sawpit, Brickworks, Factory   stand the way they are turned (R), and until then whichever way there is room, the open
//                                 side toward the usual view first. The Sawpit wants three trees close by.
//   Quarry                        runs to the rock: a face two levels high or more right behind its second square
//
// (Home 19b: a Sawpit and a Quarry were a small house and two squares of Path. Those still work where they stand.)

import { above, columnIndex, DIR4, inColumnBounds, key, keyX, keyZ, NO_CELL, type CellKey, type Dir4 } from '@/core/grid';
import { wholeCells, wholeFirst, wholeSize } from '@/core/whole';
import type { Edit, Terrain, World } from '@/core/world';
import { isWork, type WorkKind } from '@/empire/lights/home/works';
import { groundAt } from '@/empire/lights/home/ground';
import { FACE_RISE } from '@/rules/roles/work-yard.lib';
import type { ShapePlan } from '@/resolve/plan';
import { applyEdit, canApply } from '@/world/world';
import { islandOf } from '@/terrain/land';
import type { Run } from '../../length';
import { stampBoatyard } from '../boatyard/stamp';

/** Why no works goes here. `rule`: the game's own reason, in `Stamp.refusal`. */
export type NoWorks = 'flat' | 'room' | 'woods' | 'rock' | 'shore' | 'rule';

export interface Stamp extends Run {
  /** The works, or (Sea 43) the Boatyard (../boatyard/stamp.ts). */
  kind: WorkKind | 'boatyard';
  /** It stands on its best ground (src/empire/lights/home/ground.ts). */
  good: boolean;
  /** Its smallest square (its producer is known by it: src/empire/lights/home/gold.ts) and the rest, when it fits. */
  house: CellKey;
  yard: readonly CellKey[];
  /** Why it does not fit, when it does not. */
  no: NoWorks | null;
  /** The way it runs. */
  turn?: Dir4;
}

const isTree = (w: World, c: CellKey): boolean => w.blocks.get(c)?.kind === 'tree';

/** The town's facts as the ground is read once these squares are clear: the trees felled for it are not its woods. */
function factsWithout(facts: ShapePlan['facts'], w: World, gone: readonly CellKey[]): ShapePlan['facts'] {
  const kinds = { get: (c: CellKey) => (gone.includes(c) ? undefined : (w.blocks.get(c)?.kind ?? undefined)) };
  return Object.create(facts, { kinds: { value: kinds } }) as ShapePlan['facts'];
}

/** The ways each stands before it is turned: its open side toward the usual view, from the south-east, first. */
const WAYS: Readonly<Record<WorkKind, readonly Dir4[]>> = { sawpit: [1, 0, 3, 2], quarry: [0, 3, 1, 2], brickworks: [1, 0, 3, 2], factory: [2, 1, 0, 3] };

/**
 * The works laid at the pointed square: the first way that fits its ground, its best ground before the rest. `turn`: the way
 * she turned it; null: whichever way there is room. `kept`: squares nothing is laid on (the landing's fire, a great work's
 * own: ../gate.ts).
 */
export function stampWorks(kind: Stamp['kind'], at: CellKey, world: World, terrain: Terrain, facts: ShapePlan['facts'], turn: Dir4 | null = null, kept: (c: CellKey) => boolean = () => false): Stamp {
  if (!isWork(kind)) return stampBoatyard(at, world, terrain, turn, kept);
  const none = (no: NoWorks, refusal: string | null = null): Stamp => ({ kind, edits: [], world, dir: null, placed: 0, wanted: 1, at, refusal: refusal ?? no, good: false, house: NO_CELL, yard: [], no });
  if (at === NO_CELL) return none('rule');
  const height = islandOf(world, terrain).height;
  const land = (x: number, z: number): number => (inColumnBounds(x, z) ? height[columnIndex(x, z)]! : 0);
  // The ground of the column pointed at (a tree there is felled for it), never a roof or the water.
  const y = land(keyX(at), keyZ(at));
  if (y <= 0) return none('flat');
  at = key(keyX(at), y, keyZ(at));
  if (world.blocks.has(at) && !isTree(world, at)) return none('flat');
  const bare = (c: CellKey): boolean => {
    const up = above(c);
    return land(keyX(c), keyZ(c)) === y && !kept(c) && (!world.blocks.has(c) || isTree(world, c)) && !world.floors.has(c) && !(up !== NO_CELL && world.blocks.has(up));
  };
  let room = false, reason: string | null = null, second: Stamp | null = null;
  // (Each way on every square before the next way: the same ground is not laid with its back to her.)
  for (const rot of turn === null ? WAYS[kind] : [turn])
    for (let part = 0; part < wholeSize(kind); part++) {
      const cells = wholeCells(kind, wholeFirst(kind, at, part, rot), rot);
      if (!cells?.every(bare)) continue;
      room = true;
      // (A Quarry's last square is the one at the rock.)
      const [dx, dz] = DIR4[rot]!, last = cells[cells.length - 1]!;
      if (kind === 'quarry' && land(keyX(last) + dx, keyZ(last) + dz) - y < FACE_RISE) continue;
      const g = groundAt(kind, factsWithout(facts, world, cells), cells);
      if (!g.fits || (second && !g.good)) continue;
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
        reason ??= why;
        continue;
      }
      const house = Math.min(...cells) as CellKey;
      const s: Stamp = { kind, edits, world: now, dir: null, placed: 1, wanted: 1, at: house, refusal: null, good: g.good, house, yard: cells.filter((c) => c !== house), no: null, turn: rot };
      if (s.good || kind === 'brickworks' || kind === 'factory') return s;
      second = s;
    }
  if (second) return second;
  if (reason !== null) return none('rule', reason);
  if (!room) return none('room');
  return none(kind === 'quarry' ? 'rock' : 'woods');
}
