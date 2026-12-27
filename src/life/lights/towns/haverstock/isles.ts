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

const PEACH = [6, 6];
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

/** The fisher's islet, 13 across: a strand of boats drawn up under nets on their poles, the hut over its jetty, the smokehouse at work, a green knoll with its trees behind. */
export function fisher(): NearPlace {
  const isle = soft(8, 8, 5.4, 4.3, 0.8);
  const ground = (x: number, z: number): number => (isle(x, z) <= 0 ? 0 : z >= 9 && isle(x, z) > 0.3 ? 3 : z >= 8 && isle(x, z) > 0.18 ? 2 : 1);
  const p = makePlace('the fisher’s islet', 16, 0x11f1, ground, (b) => {
    const { house, tree, docks } = kit(b);
    house(9, 8, [2, 3], 1);
    house(10, 8, [5, 3], 2);
    docks(10, 1, 10, 4);
    docks(9, 1, 9, 1);
    attempt(() => b.garden(11, 9, 12, 9));
    for (const [x, z] of [[8, 10], [6, 9], [9, 11], [7, 11], [4, 9], [11, 10], [5, 10]] as const) tree(x, z);
    return [];
  });
  return {
    ...p,
    middle: { x: 8, z: 8 }, lit: [{ x: 8, z: 8, r: 8 }],
    things: [
      { kind: 'nets', x: 5.3, z: 7.5, n: 3 },
      { kind: 'nets', x: 4.9, z: 6.3, n: 2, look: 1, yaw: 0.12 },
      { kind: 'smokehouse', x: 7.6, z: 7.5, yaw: Math.PI },
      { kind: 'rack', x: 7.4, z: 6.3, n: 2, yaw: 0.1 },
      { kind: 'boat', x: 5.6, z: 5.1, yaw: 2.9, look: 1 },
      { kind: 'boat', x: 7.2, z: 4.9, yaw: 3.3, look: 5 },
      { kind: 'boat', x: 11.6, z: 5.9, yaw: 2.6, look: 2 },
      { kind: 'afloat', x: 11.6, z: 2.6, yaw: 0.2, look: 0 },
      { kind: 'goods', x: 9.4, z: 6.4, look: 1 },
      { kind: 'logs', x: 11.5, z: 7.5, yaw: Math.PI },
      { kind: 'lamp', x: 10.3, z: 1.3 },
      { kind: 'stack', x: 1.6, z: 9.5, look: 2 },
    ],
    gleams: [{ x: 10.3, z: 0.9, long: 2.6, wide: 0.32 }, { x: 8, z: 3, long: 1.6, wide: 0.9 }],
  };
}

/** The shepherd's island, 22 across: the white cottage on the brow under its red roof, the fold beside it, one wall over the down, and the flock on the near slope with the shepherd among them. */
export function shepherd(): NearPlace {
  const isle = soft(12, 12, 9.6, 8, 2.1);
  const p = makePlace('the shepherd’s island', 24, 0x5eed, (x, z) => (isle(x, z) <= 0 ? 0 : z < 8 ? 1 : z < 11 ? Math.min(2, steps(isle(x, z), 2, 0.12)) : steps(isle(x, z), 4, 0.13)), (b) => {
    const { house, path, tree, docks } = kit(b);
    house(8, 11, [5, 3], 2);
    house(9, 11, [5, 3], 1);
    attempt(() => b.garden(6, 11, 7, 11));
    path([8, 10], [8, 6]);
    let z = 7;
    while (z > 0 && b.ground(8, z) > 0) z--;
    docks(8, z - 1, 8, z);
    // The fold by the cottage, open to the north.
    each(12, 11, 15, 13, (x, zz) => {
      if (zz === 13) attempt(() => b.wallEdge(x, zz, 'S'));
      if (zz === 11 && x !== 13) attempt(() => b.wallEdge(x, zz, 'N'));
      if (x === 12) attempt(() => b.wallEdge(x, zz, 'W'));
      if (x === 15) attempt(() => b.wallEdge(x, zz, 'E'));
    });
    for (let x = 14; x <= 20; x++) attempt(() => b.wallEdge(x, 8, 'N'));
    for (const [x, zz] of [[5, 12], [6, 13], [7, 14], [10, 15], [18, 14], [17, 15], [16, 16], [8, 16], [11, 17], [13, 16]] as const) tree(x, zz);
    return [];
  });
  return {
    ...p,
    middle: { x: 12, z: 12 }, lit: [{ x: 12, z: 12, r: 12 }],
    things: [{ kind: 'hay', x: 10.6, z: 11.5 }, { kind: 'hay', x: 11.4, z: 12.5 }, { kind: 'boat', x: 6.5, z: 6.7, yaw: 2.8, look: 2 }, { kind: 'stack', x: 21.8, z: 7.2, look: 0 }],
    flock: [[11.5, 8.5], [12.8, 9.3], [14, 8.6], [15.3, 9.5], [16.5, 8.7], [13.5, 10.2], [12.4, 6.8], [14.6, 6.5], [16.2, 7], [11, 9.8], [13.5, 12.4], [14.4, 11.7], [17.5, 9.6]],
    shepherd: { x: 10.4, z: 8.6 },
    gleams: [{ x: 8.5, z: 3.2, long: 2, wide: 0.5 }],
  };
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
  return { ...p, middle: { x: 11, z: 12 }, lit: [{ x: 11, z: 12, r: 12 }], things: [{ kind: 'logs', x: 11.5, z: 6.4, yaw: Math.PI }, { kind: 'boat', x: 7.4, z: 5.4, yaw: 2.7, look: 4 }], gleams: [{ x: 11.5, z: 1.6, long: 2.2, wide: 0.45 }] };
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
  return { ...p, middle: { x: 10, z: 10 }, lit: [{ x: 10, z: 10, r: 11 }], things: [{ kind: 'boat', x: 7.6, z: 4.6, yaw: 2.7, look: 7 }] };
}

/** The reef and its little light, 16 across: low rock awash, one stack, the light and a landing for the keeper's boat. */
export function reef(): NearPlace {
  const rock = (x: number, z: number): number => {
    if (near(x, z, 8, 8, 0.9)) return 2;
    if (near(x, z, 8.3, 8.4, 2.1)) return 1;
    for (const [cx, cz, r, h] of [[12, 6, 1, 1], [3.5, 9, 0.8, 1], [5, 12, 0.5, 1], [11, 12, 0.5, 1], [4, 5, 0.5, 1]] as const) if (near(x, z, cx, cz, r)) return h;
    return 0;
  };
  const p = makePlace('the reef light', 16, 0x2eef, rock, (b) => {
    attempt(() => b.stack('lighthouse', 8, 8, { floors: 3 }));
    each(8, 4, 8, 6, (x, z) => void attempt(() => b.block('dock', x, 0, z)));
    return [];
  }, () => true);
  return {
    ...p,
    middle: { x: 8, z: 8 }, lit: [{ x: 8, z: 8, r: 9 }],
    things: [{ kind: 'stack', x: 12.6, z: 9.6, look: 2 }, { kind: 'stack', x: 2.6, z: 6.4, look: 1 }, { kind: 'afloat', x: 9.8, z: 4.8, yaw: 0.1, look: 6 }],
    gleams: [{ x: 8.5, z: 3.4, long: 3, wide: 0.45 }],
  };
}
