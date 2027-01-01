// A building laid whole by one click (Home 18, 19, 30): the block works on the build bar, and what her harbour is given.
// Owner: Home. Pure.
//
// Each is a piece of its own, one by two squares (the Factory two by three: @/core/whole.ts), on bare level ground; trees on
// its squares are felled. The square under the pointer may be any of its squares.
//
//   Sawpit, Brickworks, Factory   stand the way they are turned (R), and until then whichever way there is room, the open
//                                 side toward the usual view first. The Sawpit wants three trees close by.
//   Quarry                        runs to the rock: a face two levels high or more right behind its second square
//   Market post                   as the first three, and no ground is better than another
//   Counting house, Glassworks,   (Home 38) as the Market post
//   Great exchange, Mint
//   Runway                        (Fighting 48) as the Market post
//   Great market, Dry dock,       on her harbour's water: the nearest place to the pointer where it may stand, whichever way
//   Sea fort, Fish market         that is (@/empire/lights/home/great-sites.ts)
//
// (Home 19b: a Sawpit and a Quarry were a small house and two squares of Path. Those still work where they stand.)

import { above, columnIndex, DIR4, inColumnBounds, key, keyX, keyY, keyZ, NO_CELL, type CellKey, type Dir4 } from '@/core/grid';
import { isEarner, onWater, turnsWhole, wholeAt, wholeCells, wholeFirst, wholeSize, type EarnerKind, type HarbourKind, type WaterKind } from '@/core/whole';
import type { Edit, Terrain, World } from '@/core/world';
import { fitAt, type Harbourside, type NoSite } from '@/empire/lights/home/great-sites';
import { isWork, type WorkKind } from '@/empire/lights/home/works';
import { groundAt } from '@/empire/lights/home/ground';
import { FACE_RISE } from '@/rules/roles/work-yard.lib';
import type { ShapePlan } from '@/resolve/plan';
import { applyEdit, canApply } from '@/world/world';
import { islandOf } from '@/terrain/land';
import type { Run } from '../../length';
import { stampBoatyard } from '../boatyard/stamp';

/** Why no works goes here. `rule`: the game's own reason, in `Stamp.refusal`. */
export type NoWorks = 'flat' | 'room' | 'woods' | 'rock' | 'beach' | 'rule' | NoSite;

