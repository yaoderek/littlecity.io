// Penmarsh (World 21, part 2): the second town, all that Haverstock is not. Owner: World.
//
// Low, white and broad where the first is tall and close: a harbour INSIDE the town, its mouth between two heads, the
// town's gun on one and the harbour's great light on the other; round the basin long low houses under blue roofs, their
// boats before the doors; at its head the market hall on its arcade, the clock over it; behind it one row of thatched
// cottages, and then nothing but wheat, up to three windmills on the ridge, the highest things in it.
//
// Its colours, and no others: every wall white, roofs blue by the water and straw behind, and the hill all gold.

import type { TownBuilder } from '@/scenario/builder';
import type { NearPlace, NearThing } from '@/world/big/near-places';
import { makePlace } from '../../places/lib';
import { attempt, each, styledAt } from '../../wonders/kit';

const A = 32;
/** The town's middle: all of it stands within 11.5 of here (src/world/big/towns.ts TOWN_REACH). */
const M = { x: 15, z: 13 };

/** A wall's colour and the style over it (src/style/houses.ts): white under blue tiles, white under straw. */
const BLUE = [5, 1], STRAW = [5, 2];
const STONE = 5;

/** The basin, and its mouth between the two heads. */
const BASIN = { x0: 11, x1: 19, z0: 7, z1: 9 }, MOUTH = { x0: 13, x1: 17 };
/** The mills on the ridge, and the lane that climbs to them through the wheat. */
const MILLS = [[8, 19], [15, 20], [22, 19]] as const, LANE = 15;
/** The left-hand head, kept for the harbour light: stone all round it. */
const MOLE = { x: 20, z: 5 };

function height(x: number, z: number): number {
  if (z <= 6 && x >= MOUTH.x0 && x <= MOUTH.x1) return 0;
  if (x >= BASIN.x0 && x <= BASIN.x1 && z >= BASIN.z0 && z <= BASIN.z1) return 0;
  // The two heads: the light's, round; the pier's, straight. (Both of stone.)
  if (z < 5) return Math.hypot(x - MOLE.x, z - MOLE.z) < 2.3 ? 1 : 0;
  if (z <= 6) return Math.abs(x - M.x) <= 7 ? 1 : 0;
  const a = Math.atan2(z - 13, x - 15), d = Math.hypot((x - 15) / 10.6, (z - 13.5) / 10.3) + 0.03 * Math.sin(a * 5 + 2.2) + 0.02 * Math.sin(a * 9 + 1);
  if (d > 1) return 0;
  if (z <= 12) return 1;
  // One step for the cottages, one for the wheat, all of it level (the game grows wheat on one level, by a mill), and the ridge.
  const most = z <= 14 ? 2 : z <= 18 ? 3 : 4;
  return Math.min(most, d > 0.96 ? 1 : d > 0.9 ? 2 : 4);
}

const LAMPS: readonly (readonly [number, number])[] = [[12.7, 6.7], [18.3, 6.7], [11.3, 10.2], [15.5, 10.2], [19.7, 10.2], [10.2, 3.25]];
const THINGS: readonly NearThing[] = [
  // The boats lie inside, before the doors.
  { kind: 'afloat', x: 12.2, z: 8.6, yaw: 0.2, look: 0 },
  { kind: 'afloat', x: 13.8, z: 9.2, yaw: 1.5, look: 3 },
  { kind: 'afloat', x: 18.7, z: 8.2, yaw: 3, look: 5 },
  { kind: 'afloat', x: 17.2, z: 9.2, yaw: 1.7, look: 2 },
  { kind: 'goods', x: 9.5, z: 5.6, look: 0 },
  { kind: 'goods', x: 13.4, z: 10.6, look: 1 },
  { kind: 'crane', x: 20.4, z: 10.5, yaw: -Math.PI / 2 },
  { kind: 'hay', x: 10.5, z: 19.5 },
  { kind: 'hay', x: 12.5, z: 19.6 },
  { kind: 'hay', x: 18.5, z: 19.5 },
  { kind: 'hay', x: 14.4, z: 15.5 },
  ...LAMPS.map(([x, z]) => ({ kind: 'lamp' as const, x, z })),
];

