// Haverstock (World 21): the first town she meets, composed to be seen from the water. Owner: World.
//
// Seen from the north, where she comes from: a stone quay with a pier; along it a row of tall narrow houses, gable by
// gable; one street up between them to the square and its church, whose spire is the highest thing in the town; smaller
// houses on two terraces behind the row; the mill in its wheat on the east shoulder; the lighthouse on its rock at the
// west end of the quay with its keeper's cottage; at the east end a footbridge to the old chapel on a rock of its own; gardens and an orchard down the back.
//
// Its colours, and no others: walls of cream, yellow, peach and pink with a little mint, every roof red but the
// church's, which is slate blue.

import type { TownBuilder } from '@/scenario/builder';
import type { NearPlace, NearThing } from '@/world/big/near-places';
import { attempt, each, styledAt } from '../../wonders/kit';
import { makePlace } from '../../places/lib';

const A = 36;
/** The town's middle: everything of it but the chapel's rock stands within 11.5 of here (src/world/big/towns.ts TOWN_REACH). */
const M = { x: 14, z: 14 };

/** Wall colours, each with the style that puts a red roof on it (src/style/houses.ts). */
const CREAM = [5, 3], YELLOW = [0, 6], PEACH = [6, 6], PINK = [2, 3], MINT = [3, 5];
const STONE = 3;

const STREET = 14;
/** The chapel's rock: its middle, and the footbridge to it from the harbour street. (Set back from the quay's line: a ship tied along the quay with others outside her goes out past it.) */
const CHAPEL = { x: 29, z: 11 }, BRIDGE = { x0: 23, x1: 25, z: 10 };

function height(x: number, z: number): number {
  // The lighthouse's rock, at the quay's west end.
  const rock = Math.hypot(x - 5, z - 7.4);
  if (rock < 1.3) return 2;
  if (rock < 2.4) return 1;
  // The chapel's rock: a low green top over a skirt of stone.
  const c = Math.hypot((x - CHAPEL.x) / 1.15, z - CHAPEL.z) + 0.25 * Math.sin(Math.atan2(z - CHAPEL.z, x - CHAPEL.x) * 4 + 0.7);
  if (x >= BRIDGE.x0 && x <= BRIDGE.x1 && z >= 6 && z <= 12) return 0;
  if (c < 3.3 && x > BRIDGE.x1) return z === BRIDGE.z && x < 28 ? x - 25 > 2 ? 2 : 1 : c < 2.2 ? 2 : 1;
  // The island: straight along the quay, round behind.
  const a = Math.atan2(z - 15, x - 14);
  const d = Math.hypot((x - 14) / 10.6, (z - 14.5) / 10.4) + 0.035 * Math.sin(a * 5 + 1) + 0.025 * Math.sin(a * 9);
  if (z < 9 || d > 1) return 0;
  // The street climbs a step a column.
  if (x === STREET && z <= 13) return z - 8;
  if (z <= 10) return 1;
  // Two terraces behind the front row, the hill behind them, falling to the shore all round.
  const fall = Math.round((1 - d) * 13);
  const hill = z <= 12 ? 3 : 5;
  const mill = Math.hypot(x - 21, z - 16) < 1.6 ? 5 : 0;
  return Math.max(1, Math.min(Math.max(hill, mill), z <= 12 ? Math.max(fall, 2) : fall));
}

/** The quay's lamps, by its edge and at the pier's end. */
const LAMPS: readonly (readonly [number, number])[] = [[8.3, 7.25], [11.3, 7.2], [14.3, 7.2], [17.2, 7.2], [15.25, 4.2], [20.7, 7.9]];
/** On the quay: its crane at the west end, the catch drying, nets hung to mend; hay by the mill; boats on the strand. */
const THINGS: readonly NearThing[] = [
  { kind: 'crane', x: 9.6, z: 7.75, yaw: Math.PI },
  { kind: 'rack', x: 14.6, z: 8.45, n: 2 },
  { kind: 'nets', x: 12.6, z: 7.75, n: 1, look: 1 },
  { kind: 'goods', x: 11.5, z: 7.7, look: 0 },
  { kind: 'goods', x: 16.5, z: 8.4, look: 1 },
  { kind: 'goods', x: 19.4, z: 8.3, look: 2 },
  { kind: 'hay', x: 22.5, z: 18.5 },
  { kind: 'hay', x: 21.5, z: 19.5 },
  { kind: 'afloat', x: 22.6, z: 7.4, yaw: 1.9, look: 3 },
  { kind: 'afloat', x: 24.5, z: 12.4, yaw: 0.5, look: 5 },
  { kind: 'stack', x: 1.8, z: 6.6, look: 1 },
  ...LAMPS.map(([x, z]) => ({ kind: 'lamp' as const, x, z })),
];
/** Their light on the water, and the front row's lit windows', softer and broad. */
const GLEAMS = [
  ...LAMPS.map(([x, z]) => ({ x, z: Math.min(z, 7) - 0.35, long: 4.4, wide: 0.36 })),
  { x: 10, z: 6.5, long: 1.8, wide: 1.1 },
  { x: 15.6, z: 6.5, long: 1.8, wide: 1.1 },
  { x: 5, z: 4.6, long: 2.6, wide: 0.4 },
  { x: 29, z: 7.2, long: 2, wide: 0.4 },
];