export interface Stamp extends Run {
  /** The works, (Sea 43) the Boatyard (../boatyard/stamp.ts), or (Home 30) what her harbour is given. */
  kind: WorkKind | 'boatyard' | 'runway' | HarbourKind | EarnerKind;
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
const WAYS: Readonly<Record<Exclude<WorkKind | 'marketpost' | EarnerKind, 'fishmarket'> | 'runway', readonly Dir4[]>> = { runway: [2, 1, 3, 0], marketpost: [2, 1, 3, 0], countinghouse: [2, 1, 3, 0], glassworks: [2, 1, 3, 0], exchange: [2, 1, 3, 0], mint: [2, 1, 3, 0], rocketworks: [2, 1, 3, 0], charthouse: [2, 1, 3, 0], sawpit: [1, 0, 3, 2], quarry: [0, 3, 1, 2], brickworks: [1, 0, 3, 2], factory: [2, 1, 0, 3] };

/** The world with these edits done, or the game's own reason one of them is not. */
function tried(edits: readonly Edit[], world: World, terrain: Terrain): { now: World; why: string | null } {
  let now = world;
  for (const e of edits) {
    const v = canApply(now, terrain, e);
    if (!v.ok) return { now, why: v.reason };
    now = applyEdit(now, terrain, e);
  }
  return { now, why: null };
}

type Land = (x: number, z: number) => number;
const landOf = (world: World, terrain: Terrain): Land => {
  const height = islandOf(world, terrain).height;
  return (x, z) => (inColumnBounds(x, z) ? height[columnIndex(x, z)]! : 0);
};
/** A square a building may be laid on: its ground at level `y`, nothing on it or over it but a tree. */
const bareAt = (world: World, land: Land, y: number, kept: (c: CellKey) => boolean) => (c: CellKey): boolean => {
  const up = above(c);
  return land(keyX(c), keyZ(c)) === y && !kept(c) && (!world.blocks.has(c) || isTree(world, c)) && !world.floors.has(c) && !(up !== NO_CELL && world.blocks.has(up));
};

/**
 * (Home 40) The building laid whole that stands at `cell`, turned to run `rot`: its edits, or null where it does not fit. It
 * stays where it is as near as may be: of the places that share its ground, the one whose middle is nearest its own.
 * `harbour`: her harbour's water without it, for one that stands there. A Quarry keeps to its rock, a Boatyard to its slip.
 */
export function turnedWhole(cell: CellKey, rot: Dir4, world: World, terrain: Terrain, facts: ShapePlan['facts'], kept: (c: CellKey) => boolean = () => false, harbour: Harbourside | null = null): Edit[] | null {
  const kind = world.blocks.get(cell)?.kind;
  if (!kind || !turnsWhole(kind) || kind === 'boatyard') return null;
  const was = wholeAt(world.blocks, cell), clear = applyEdit(world, terrain, { type: 'eraseBlock', cell }), y = keyY(cell);
  const mid = (cells: readonly CellKey[]): [number, number] => [cells.reduce((n, c) => n + keyX(c), 0) / cells.length, cells.reduce((n, c) => n + keyZ(c), 0) / cells.length];
  const [mx, mz] = mid(was);
  // The square of it that it turns on, so that four turns bring it home: the one nearest its middle.
  const pivot = was.reduce((best, c, i) => (Math.hypot(keyX(c) - mx, keyZ(c) - mz) < Math.hypot(keyX(was[best]!) - mx, keyZ(was[best]!) - mz) - 1e-6 ? i : best), 0);
  const turned = (cells: readonly CellKey[]): Edit[] | null => {
    const edits: Edit[] = [...cells.filter((c) => isTree(world, c)).map((c): Edit => ({ type: 'eraseBlock', cell: c })), { type: 'turnWhole', cell, kind, first: cells[0]!, rot }];
    return tried(edits, world, terrain).why === null ? edits : null;
  };
  if (onWater(kind)) {
    const fit = harbour && fitAt(kind, Math.round(mx), Math.round(mz), harbour, rot, 3);
    return fit && fit.no === null ? turned(fit.cells) : null;
  }
  const bare = bareAt(clear, landOf(clear, terrain), y, kept), places = new Map<CellKey, { cells: CellKey[]; far: number }>();
  for (const at of was)
    for (let part = 0; part < wholeSize(kind); part++) {
      const first = wholeFirst(kind, at, part, rot), cells = places.has(first) ? null : wholeCells(kind, first, rot);
      if (!cells) continue;
      const [x, z] = mid(cells);
      places.set(first, { cells, far: cells[pivot] === was[pivot] ? -1 : Math.hypot(x - mx, z - mz) });
    }
  for (const { cells } of [...places.values()].sort((a, b) => a.far - b.far || a.cells[0]! - b.cells[0]!)) {
    if (!cells.every(bare) || (isWork(kind) && !groundAt(kind, factsWithout(facts, clear, cells), cells).fits)) continue;
    const edits = turned(cells);
    if (edits) return edits;
  }
  return null;
}

/** What her harbour is given, on its water. */
function stampOnWater(kind: WaterKind, at: CellKey, world: World, terrain: Terrain, turn: Dir4 | null, harbour: Harbourside | null, none: (no: NoWorks, refusal?: string | null) => Stamp): Stamp {
  let fit = harbour && fitAt(kind, keyX(at), keyZ(at), harbour, turn);
  // (2026-12-31) Turned a way it cannot stand here: it turns itself, rather than not stand at all.
  if (harbour && turn !== null && (!fit || fit.no)) {
    const any = fitAt(kind, keyX(at), keyZ(at), harbour);
    if (any && !any.no) fit = any;
  }
  if (!fit) return none('water');
  if (fit.no) return { ...none(fit.no), turn: fit.rot };
  const edits = fit.cells.map((cell, color): Edit => ({ type: 'placeBlock', cell, kind, color, rot: fit.rot, from: null }));
  const { now, why } = tried(edits, world, terrain);
  if (why !== null) return none('rule', why);
  return { kind, edits, world: now, dir: null, placed: 1, wanted: 1, at, refusal: null, good: false, house: fit.cells[0]!, yard: fit.cells.slice(1), no: null, turn: fit.rot };
}

/**
 * The works laid at the pointed square: the first way that fits its ground, its best ground before the rest. `turn`: the way
 * she turned it; null: whichever way there is room. `kept`: squares nothing is laid on (the landing's fire, a great work's
 * own: ../gate.ts). `harbour`: her harbour's water, for what stands on it.
 */
export function stampWorks(kind: Stamp['kind'], at: CellKey, world: World, terrain: Terrain, facts: ShapePlan['facts'], turn: Dir4 | null = null, kept: (c: CellKey) => boolean = () => false, harbour: Harbourside | null = null): Stamp {
  if (kind === 'boatyard') return stampBoatyard(at, world, terrain, turn, kept);
  const none = (no: NoWorks, refusal: string | null = null): Stamp => ({ kind, edits: [], world, dir: null, placed: 0, wanted: 1, at, refusal: refusal ?? no, good: false, house: NO_CELL, yard: [], no });
  if (at === NO_CELL) return none('rule');
  if (onWater(kind)) return stampOnWater(kind, at, world, terrain, turn, harbour, none);
  const land = landOf(world, terrain);
  // The ground of the column pointed at (a tree there is felled for it), never a roof or the water.
  const y = land(keyX(at), keyZ(at));
  if (y <= 0) return none('flat');
  at = key(keyX(at), y, keyZ(at));
  if (world.blocks.has(at) && !isTree(world, at)) return none('flat');
  const bare = bareAt(world, land, y, kept);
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
      const g = isWork(kind) ? groundAt(kind, factsWithout(facts, world, cells), cells) : { fits: true, good: false };
      if (!g.fits || (second && !g.good)) continue;
      const edits: Edit[] = [
        ...cells.filter((c) => isTree(world, c)).map((cell): Edit => ({ type: 'eraseBlock', cell })),
        ...cells.map((cell, color): Edit => ({ type: 'placeBlock', cell, kind, color, rot, from: null })),
      ];
      const { now, why } = tried(edits, world, terrain);
      if (why !== null) {
        reason ??= why;
        continue;
      }
      const house = Math.min(...cells) as CellKey;
      const s: Stamp = { kind, edits, world: now, dir: null, placed: 1, wanted: 1, at: house, refusal: null, good: g.good, house, yard: cells.filter((c) => c !== house), no: null, turn: rot };
      if (s.good || kind === 'brickworks' || kind === 'factory' || kind === 'marketpost' || kind === 'runway' || isEarner(kind)) return s;
      second = s;
    }
  if (second) return second;
  if (reason !== null) return none('rule', reason);
  if (!room) return none('room');
  return none(kind === 'quarry' ? 'rock' : 'woods');
}
