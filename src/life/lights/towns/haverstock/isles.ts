// Haverstock's own islands (World 21), each one thing, by the hand that built the town: the chapel on its rock at the end
// of a footbridge, the fisher's islet, the shepherd's island, the wood with its jetty, the old hall on its knoll, the
// little light on the reef. Owner: World.
//
// Each is drawn with its front to the north, as the town is, and is laid by the town (src/world/big/near-places.ts ISLES).
// Its houses wear the town's colours; its paths go from the water to a door.

import type { TownBuilder } from '@/scenario/builder';
import type { NearPlace } from '@/world/big/near-places';
import { broken, makePlace } from '../../places/lib';
import { attempt, each, styledAt } from '../../wonders/kit';

const CREAM = [5, 3], PEACH = [6, 6], THATCH = [6, 2], BOARDS = [5, 1];
const STONE = 3;

/** A soft island round (cx, cz): how far inside its shore a column is (1 in the middle, 0 at the shore), its edge uneven. */
const soft = (cx: number, cz: number, rx: number, rz: number, k: number) => (x: number, z: number): number => {
  const a = Math.atan2(z - cz, x - cx);
  return 1 - Math.hypot((x - cx) / rx, (z - cz) / rz) + 0.07 * Math.sin(a * 3 + k) + 0.045 * Math.sin(a * 7 + k * 2.3);
};
/** Its level: a beach all round, then up by even terraces to `top`. */
const steps = (d: number, top: number, wide = 0.16): number => (d <= 0 ? 0 : Math.min(top, 1 + Math.floor(d / wide)));

const near = (x: number, z: number, cx: number, cz: number, r: number): boolean => Math.hypot(x - cx, z - cz) <= r;

function kit(b: TownBuilder) {
  return {
    house: (x: number, z: number, [color, style]: number[], floors: number): void => {
      const y = b.ground(x, z);
      for (let f = 0; f < floors; f++) attempt(() => styledAt(b, x, y + f, z, style!, color!));
    },
    path: (...p: [number, number][]): void => void attempt(() => b.path(...p)),
    tree: (x: number, z: number): void => void (b.ground(x, z) > 0 && !b.world.blocks.has(b.cell(x, b.ground(x, z), z)) && !b.world.floors.has(b.cell(x, b.ground(x, z), z)) && attempt(() => b.put('tree', x, z))),
    docks: (x0: number, z0: number, x1: number, z1: number): void => each(x0, z0, x1, z1, (x, z) => void attempt(() => b.block('dock', x, 0, z))),
    stone: (x: number, y: number, z: number): void => void attempt(() => b.block('marble', x, y, z, { color: STONE })),
  };
}

/** The fisher's islet, 14 across: a boarded hut over its own jetty, nets on their poles, a boat's length of beach. */
export function fisher(): NearPlace {
  const isle = soft(7, 8, 5.6, 4.4, 0.8);
  const p = makePlace('the fisher’s islet', 16, 0x11f1, (x, z) => (near(x, z, 9.5, 9, 1.6) ? 2 : steps(isle(x, z), 1)), (b) => {
    const { house, path, tree, docks } = kit(b);
    house(8, 7, BOARDS, 1);
    house(9, 7, BOARDS, 1);
    path([7, 6], [7, 8], [5, 8]);
    docks(7, 1, 7, 4);
    docks(6, 1, 6, 1);
    for (const x of [3, 4, 5]) attempt(() => b.fenceEdge(x, 7, 'S'));
    for (const x of [4, 5]) attempt(() => b.fenceEdge(x, 9, 'S'));
    for (const [x, z] of [[10, 9], [9, 10], [3, 9]] as const) tree(x, z);
    return [];
  });
  return { ...p, middle: { x: 7, z: 8 } };
}

/** The shepherd's island, 24 across: a thatched cottage, dry stone walls over the down, grass for the flock. */
export function shepherd(): NearPlace {
  const isle = soft(12, 12, 10.4, 8.6, 2.1);
  const p = makePlace('the shepherd’s island', 24, 0x5eed, (x, z) => steps(isle(x, z), 3, 0.2), (b) => {
    const { house, path, tree, docks } = kit(b);
    house(6, 8, THATCH, 1);
    house(7, 8, THATCH, 1);
    attempt(() => b.garden(5, 9, 7, 9));
    path([6, 7], [6, 5]);
    let z = 6;
    while (z > 0 && b.ground(6, z) > 0) z--;
    docks(6, z - 1, 6, z);
    // The fold by the cottage, and a wall over the down.
    each(9, 8, 11, 10, (x, zz) => {
      if (zz === 8) attempt(() => b.wallEdge(x, zz, 'N'));
      if (zz === 10 && x !== 10) attempt(() => b.wallEdge(x, zz, 'S'));
      if (x === 11) attempt(() => b.wallEdge(x, zz, 'E'));
    });
    for (let x = 4; x <= 20; x++) if (x !== 11 && x !== 12) attempt(() => b.wallEdge(x, 14, 'N'));
    for (const [x, zz] of [[4, 11], [5, 12], [19, 8], [20, 9], [19, 16], [8, 18]] as const) tree(x, zz);
    return [];
  });
  return { ...p, middle: { x: 12, z: 12 } };
}

