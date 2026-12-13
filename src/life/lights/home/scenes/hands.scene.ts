// Home 02b's prepared scene: `?empire=new&ready=hands`. The morning after the first night: three people,
// two houses, an orchard with a ripe crop, wild trees with their hands, no Blocks and no gold yet. A tap
// on a tree's hand sends a person over to fell it (src/life/lights/work/lend.system.ts).

import { columnIndex, keyX, keyZ } from '@/core/grid';
import { MAT } from '@/core/world';
import { defineScene } from '@/app/ready/scene';
import type { Piece, Stage } from '@/app/lights-ready';

/** The second house and the wild trees, placed as the prepared town's are (seed 7's frame, turned to fit any landing). */
const PIECES: readonly Piece[] = [
  { id: 'hands-h2', kind: 'house', cols: [[71, 96], [72, 96]], floors: 1, color: 4, phase: 'town' },
  { id: 'wild-a', kind: 'tree', cols: [[75, 96]], phase: 'town' },
  { id: 'wild-b', kind: 'tree', cols: [[63, 96]], phase: 'town' },
];

/** Six trees on a grid of two (an orchard: src/rules/urban/orchards.fact.ts), its corner at (x, z) in seed 7's frame. */
const orchardAt = (x: number, z: number): Piece[] =>
  [0, 2, 4].flatMap((dx) => [0, 2].map((dz): Piece => ({ id: `orchard-${dx / 2}-${dz / 2}`, kind: 'tree', cols: [[x + dx, z + dz]], phase: 'town' })));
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
    return trees;
  }
  return orchardAt(ORCHARD_AT[0]![0], ORCHARD_AT[0]![1]);
}

export default defineScene({
  id: 'hands',
  name: 'Hands, seen',
  sees: 'Morning: three people, two houses, a ripe orchard, small hands over the nearest trees, 0 Blocks, no gold. Tap a tree’s hand: someone walks over and fells it.',
  from: 'night',
  make({ st, look }) {
    // The first night: one spar on the fire (the rules' own call: a barrel; the second would bring a fourth
    // person), the rest left on the sand till the dawn takes them; then on to the morning.
    st.tickTo(95);
    st.e.feedSpar();
    st.tickTo(200);
    // WRITTEN: the blocks the second house and the orchard took (as `town` grants them), spent at once below.
    st.grant({ blocks: 40 });
    st.build(PIECES);
    st.build(orchardPlace(st));
    st.look();
    // On into the morning until the orchard is ripe (at most two minutes).
    for (let i = 0; i < 120 && !st.ripeOf('orchard'); i++) st.tick(1);
    st.grant({ setBlocks: 0, setGold: 0 });
    const cols = ['h1', 'hands-h2', 'orchard-1-0'].flatMap((id) => st.at.get(id) ?? []);
    if (cols.length === 0) return look;
    const x = cols.reduce((a, c) => a + c[0], 0) / cols.length + 0.5, z = cols.reduce((a, c) => a + c[1], 0) / cols.length + 0.5;
    return { x, z, zoom: 2.6 };
  },
});
