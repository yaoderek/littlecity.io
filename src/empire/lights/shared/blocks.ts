// Blocks and special pieces (design 7.1): what each piece costs, what the player's town has spent, and
// whether edits can be paid for. Owner: Rules. Pure.
//
// What is spent is read from the world, never tallied by hand, so undo, erasing and a refused edit can
// never lose or mint a block: spent = the cost of every piece the player placed (a block whose `seq` is at
// least the empire's `baseSeq` and outside its `laid` ranges: what the world held when the empire first saw it, or laid
// since, is the world's own, free)
// plus what was written off (a ruin erased gives nothing back: its cost stays spent).
//
//   - structural pieces (Auto, House, Tower, Arch, Dock, Stairs, Marble, Pillar) cost one block each;
//   - (Slice 04b, Derek: a tree costs Blocks "like other pieces") a Tree costs one block too;
//   - fence and wall squares (cell pieces and edge pieces) cost one block per three, rounded up;
//   - ground and greenery (Path, Plaza, Garden, Field) are free;
//   - a special piece (Stall, Fountain, Windmill, Lighthouse, Cannon, Flag) costs one held special; a
//     (Home 19: a works laid whole, bought with gold, counts by its first square: @/core/whole.) A
//     Lighthouse or Windmill piece stacked on its own kind is a storey of it and costs a block instead.

import { below, type CellKey, type EdgeKey } from '@/core/grid';
import type { Kind, PlacedKind } from '@/core/kinds';
import { isWhole, wholeFirst } from '@/core/whole';
import type { Block, Edit, World } from '@/core/world';
import type { SpecialPiece } from '../../lights-api';
import { slipCells } from '../sea/boatyard';
import { FENCE_SQUARES_PER_BLOCK } from '../tuning';
import { hersIn, isWorlds, type Mine } from './own';

const STRUCTURAL = new Set<PlacedKind>(['auto', 'house', 'tower', 'arch', 'dock', 'stairs', 'marble', 'pillar', 'tree']);
const SPECIAL_OF: Partial<Record<Kind, SpecialPiece>> = {
  stall: 'stall',
  fountain: 'fountain',
  windmill: 'windmill',
  lighthouse: 'lighthouse',
  cannon: 'cannon',
  monument: 'monument',
  brickworks: 'brickworks',
  factory: 'factory',
  sawpit: 'sawpit',
  quarry: 'quarry',
  marketpost: 'marketpost',
  greatmarket: 'greatmarket',
  drydock: 'drydock',
  seafort: 'seafort',
  boatyard: 'boatyard',
  fishmarket: 'fishmarket',
  countinghouse: 'countinghouse',
  glassworks: 'glassworks',
  exchange: 'exchange',
  mint: 'mint',
  rocketworks: 'rocketworks',
  charthouse: 'charthouse',
  longgun: 'longgun',
  greatgun: 'greatgun',
  mortar: 'mortar',
  greatmortar: 'greatmortar',
  runway: 'runway',
};
/** Specials whose pieces stack into one building (a storey on its own kind costs a block). */
const STACKED = new Set<PlacedKind>(['lighthouse', 'windmill']);

/** The special piece a placed kind is, or null. */
export const specialOfKind = (kind: PlacedKind): SpecialPiece | null => (kind === 'auto' ? null : (SPECIAL_OF[kind] ?? null));

/** What one piece costs. */
export interface Cost {
  blocks: number;
  squares: number;
  special: SpecialPiece | null;
}
const FREE: Cost = { blocks: 0, squares: 0, special: null };

/** The cost of a block of `kind` at `cell`, with `under` the block below it (if any); `part`: its colour, which square of a building laid whole it is. */
export function blockCost(kind: PlacedKind, under: Block | undefined, part: number | 'auto' = 0): Cost {
  if (STRUCTURAL.has(kind)) return { blocks: 1, squares: 0, special: null };
  if (kind === 'fence' || kind === 'wall') return { blocks: 0, squares: 1, special: null };
  const sp = specialOfKind(kind);
  if (sp) {
    if (isWhole(kind) && part !== 0) return FREE;
    if (STACKED.has(kind) && under?.kind === kind) return { blocks: 1, squares: 0, special: null };
    return { blocks: 0, squares: 0, special: sp };
  }
  return FREE;
}

