// Haverstock (World 21): the first town she meets, composed to be seen from the water. Owner: World.
//
// Seen from the north, where she comes from: a stone quay with a pier; along it a row of tall narrow houses, gable by
// gable; one street up between them to the square and its church, whose spire is the highest thing in the town; smaller
// houses on two terraces behind the row; the mill in its wheat on the east shoulder; the lighthouse on its rock at the
// west end of the quay with its keeper's cottage; gardens and an orchard down the back to a beach.
//
// Its colours, and no others: walls of cream, yellow, peach and pink with a little mint, every roof red but the
// church's, which is slate blue.

import type { TownBuilder } from '@/scenario/builder';
import type { NearPlace } from '@/world/big/near-places';
import { attempt, each, styledAt } from '../../wonders/kit';
import { makePlace } from '../../places/lib';

const A = 28;
/** The town's middle: everything of it stands within 11.5 of here (src/world/big/towns.ts TOWN_REACH). */
const M = { x: 14, z: 14 };

/** Wall colours, each with the style that puts a red roof on it (src/style/houses.ts). */
const CREAM = [5, 3], YELLOW = [0, 6], PEACH = [6, 6], PINK = [2, 3], MINT = [3, 5];
const STONE = 3;

const STREET = 14;

function height(x: number, z: number): number {
  // The lighthouse's rock, at the quay's west end.
  const rock = Math.hypot(x - 5, z - 7.4);
  if (rock < 1.5) return 3;
  if (rock < 2.3) return 1 + ((x + z) % 2);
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
  const mill = Math.hypot(x - 20.5, z - 16) < 2.4 ? 6 : 0;
  return Math.max(1, Math.min(Math.max(hill, mill), z <= 12 ? Math.max(fall, 2) : fall));
}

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

      // The quay, of stone, and the pier off it.
      each(8, 7, 20, 8, (x, z) => void attempt(() => b.block('marble', x, 0, z, { color: STONE })));
      each(18, 4, 19, 6, (x, z) => void attempt(() => b.block('dock', x, 0, z)));
      attempt(() => b.block('dock', 18, 0, 3));

      // The front: tall and narrow, side by side, no two alike beside each other.
      const front: [number, number[], number][] = [
        [7, MINT, 2], [8, CREAM, 3], [9, PINK, 3], [10, YELLOW, 4], [11, CREAM, 3], [12, PEACH, 3], [13, YELLOW, 3],
        [15, PINK, 3], [16, CREAM, 4], [17, YELLOW, 3], [18, PEACH, 3], [19, MINT, 3], [20, CREAM, 3], [21, PINK, 2],
      ];
      for (const [x, wall, floors] of front) house(x, 10, wall, floors);

      // The harbour street, the lane behind the row, the street up, the square.
      path(6, 9, 22, 9);
      path(8, 11, 20, 11);
      path(STREET, 10, STREET, 13);
      each(13, 14, 15, 16, (x, z) => void attempt(() => b.plaza(x, z)));
      attempt(() => b.put('fountain', 14, 15));

      // The second row, on the lane; the houses round the square.
      for (const [x, wall, floors] of [[8, PEACH, 1], [9, PEACH, 1], [11, YELLOW, 2], [12, CREAM, 2], [16, PEACH, 2], [18, CREAM, 2], [19, YELLOW, 1]] as [number, number[], number][]) house(x, 12, wall, floors);
      for (const [x, z, wall, floors] of [[12, 14, PINK, 2], [11, 15, CREAM, 1], [11, 16, CREAM, 1], [16, 14, YELLOW, 2], [16, 15, MINT, 2], [9, 14, YELLOW, 1], [8, 16, PINK, 1], [17, 18, PEACH, 1], [10, 18, MINT, 1]] as [number, number, number[], number][]) house(x, z, wall, floors);

      // The mill in its wheat.
      attempt(() => b.stack('windmill', 21, 15, { floors: 2 }));
      each(19, 16, 22, 18, (x, z) => void attempt(() => b.garden(x, z)));

      // The light on its rock, its keeper's cottage.
      attempt(() => b.stack('lighthouse', 5, 7, { floors: 4 }));
      house(6, 7, CREAM, 1);

      // Market on the quay.
      for (const x of [10, 12]) attempt(() => b.put('stall', x, 8));

      green(b, roll);
      return [];
    },
    (x, z, h) => (Math.hypot(x - 5, z - 7.4) < 2.3 && h > 0),
  );
  return { ...p, middle: M };
}

/** Gardens behind the houses, an orchard, trees down the back. */
function green(b: TownBuilder, roll: () => number): void {
  each(9, 15, 9, 17, (x, z) => void attempt(() => b.garden(x, z)));
  for (let z = 19; z < 25; z++) for (let x = 5; x < 24; x++) if (b.ground(x, z) >= 2 && !b.world.blocks.has(b.cell(x, b.ground(x, z), z)) && roll() < 0.3) attempt(() => b.put('tree', x, z));
}