export function haverstock(): NearPlace {
  const p = makePlace(
    'Haverstock', A, 0x4a7e5, height,
    (b, roll) => {
      const house = (x: number, z: number, [color, style]: number[], floors: number): void => {
        const y = b.ground(x, z);
        for (let f = 0; f < floors; f++) attempt(() => styledAt(b, x, y + f, z, style!, color!));
      };
      const path = (x0: number, z0: number, x1 = x0, z1 = z0): void => each(x0, z0, x1, z1, (x, z) => void attempt(() => b.path(x, z)));

      // The church first (what touches it is not taken for it): nave, and the spire at the square's corner.
      each(13, 17, 14, 19, (x, z) => {
        const y = b.ground(x, z);
        for (let f = 0; f < 2; f++) attempt(() => styledAt(b, x, y + f, z, 1, 5));
      });
      attempt(() => b.tower(15, 17, { floors: 6, color: 5 }));

      // The quay, of stone, and the pier off it before the street (open water of eight columns and more on either hand: ships lie on both sides and get away).
      each(8, 7, 20, 8, (x, z) => void attempt(() => b.block('marble', x, 0, z, { color: STONE })));
      each(15, 4, 16, 6, (x, z) => void attempt(() => b.block('dock', x, 0, z)));
      attempt(() => b.block('dock', 15, 0, 3));

      // The front: tall and narrow, side by side, no two alike beside each other.
      const front: [number, number[], number][] = [
        [7, MINT, 2], [8, CREAM, 3], [9, PINK, 3], [10, YELLOW, 4], [11, CREAM, 3], [12, PEACH, 3], [13, YELLOW, 3],
        [15, PINK, 3], [16, CREAM, 4], [17, YELLOW, 3], [18, PEACH, 3], [19, MINT, 3], [20, CREAM, 3], [21, PINK, 2],
      ];
      for (const [x, wall, floors] of front) house(x, 10, wall, floors);

      // The harbour street, the lanes behind the rows, the street up, the square.
      path(6, 9, 22, 9);
      path(7, 11, 21, 11);
      path(STREET, 10, STREET, 13);
      path(7, 14, 12, 14);
      path(16, 14, 20, 14);
      each(13, 14, 15, 16, (x, z) => void attempt(() => b.plaza(x, z)));
      attempt(() => b.put('fountain', 14, 15));

      // The second row, on the first lane; the third, on the lane by the square; the last, up behind the church.
      type Home = [number, number, number[], number];
      const homes: Home[] = [
        [6, 12, PINK, 1], [7, 12, YELLOW, 2], [8, 12, CREAM, 2], [9, 12, PEACH, 2], [11, 12, PINK, 2], [12, 12, YELLOW, 3], [13, 12, CREAM, 2],
        [15, 12, YELLOW, 2], [16, 12, PEACH, 3], [17, 12, CREAM, 2], [19, 12, PINK, 2], [20, 12, YELLOW, 2], [21, 12, CREAM, 1],
        [12, 15, PEACH, 2], [11, 15, CREAM, 2], [9, 15, YELLOW, 2], [8, 15, PINK, 1], [16, 15, CREAM, 2], [17, 15, PEACH, 2], [18, 15, YELLOW, 1],
        [11, 18, PINK, 1], [9, 18, PEACH, 1], [17, 18, CREAM, 1], [19, 19, YELLOW, 1], [12, 21, CREAM, 1], [16, 21, PINK, 1],
      ];
      for (const [x, z, wall, floors] of homes) house(x, z, wall, floors);

      // The mill, and its wheat below it.
      attempt(() => b.stack('windmill', 21, 16, { floors: 2 }));

      // The old chapel on its rock, over the footbridge.
      for (let x = BRIDGE.x0; x <= BRIDGE.x1; x++) attempt(() => b.block('arch', x, 0, BRIDGE.z, { color: STONE }));
      path(22, BRIDGE.z);
      path(26, BRIDGE.z, 28, BRIDGE.z);
      for (const x of [29, 30]) attempt(() => styledAt(b, x, b.ground(x, BRIDGE.z), BRIDGE.z, 1, 5));
      attempt(() => b.tower(31, BRIDGE.z, { floors: 3, color: 5 }));
      for (const [x, z] of [[29, 9], [31, 12], [28, 12]] as const) attempt(() => b.put('tree', x, z));

      // The light on its rock, its keeper's cottage.
      attempt(() => b.stack('lighthouse', 5, 7, { floors: 4 }));
      house(6, 7, CREAM, 1);

      // Market on the quay.
      for (const x of [10, 12]) attempt(() => b.put('stall', x, 8));

      green(b, roll);
      return [];
    },
    (x, z, h) => h > 0 && Math.hypot(x - 5, z - 7.4) < 2.4,
  );
  return { ...p, middle: M, banner: { x: 20, y: 1, z: 7 }, lamp: { x: 5.5, y: 4.5, z: 7.5 }, lit: [{ x: 28.5, z: 11, r: 7 }], things: THINGS, gleams: GLEAMS, glow: { x: 14, y: 3.4, z: 6.5, reach: 15 } };
}

/** Trees on the lanes and the flanks; gardens behind the houses, an orchard, trees down the back. */
function green(b: TownBuilder, roll: () => number): void {
  each(8, 16, 10, 17, (x, z) => void attempt(() => b.garden(x, z)));
  for (const [x, z] of [[10, 12], [18, 12], [22, 13], [23, 13], [23, 15], [5, 13], [4, 15], [5, 16], [7, 16], [19, 16], [22, 11], [6, 11], [4, 12]] as const) attempt(() => b.put('tree', x, z));
  for (let z = 19; z < 25; z++) for (let x = 5; x < 24; x++) if (b.ground(x, z) >= 2 && !b.world.floors.has(b.cell(x, b.ground(x, z), z)) && !b.world.blocks.has(b.cell(x, b.ground(x, z), z)) && roll() < 0.3) attempt(() => b.put('tree', x, z));
}
