// Home 06b's prepared scene: `?empire=new&ready=wish`. A morning of chapter 2 a little after the first Block
// was bought: the homes, the orchard and the Stall of `first-sale`, and now the town's first chain standing
// east of the fire (a wheat field, the Windmill beside it, a shop on a small plaza that bakes). Loaves have
// reached a home, so the next idea is a wish: a home that lacks a good shows it as one small picture over
// its door. (Slice 01b: the picture over the door is gone; the scene is the chain town and the rules' wishes.)

import { defineScene } from '@/app/ready/scene';
import type { Piece, Stage } from '@/app/lights-ready';
import { columnIndex, keyX, keyZ } from '@/core/grid';
import { MAT } from '@/core/world';
import { TownBuilder } from '@/scenario/builder';
import { overTown, PAST_STALL, stallTown } from './first-sale.scene';
import { pastMarks } from './settlers.scene';

/** A rectangle of columns, corners included. */
const rect = (x0: number, z0: number, x1: number, z1: number): [number, number][] => {
  const out: [number, number][] = [];
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) out.push([x, z]);
  return out;
};

/**
 * The chain as a player lays it, in seed 7's frame (turned to fit any landing), its corner at (x, z): six
 * garden squares with the Windmill at their end, a paved walk along them, and across the walk a small plaza
 * with a two-storey house opening onto it (a shop: with a mill in walking reach it bakes). Three cottages
 * beside them for the hands the chain wants, each a column clear of the next so it stays its own house.
 */
const chainAt = (x: number, z: number): Piece[] => [
  { id: 'wish-field', kind: 'garden', cols: rect(x, z, x + 2, z + 1), phase: 'town' },
  { id: 'wish-mill', kind: 'windmill', cols: [[x + 3, z]], floors: 2, phase: 'town' },
  { id: 'wish-walk', kind: 'path', cols: rect(x, z + 2, x + 6, z + 2), phase: 'town' },
  { id: 'wish-plaza', kind: 'plaza', cols: rect(x + 2, z + 3, x + 3, z + 4), phase: 'town' },
  { id: 'wish-bakery', kind: 'house', cols: rect(x + 2, z + 5, x + 3, z + 5), floors: 2, color: 5, phase: 'town' },
  // (Not on the walk nor the plaza: a two-storey house there is a shop, and takes a hand of its own.)
  { id: 'wish-home-a', kind: 'house', cols: rect(x, z - 2, x + 1, z - 2), floors: 2, color: 1, phase: 'town' },
  { id: 'wish-home-b', kind: 'house', cols: rect(x + 3, z - 2, x + 4, z - 2), floors: 2, color: 3, phase: 'town' },
  { id: 'wish-home-c', kind: 'house', cols: rect(x + 5, z, x + 6, z), floors: 2, color: 6, phase: 'town' },
  { id: 'wish-home-d', kind: 'house', cols: rect(x + 5, z + 4, x + 6, z + 4), floors: 2, color: 0, phase: 'town' },
  { id: 'wish-home-e', kind: 'house', cols: rect(x, z + 4, x, z + 5), floors: 2, color: 4, phase: 'town' },
];
/** Where the chain may go: the open place nearest the first homes (seed 7's frame, the fire at about 76, 94). */
const CHAIN_AT: readonly [number, number][] = (() => {
  const out: [number, number][] = [];
  for (let x = 52; x <= 98; x++) for (let z = 78; z <= 114; z++) out.push([x, z]);
  return out.sort((p, q) => Math.hypot(p[0] + 3 - 73, p[1] + 3 - 97) - Math.hypot(q[0] + 3 - 73, q[1] + 3 - 97));
})();

/** Every column of the pieces is open grass on one level with nothing standing on it. */
function open(st: Stage, pieces: readonly Piece[]): boolean {
  const g = st.g.terrain;
  const taken = new Set<string>();
  for (const c of [...st.b.world.blocks.keys(), ...st.b.world.floors.keys()]) taken.add(`${keyX(c)},${keyZ(c)}`);
  const cols = pieces.flatMap((p) => st.colsOf(p));
  const h = g.height[columnIndex(cols[0]![0], cols[0]![1])]!;
  return h > 0 && cols.every(([x, z]) => g.height[columnIndex(x, z)] === h && g.material[columnIndex(x, z)] !== MAT.sand && !taken.has(`${x},${z}`));
}

/** Chapter 2's steps a town with its first chain standing is past. */
export const PAST_CHAIN: readonly string[] = [...PAST_STALL, 'stall-earns', 'buy-block', 'chain-field', 'chain-mill', 'chain-save', 'chain-plaza', 'chain-bakery', 'chain-hands', 'chain-carried'];

/** The town of `first-sale` played past its first sale and first Block, with the chain built and loaves carried. */
export function chainTown(st: Stage): { built: string[]; stall: string | undefined; chain: string[] } {
  const { built, stall } = stallTown(st);
  for (let i = 0; i < 1600 && st.e.gold <= 0; i++) st.tick(0.25);
  // The first Block bought with the Stall's gold (the idea of buying), then what the Stall earned since
  // (WRITTEN: the Windmill's price and the Blocks the bakery took).
  for (let i = 0; i < 2400 && st.e.gold < st.e.blockPrice(1); i++) st.tick(0.25);
  st.e.buyBlocks(1);
  st.grant({ gold: 140, blocks: 12 });
  st.e.buySpecial('windmill');
  let chain: string[] = [];
  CHAIN_AT.some(([x, z]) => {
    const pieces = chainAt(x, z);
    const core = pieces.filter((q) => !q.id.startsWith('wish-home'));
    if (!open(st, core)) return false;
    // Tried on a copy of the town first: the field, the mill, the plaza and the bakery must all go up here.
    const trial = new TownBuilder(st.b.world, st.g.terrain, 'lights-ready');
    if (st.build(core.filter((q) => q.kind !== 'path'), trial).length < core.length - 1) return false;
    chain = st.build(pieces);
    return true;
  });
  st.look();
  // On until the boats have filled the new homes and a loaf has reached one (the rules' idea `chain`).
  for (let i = 0; i < 4800 && !(st.e.knows('chain') && st.e.people >= st.e.homes); i++) st.tick(0.25);
  return { built, stall, chain };
}

export default defineScene({
  id: 'wish',
  name: 'A wish over a door',
  sees: 'Chapter 2 with the first chain standing: a wheat field, the Windmill, a bakery on a small plaza, loaves reaching the homes. A home that lacks a good shows it as one small picture over its door; a tap on it opens the almanac at what would answer it.',
  from: 'night',
  make({ st, state, look }) {
    const { built, stall, chain } = chainTown(st);
    st.grant({ setBlocks: 8 });
    pastMarks(state, PAST_CHAIN);
    return overTown(st, [...built, ...chain], stall, look);
  },
});
