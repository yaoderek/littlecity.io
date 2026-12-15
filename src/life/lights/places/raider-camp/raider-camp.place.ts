// A raider camp (World 08), 16 across: a low sandy island of the Red Sails' raiders, four tents (stall pieces) round
// a bonfire, three longships drawn up on the strand and their stash in a chest (the fire, the hulls and the chest
// drawn by ../guarded.show.ts). Two longships put out when she comes near; when both are sunk the stash floats out,
// the camp stays empty and the tents fall (../guarded.rules.ts).
//
// Marks: `camp` the fire, then the three hulls on the sand; `find` the stash; `pier` the water off the strand.

import type { Place, PlaceMark } from '@/world/big/places';
import { attempt } from '../../wonders/kit';
import { makePlace, oval, scatterTrees, union } from '../lib';

export const version = 1;
const A = 16;

export function make(_variant: number, seed: number): Place {
  return makePlace(
    'raider camp',
    A,
    seed,
    union(oval(8, 6.5, 7, 5.5, 1, 2), oval(8, 10, 6.5, 4, 1, 1)),
    (b, roll): PlaceMark[] => {
      const tents: [number, number][] = [[5, 4], [11, 4], [4, 7], [12, 7]];
      for (const [x, z] of tents) attempt(() => b.block('stall', x, b.ground(x, z), z));
      // The strand: the hulls lie along it, bows up the sand.
      let sz = 9;
      while (sz < A - 1 && b.ground(8, sz + 1) > 0) sz++;
      scatterTrees(b, roll, 0.25, (x, z) => z >= 3 && z <= 9 && x >= 3 && x <= 13);
      return [
        { kind: 'camp', x: 8, y: b.ground(8, 6), z: 6 },
        { kind: 'camp', x: 5, y: b.ground(5, sz), z: sz },
        { kind: 'camp', x: 8, y: b.ground(8, sz), z: sz },
        { kind: 'camp', x: 11, y: b.ground(11, sz), z: sz },
        { kind: 'find', x: 8, y: b.ground(8, 3), z: 3 },
        { kind: 'pier', x: 8, y: 0, z: Math.min(A - 1, sz + 2) },
      ];
    },
  );
}
