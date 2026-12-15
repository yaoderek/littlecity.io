// A ruin (World 07), 20 across: the broken walls of an old stone hall on a low island, an arch still standing, a
// row of fallen columns, and on a plinth at its heart the relic. E at the plinth: the relic's line and its gold, once.

import type { Place, PlaceMark } from '@/world/big/places';
import { attempt } from '../../wonders/kit';
import { broken, makePlace, oval, scatterTrees } from '../lib';

export const version = 1;
const A = 20;
const STONE = 1;

export function make(_variant: number, seed: number): Place {
  return makePlace('ruin', A, seed, oval(10, 10, 8, 7.5, 1, 2), (b, roll): PlaceMark[] => {
    const y = b.ground(10, 10);
    const stone = (x: number, h: number, z: number): boolean => attempt(() => b.block('marble', x, h, z, { color: STONE }));
    // The hall's walls, 7 by 7, gaps where they fell; the north wall two high.
    for (let i = 0; i < 7; i++) {
      const x = 7 + i, z = 7 + i;
      if (i !== 3) {
        stone(x, y, 7);
        stone(x, y + 1, 7);
      }
      if (i % 3 !== 1) stone(7, y, z);
      if (i % 2 === 0) stone(13, y, z);
      if (i < 2 || i > 4) stone(x, y, 13);
    }
    // The arch over the north door.
    stone(9, y + 1, 7);
    stone(11, y + 1, 7);
    attempt(() => b.block('arch', 10, y + 1, 7, { color: STONE }));
    // Bits of the walls broken.
    for (const [x, z] of [[7, 9], [13, 12], [12, 13], [8, 13]] as const) broken(b, x, y, z, 2);
    broken(b, 13, y + 1, 7, 1);
    // A row of fallen columns south of the hall, one still up.
    for (const x of [8, 10, 12]) attempt(() => b.block('pillar', x, b.ground(x, 15), 15));
    broken(b, 8, b.ground(8, 15), 15, 3);
    broken(b, 12, b.ground(12, 15), 15, 3);
    // The plinth at its heart.
    stone(10, y, 10);
    scatterTrees(b, roll, 0.2, (x, z) => x >= 6 && x <= 14 && z >= 6 && z <= 16);
    return [
      { kind: 'find', x: 10, y: y + 1, z: 10 },
      { kind: 'pier', x: 10, y: 0, z: 18 },
    ];
  });
}
