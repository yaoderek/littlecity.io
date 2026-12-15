// Red Harbour (World 08), the Red Sails' Waters' signature place, 40 across: the raiders' own market town. A low
// island of red rock bent round a walled harbour that opens to the south; brick houses with red roofs (the Tudor
// style, its walls the region's brick and peach) up both arms and along the north quay, market stalls on the quay,
// a boom of stone arches across the harbour's mouth with a gap in its middle, two friendly longships moored inside
// (drawn by ../guarded.show.ts at its `camp` marks on the water). E at the pier off the boom: the harbourmaster
// (src/life/lights/sea/acts/place.act.ts), shut to her till the Red Gate is hers, open after (WORLD-PLAN §8).

import type { Place, PlaceMark } from '@/world/big/places';
import { attempt, styledAt } from '../../wonders/kit';
import { makePlace, oval, scatterTrees, union } from '../lib';

export const version = 1;
const A = 40;
/** The harbour's water: between the arms, open to the south. */
const BASIN = { x0: 14, x1: 25, z0: 20 };
/** The boom's row, across the arms' tips. */
const BOOM_Z = 33;
const STONE = 6;

const basin = (x: number, z: number): boolean => x >= BASIN.x0 && x <= BASIN.x1 && z >= BASIN.z0;
const isle = union(oval(20, 17, 19, 18, 1, 3), oval(20, 9, 12, 6, 2, 4));

export function make(_variant: number, seed: number): Place {
  return makePlace(
    'Red Harbour',
    A,
    seed,
    (x, z) => (basin(x, z) ? 0 : isle(x, z)),
    (b, roll): PlaceMark[] => {
      const walls = [2, 6];
      // Houses: up the west arm, up the east arm, and a row behind the north quay.
      const homes: [number, number, number][] = [
        [11, 21, 2], [11, 24, 1], [11, 27, 2], [11, 30, 1], [8, 22, 1], [8, 26, 2], [8, 29, 1],
        [28, 21, 2], [28, 24, 1], [28, 27, 2], [28, 30, 1], [31, 22, 1], [31, 26, 2], [31, 29, 1],
        [15, 16, 2], [17, 16, 1], [19, 16, 2], [21, 16, 2], [23, 16, 1], [25, 16, 2],
        [14, 12, 1], [18, 12, 2], [22, 12, 1], [26, 12, 2], [10, 16, 1], [30, 16, 1],
      ];
      homes.forEach(([x, z, floors], i) => {
        const y = b.ground(x, z);
        if (y === 0) return;
        for (let f = 0; f < floors; f++) attempt(() => styledAt(b, x, y + f, z, 3, walls[i % walls.length]!));
      });
      // The harbour's walls: along both arms' quays and the north quay.
      for (let z = BASIN.z0; z < BOOM_Z; z++) {
        if (b.ground(BASIN.x0 - 1, z) > 0) attempt(() => b.wallEdge(BASIN.x0 - 1, z, 'E'));
        if (b.ground(BASIN.x1 + 1, z) > 0) attempt(() => b.wallEdge(BASIN.x1 + 1, z, 'W'));
      }
      // The quay before the market: a path along the north side, stalls on it.
      attempt(() => b.path([BASIN.x0, BASIN.z0 - 1], [BASIN.x1, BASIN.z0 - 1]));
      for (const x of [15, 18, 21, 24]) attempt(() => b.put('stall', x, BASIN.z0 - 2));
      // Paths up the arms.
      attempt(() => b.path([12, 19], [12, 31]));
      attempt(() => b.path([27, 19], [27, 31]));
      // The boom: stone arches across the mouth, a gap of two in its middle; a stone pier head at each end.
      for (let x = BASIN.x0; x <= BASIN.x1; x++) if (x !== 19 && x !== 20) attempt(() => b.block('arch', x, 0, BOOM_Z, { color: STONE }));
      for (const x of [BASIN.x0 - 1, BASIN.x1 + 1]) {
        const y = b.ground(x, BOOM_Z);
        attempt(() => b.block('tower', x, y, BOOM_Z, { color: STONE }));
      }
      // A landing stage inside the west quay.
      for (let z = 22; z <= 28; z++) attempt(() => b.block('dock', BASIN.x0, 0, z));
      // The pier off the boom, where the harbourmaster comes down.
      for (let z = BOOM_Z + 1; z <= BOOM_Z + 3; z++) attempt(() => b.block('dock', 18, 0, z));
      scatterTrees(b, roll, 0.35, (x, z) => (x >= 7 && x <= 32 && z >= 10) || z <= 3);
      return [
        { kind: 'pier', x: 18, y: 0, z: BOOM_Z + 4 },
        { kind: 'camp', x: 18, y: 0, z: 26 },
        { kind: 'camp', x: 22, y: 0, z: 29 },
      ];
    },
    (x, z, h) => h > 1 && (x * 5 + z * 3) % 7 < 3,
  );
}
