// A trading post (World 07), 22 across: one big house of two storeys, a row of stalls before it and a long pier.
// Its one thing: for gold, once, every place of its region marked on her map.

import type { Place, PlaceMark } from '@/world/big/places';
import { attempt, styledAt } from '../../wonders/kit';
import { makePlace, oval, scatterTrees } from '../lib';

export const version = 1;
const A = 22;

export function make(_variant: number, seed: number): Place {
  return makePlace('trading post', A, seed, oval(11, 9, 7.5, 6.5, 1, 3), (b, roll): PlaceMark[] => {
    for (const [x, z] of [[10, 6], [11, 6], [10, 7], [11, 7]] as const) {
      const y = b.ground(10, 6);
      for (let f = 0; f < 2; f++) attempt(() => styledAt(b, x, y + f, z, 1, 5));
    }
    for (const x of [8, 10, 12, 14]) attempt(() => b.put('stall', x, 11));
    let z0 = 12;
    while (b.ground(11, z0) > 0) z0++;
    for (let z = z0; z < Math.min(A - 1, z0 + 5); z++) attempt(() => b.block('dock', 11, 0, z));
    attempt(() => b.path([11, 8], [11, z0 - 1]));
    scatterTrees(b, roll, 0.25, (x, z) => z >= 5 && z <= 12 && x >= 7 && x <= 15);
    return [
      { kind: 'pier', x: 11, y: 0, z: Math.min(A - 1, z0 + 5) },
      { kind: 'door', x: 11, y: b.ground(11, 8), z: 8 },
    ];
  });
}