/** Whole blocks a count of fence and wall squares costs. */
export const squaresToBlocks = (squares: number): number => Math.ceil(Math.max(0, squares) / FENCE_SQUARES_PER_BLOCK);

/** What the player's own pieces of a world cost, and which of them are ruins (cell → cost). */
export interface Spent {
  blocks: number;
  squares: number;
  specials: Partial<Record<SpecialPiece, number>>;
  /** The player's pieces that are ruins now, so that when one is erased its cost is written off. */
  ruins: Map<CellKey, Cost>;
}

/** The cost of every piece the player placed (not the world's own, ./own.ts `isWorlds`; edges not in `naturalEdges`). */
export function spentIn(world: World, mine: Mine, naturalEdges: ReadonlySet<EdgeKey>): Spent {
  const out: Spent = { blocks: 0, squares: 0, specials: {}, ruins: new Map() };
  const slips: CellKey[] = [];
  for (const cell of hersIn(world, mine)) {
    const b = world.blocks.get(cell)!;
    if (b.kind === 'boatyard' && b.color === 0) slips.push(...slipCells(cell, b.rot));
    const c = blockCost(b.kind, world.blocks.get(below(cell)), b.color);
    out.blocks += c.blocks;
    out.squares += c.squares;
    if (c.special) out.specials[c.special] = (out.specials[c.special] ?? 0) + 1;
    if (!b.ruin) continue;
    // (A building laid whole with any square of it broken is a ruin: counted once, at its first square.)
    if (isWhole(b.kind)) out.ruins.set(wholeFirst(b.kind, cell, b.color, b.rot), { ...FREE, special: b.kind });
    else out.ruins.set(cell, c);
  }
  // (Sea 43) A Boatyard's slip came with it: its Docks cost nothing while the house stands.
  for (const c of new Set(slips)) {
    const b = world.blocks.get(c);
    if (b?.kind !== 'dock' || isWorlds(b.seq, mine)) continue;
    out.blocks--;
    if (b.ruin) out.ruins.set(c, FREE);
  }
  for (const e of world.edges.keys()) if (!naturalEdges.has(e)) out.squares++;
  return out;
}

/** The edges a world holds (its natural fences and walls, when the empire first sees it). */
export const edgesOf = (world: World): EdgeKey[] => [...world.edges.keys()].sort((a, b) => a - b);

/** (Sea 43) The Docks among these edits that come with a Boatyard laid by them. */
export function comesWith(edits: readonly Edit[]): ReadonlySet<CellKey> {
  const out = new Set<CellKey>();
  for (const e of edits) if (e.type === 'placeBlock' && e.kind === 'boatyard' && e.color === 0) for (const c of slipCells(e.cell, e.rot ?? 0)) out.add(c);
  return out;
}

/** The cost of one edit against `world` (erasing, painting, turning: nothing; the refund comes when seen). */
export function editCost(world: World | null, e: Edit): Cost {
  switch (e.type) {
    case 'placeBlock':
      return blockCost(e.kind, world?.blocks.get(below(e.cell)), e.color);
    case 'placeEdge':
      return world?.edges.has(e.edge) ? FREE : { blocks: 0, squares: 1, special: null };
    case 'setKind': {
      const was = world?.blocks.get(e.cell);
      const under = world?.blocks.get(below(e.cell));
      const now = blockCost(e.kind, under);
      if (!was) return now;
      const before = blockCost(was.kind, under);
      return {
        blocks: Math.max(0, now.blocks - before.blocks),
        squares: Math.max(0, now.squares - before.squares),
        special: now.special && now.special !== before.special ? now.special : null,
      };
    }
    default:
      return FREE;
  }
}
