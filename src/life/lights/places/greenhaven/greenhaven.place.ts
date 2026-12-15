// Greenhaven (World 07), the Greenwood's signature place, 40 across: a river town. A wooded island, a river running
// up from its south mouth into its middle; half-timbered houses down both banks with paths before them, a plank
// bridge across, a windmill on the east rise, rafts tied at the mouth, pines on the high ground to the north. E at
// the mouth's quay: the Greenhaven welcome, once (WORLD-PLAN §8).

import type { Place, PlaceMark } from '@/world/big/places';
import { attempt, styledAt } from '../../wonders/kit';
import { makePlace, oval, scatterTrees, union } from '../lib';

export const version = 1;
const A = 40;

const river = (x: number, z: number): boolean => x >= 19 && x <= 21 && z >= 15;
const isle = union(oval(20, 20, 18, 17, 1, 3), oval(20, 9, 13, 7, 2, 6), oval(31, 12, 5, 5, 2, 5));

export function make(_variant: number, seed: number): Place {
  return makePlace('Greenhaven', A, seed, (x, z) => (river(x, z) ? 0 : isle(x, z)), (b, roll): PlaceMark[] => {
    const walls = [6, 5, 0, 2];
    const homes: [number, number, number][] = [
      // West bank, facing the river.
      [17, 17, 2], [17, 20, 1], [17, 24, 2], [17, 27, 1], [17, 30, 1], [14, 19, 1], [14, 26, 2],
      // East bank.
      [23, 17, 1], [23, 20, 2], [23, 24, 1], [23, 28, 2], [23, 31, 1], [26, 21, 1], [26, 27, 1],
    ];
    homes.forEach(([x, z, floors], i) => {
      const y = b.ground(x, z);
      if (y === 0) return;
      for (let f = 0; f < floors; f++) attempt(() => styledAt(b, x, y + f, z, 3, walls[i % walls.length]!));
    });
    // The two bank paths and the bridge between them.
    attempt(() => b.path([18, 16], [18, 32]));
    attempt(() => b.path([22, 16], [22, 32]));
    for (let x = 19; x <= 21; x++) attempt(() => b.block('dock', x, 0, 22));
    // The windmill on the east rise, a fountain at the river's head.
    attempt(() => b.put('windmill', 31, 12));
    attempt(() => b.put('windmill', 31, 12));
    attempt(() => b.put('fountain', 20, 13));
    // Rafts at the mouth.
    let mouth = 30;
    while (b.ground(18, mouth) > 0) mouth++;
    for (const [x, dz] of [[19, 0], [21, 0], [19, 1], [21, 1]] as const) attempt(() => b.block('dock', x, 0, mouth - 2 + dz));
    attempt(() => b.put('stall', 18, 33));
    attempt(() => b.put('stall', 22, 33));
    scatterTrees(b, roll, 0.3, (x, z) => (x >= 12 && x <= 28 && z >= 14) || (x >= 29 && x <= 33 && z >= 10 && z <= 14));
    return [
      { kind: 'pier', x: 20, y: 0, z: mouth + 1 },
      { kind: 'door', x: 18, y: b.ground(18, mouth - 1), z: mouth - 1 },
    ];
  });
}