export function penmarsh(): NearPlace {
  const p = makePlace('Penmarsh', A, 0x9e2a, height, (b, roll) => {
    const house = (x: number, z: number, [color, style]: readonly number[], floors: number): void => {
      const y = b.ground(x, z);
      for (let f = 0; f < floors; f++) attempt(() => styledAt(b, x, y + f, z, style!, color!));
    };
    const row = (x0: number, x1: number, z: number, look: readonly number[], floors = 1): void => {
      for (let x = x0; x <= x1; x++) house(x, z, look, floors);
    };
    const path = (x0: number, z0: number, x1 = x0, z1 = z0): void => each(x0, z0, x1, z1, (x, z) => void attempt(() => b.path(x, z)));

    // The market hall at the basin's head: an arcade, a long room over it, the clock tower in the middle.
    for (let x = 12; x <= 18; x++) {
      if (x === 15) continue;
      attempt(() => b.block('arch', x, 1, 12, { color: STONE }));
      attempt(() => styledAt(b, x, 2, 12, BLUE[1]!, BLUE[0]!));
    }
    attempt(() => b.tower(15, 12, { floors: 5, color: 5 }));

    // The pier, off the right-hand head.
    attempt(() => b.block('dock', 9, 0, 4));
    attempt(() => b.block('dock', 10, 0, 4));
    attempt(() => b.block('dock', 10, 0, 3));

    // The quays, all the way round the basin.
    path(8, 6, 12, 6);
    path(18, 6, 22, 6);
    path(10, 7, 10, 11);
    path(20, 7, 20, 11);
    each(11, 10, 19, 11, (x, z) => void attempt(() => b.plaza(x, z)));
    // The rows on them: low, long, doors to the water.
    for (const x of [8, 9]) for (const z of [8, 9]) if (x === 9 || z === 9) house(x, z, BLUE, x === 9 ? 2 : 1);
    house(9, 11, BLUE, 1);
    house(8, 11, BLUE, 2);
    for (const x of [21, 22]) for (const z of [8, 9]) if (x === 21 || z === 9) house(x, z, BLUE, x === 21 ? 2 : 1);
    house(21, 11, BLUE, 2);
    house(22, 11, BLUE, 1);
    house(6, 10, STRAW, 1);
    house(24, 10, STRAW, 1);
    for (const [x, z] of [[13, 11], [17, 11]] as const) attempt(() => b.put('stall', x, z));

    // Behind the hall: one lane, a row of thatched cottages on it, gardens between them.
    path(6, 13, 24, 13);
    for (const [x0, x1] of [[6, 7], [9, 10], [12, 13], [17, 18], [20, 21], [23, 24]] as const) row(x0, x1, 14, STRAW);
    for (const x of [8, 11, 14, 16, 19, 22]) attempt(() => b.garden(x, 14));
    // The lane up through the wheat to the ridge, and along it to each mill.
    path(LANE, 14, LANE, 19);
    path(9, 19, 21, 19);
    for (const [x, z] of MILLS) attempt(() => b.stack('windmill', x, z, { floors: 2 }));
    // The wheat: two great fields, one each side of the lane (a garden by a mill grows it).
    for (let z = 15; z <= 18; z++) for (let x = 4; x <= 26; x++) if (x !== LANE && b.ground(x, z) === 3) attempt(() => b.garden(x, z));
    trees(b, roll);
    return [];
  }, (_x, z, h) => h > 0 && z <= 6);
  return { ...p, middle: M, banner: { x: 11, y: 1, z: 5 }, lamp: { x: 15.5, y: 4.3, z: 12.5 }, mole: MOLE, lit: [{ x: 20.5, z: 5.5, r: 4 }], things: THINGS, glow: { x: 15.5, y: 2.6, z: 9.5, reach: 14 },
    gleams: [
      ...LAMPS.map(([x, z]) => ({ x, z: z > 8 ? 9.7 : Math.min(z, 5) - 0.35, long: z > 8 ? 2.2 : 3, wide: 0.34 })),
      { x: 20.5, z: 2.4, long: 2.6, wide: 0.45 }, { x: 15.5, z: 9.6, long: 2.4, wide: 1.6 },
    ] };
}

function trees(b: TownBuilder, roll: () => number): void {
  for (const [x, z] of [[7, 12], [10, 12], [20, 12], [23, 12]] as const) attempt(() => b.put('tree', x, z));
  for (let z = 19; z <= 24; z++) for (let x = 4; x <= 26; x++) {
    const y = b.ground(x, z);
    if (y > 1 && !b.world.blocks.has(b.cell(x, y, z)) && !b.world.floors.has(b.cell(x, y, z)) && roll() < 0.3) attempt(() => b.put('tree', x, z));
  }
}