/** The wood, 22 across: trees from the beach to the top, a landing cut in them, the woodcutter's cabin and his path. */
export function wood(): NearPlace {
  const isle = soft(11, 12, 9.2, 8.2, 4.4);
  const p = makePlace('the wood', 23, 0x700d, (x, z) => steps(isle(x, z), 4, 0.17), (b, roll) => {
    const { house, path, tree, docks } = kit(b);
    let z = 12;
    while (z > 0 && b.ground(10, z) > 0) z--;
    docks(10, z - 2, 10, z);
    docks(11, z - 2, 11, z - 2);
    house(12, z + 3, PEACH, 1);
    house(13, z + 3, PEACH, 1);
    path([10, z + 1], [10, z + 4]);
    path([11, z + 3], [11, z + 3]);
    each(1, 1, 21, 21, (x, zz) => {
      const d = isle(x, zz);
      if (d < 0.12 || (Math.abs(x - 10) <= 1 && zz < z + 5) || (near(x, zz, 12.5, z + 3, 2.2) && zz <= z + 4)) return;
      if (roll() < 0.62) tree(x, zz);
    });
    return [];
  });
  return { ...p, middle: { x: 11, z: 12 } };
}

/** The old hall, 20 across: an arch still up over its steps, one wall with its windows, the feet of the columns. */
export function hall(): NearPlace {
  const isle = soft(10, 10.5, 8.2, 7.4, 1.2);
  const p = makePlace('the old hall', 20, 0x01d, (x, z) => (x >= 6 && x <= 14 && z >= 8 && z <= 13 ? 3 : z < 8 && Math.abs(x - 10) <= 1 && isle(x, z) > 0 ? Math.max(1, z - 5) : steps(isle(x, z), 3, 0.2)), (b) => {
    const { path, tree, stone } = kit(b);
    path([10, 3], [10, 12]);
    // The gate: two piers and the arch between them.
    for (const x of [9, 11]) for (let y = 3; y < 6; y++) stone(x, y, 8);
    attempt(() => b.block('arch', 10, 5, 8, { color: STONE }));
    // The back wall, high at one end and falling to the ground at the other, a window left in it.
    [4, 4, 3, 3, 2, 1].forEach((h, i) => {
      for (let y = 3; y < 3 + h; y++) if (!(i === 2 && y === 4)) stone(7 + i, y, 13);
    });
    for (let y = 3; y < 6; y++) stone(6, y, 13);
    for (let y = 3; y < 5; y++) stone(6, y, 12);
    // The columns: two rows, whole, half and fallen.
    for (const [x, h, hurt] of [[7, 3, 0], [7, 1, 2], [13, 2, 0], [13, 3, 0], [13, 1, 3]] as const) {
      const z = [10, 11, 9, 11, 12][[[7, 3], [7, 1], [13, 2], [13, 3], [13, 1]].findIndex(([a, c]) => a === x && c === h)]!;
      for (let y = 0; y < h; y++) attempt(() => b.block('pillar', x, 3 + y, z, { color: STONE }));
      if (hurt) broken(b, x, 3, z, hurt as 2 | 3);
    }
    for (const [x, z] of [[4, 9], [5, 12], [15, 12], [16, 10], [9, 15], [12, 16], [5, 7]] as const) tree(x, z);
    return [];
  });
  return { ...p, middle: { x: 10, z: 10 } };
}

/** The reef and its little light, 16 across: low rock awash, one stack, the light and a landing for the keeper's boat. */
export function reef(): NearPlace {
  const rock = (x: number, z: number): number => {
    if (near(x, z, 8, 8, 1.6)) return 2;
    if (near(x, z, 8, 8, 2.5)) return 1;
    for (const [cx, cz, r, h] of [[12, 6, 1, 1], [13, 7, 0.5, 2], [3, 9, 1.1, 1], [5, 12, 0.5, 1], [11, 11, 0.8, 1], [4, 5, 0.5, 1]] as const) if (near(x, z, cx, cz, r)) return h;
    return 0;
  };
  const p = makePlace('the reef light', 16, 0x2eef, rock, (b) => {
    attempt(() => b.stack('lighthouse', 8, 8, { floors: 2 }));
    each(8, 4, 8, 5, (x, z) => void attempt(() => b.block('dock', x, 0, z)));
    return [];
  }, () => true);
  return { ...p, middle: { x: 8, z: 8 } };
}
