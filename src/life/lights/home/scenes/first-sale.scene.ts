// Home 06a's prepared scene: `?empire=new&ready=first-sale`. A morning of chapter 2 with no gold yet: homes,
// an orchard, and the first Stall (paid for in Blocks) just set down, its first load a few seconds from sold. The page that opens sees the one coin rise from the Stall and the gold count come
// to the bar for the first time; then the Blocks count grows its price tag and she can buy one Block.

import { columnIndex, keyX, keyZ } from '@/core/grid';
import { MAT } from '@/core/world';
import { defineScene } from '@/app/ready/scene';
import type { Piece, Stage } from '@/app/lights-ready';
import { emptyHomes, pastMarks } from './settlers.scene';

/** Four trees in two rows (an orchard in the Empire: src/rules/urban/orchards.fact.ts), its corner at (x, z) in seed 7's frame. */
const orchardAt = (x: number, z: number): Piece[] =>
  [0, 2].flatMap((dx) => [0, 2].map((dz): Piece => ({ id: `orchard-${dx / 2}-${dz / 2}`, kind: 'tree', cols: [[x + dx, z + dz]], phase: 'town' })));
/** Where the orchard may go, nearest the houses first. */
const ORCHARD_AT: readonly [number, number][] = [[66, 99], [67, 99], [68, 99], [66, 100], [64, 99], [69, 100], [65, 101], [70, 99], [62, 99], [73, 99], [64, 92], [66, 91]];

/** The first place on open grass, all on one level, nothing beside (an orchard is only trees on a grid). */
export function orchardPlace(st: Stage): Piece[] {
  const g = st.g.terrain;
  const near = new Set<string>();
  for (const c of st.b.world.blocks.keys()) for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) near.add(`${keyX(c) + dx},${keyZ(c) + dz}`);
  for (const [x, z] of ORCHARD_AT) {
    const trees = orchardAt(x, z);
    const cols = trees.map((t) => st.colsOf(t)[0]!);
    const h = cols.map(([cx, cz]) => g.height[columnIndex(cx, cz)]!);
    if (h.some((v) => v !== h[0] || v <= 0)) continue;
    if (cols.some(([cx, cz]) => g.material[columnIndex(cx, cz)] === MAT.sand || near.has(`${cx},${cz}`))) continue;
    // (All four or none: a tree kept back by the mist or by what stands there leaves no orchard.)
    if (!st.fitsAll(trees) || cols.some(([cx, cz]) => !st.field.clear(cx, cz))) continue;
    return trees;
  }
  return orchardAt(ORCHARD_AT[0]![0], ORCHARD_AT[0]![1]);
}

/** Where the Stall may go, in seed 7's frame: the first that fits is built. */
const STALLS: readonly Piece[] = [[74, 97], [73, 98], [70, 98], [74, 95], [69, 95], [67, 97], [75, 98], [66, 95]].map(
  ([x, z], i): Piece => ({ id: `sale-stall-${i}`, kind: 'stall', cols: [[x!, z!]], phase: 'town' }),
);
/**
 * Seconds before the first sale at which the scene opens, at most. (Home 06a2: the first load is sold under six
 * seconds after the Stall is set down, and the scene cannot open before its Stall: on seeds 7, 1 and 12 it opens
 * with the Stall just built and the sale 5 to 6 s off.)
 */
export const BEFORE_SALE = 9;

/**
 * Chapter 2's steps a town with its first Stall standing is past; and its standing notes (no empty homes,
 * something ripe), true of this town but not what the scene is opened to see.
 */
export const PAST_STALL: readonly string[] = ['people', 'homes', 'orchard', 'apples', 'stall-buy', 'stall-place', 'ripe'];

/** The morning's town up to its first Stall, just set down (paid for in Blocks): the homes built and the Stall. */
export function stallTown(st: Stage): { built: string[]; stall: string | undefined } {
  const built = emptyHomes(st, 3);
  // The boats fill the homes first (people, then food: the order the morning is played in).
  for (let i = 0; i < 240 && st.e.people < st.e.homes; i++) st.tick(1);
  st.build(orchardPlace(st));
  st.look();
  // On until the boats have filled the homes and the Orchard is found (the rules' idea `orchard`).
  for (let i = 0; i < 480 && !st.e.knows('orchard'); i++) st.tick(1);
  // The first Stall: paid for in Blocks (the town has no gold), set down by the homes.
  st.grant({ blocks: 12 });
  st.e.buySpecial('stall');
  let stall: string | undefined;
  for (const p of STALLS) if (!stall) stall = st.build([p])[0];
  st.look();
  return { built, stall };
}

/** The view over the homes and the Stall. */
export function overTown(st: Stage, built: readonly string[], stall: string | undefined, look: { x: number; z: number; zoom: number }): { x: number; z: number; zoom: number } {
  const cols = ['h1', ...built, ...(stall ? [stall] : [])].flatMap((id) => st.at.get(id) ?? []);
  if (cols.length === 0) return look;
  const x = cols.reduce((a, c) => a + c[0], 0) / cols.length + 0.5, z = cols.reduce((a, c) => a + c[1], 0) / cols.length + 0.5;
  return { x, z, zoom: 2.6 };
}

export default defineScene({
  id: 'first-sale',
  name: 'The first sale',
  sees: 'Chapter 2, no gold on the bar: homes, an orchard, and the first Stall just set down, its first load about five seconds from sold. One coin rises from the Stall, once, and the gold count arrives (a number, no rate): "The first sale. Your gold is counted here."',
  from: 'night',
  make({ st, state, look }) {
    const { built, stall } = stallTown(st);
    // On to the first sale, then back to BEFORE_SALE seconds before it (the rules' own snapshot of that moment).
    const was: { snap: unknown; play: number; clock: number }[] = [];
    for (let i = 0; i < 1600 && st.e.gold <= 0; i++) {
      was.push({ snap: JSON.parse(JSON.stringify(st.e.snapshot())), play: st.play, clock: st.clock });
      st.tick(0.25);
    }
    const back = was[Math.max(0, was.length - BEFORE_SALE * 4)];
    if (back && st.e.gold > 0) {
      st.e = st.fresh(back.snap);
      st.play = back.play;
      st.clock = back.clock;
      st.look();
    }
    st.grant({ setBlocks: 6 });
    pastMarks(state, PAST_STALL);
    return overTown(st, built, stall, look);
  },
});
