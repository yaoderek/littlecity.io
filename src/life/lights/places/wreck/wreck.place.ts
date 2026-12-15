// A wreck on a reef (World 07), 12 across: a broken hull of planks (dock pieces) half sunk on two rocks, her mast
// down across it. Its one thing: E alongside, her salvage (blocks), once.

import type { Place, PlaceMark } from '@/world/big/places';
import { attempt } from '../../wonders/kit';
import { broken, makePlace } from '../lib';

export const version = 1;
const A = 12;

export function make(_variant: number, seed: number): Place {
  const reef = (x: number, z: number): boolean => (x >= 3 && x <= 4 && z >= 8 && z <= 9) || (x === 9 && z === 3);
  return makePlace(
    'wreck',
    A,
    seed,
    (x, z) => (reef(x, z) ? 1 : 0),
    (b): PlaceMark[] => {
      const hull: [number, number][] = [[2, 6], [9, 6]];
      for (let x = 3; x <= 8; x++) hull.push([x, 5], [x, 7]);
      for (const [x, z] of hull) attempt(() => b.block('dock', x, 0, z));
      // The stern half gone under, the bow broken.
      for (const [x, z] of [[7, 5], [8, 7], [9, 6]] as const) broken(b, x, 0, z, 2);
      for (let x = 4; x <= 7; x++) attempt(() => b.fenceEdge(x, 5, 'S', 'fence', 1));
      return [{ kind: 'find', x: 5, y: 0, z: 6 }];
    },
    (_x, _z, h) => h > 0,
  );
}
