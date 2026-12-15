// A lone house (World 07), 10 across: a hermit's cottage, a garden and a tree on a small island. Its one thing:
// E at the door, the hermit names the nearest find she has not taken, and it is marked on her map.

import type { Place, PlaceMark } from '@/world/big/places';
import { attempt, styledAt } from '../../wonders/kit';
import { makePlace, oval } from '../lib';

export const version = 1;
const A = 10;

export function make(_variant: number, seed: number): Place {
  return makePlace('lone house', A, seed, oval(5, 4.5, 3.9, 3.6, 1, 2), (b): PlaceMark[] => {
    const y = b.ground(5, 4);
    attempt(() => styledAt(b, 5, y, 4, 2, 6));
    attempt(() => b.garden(4, 6, 6, 6));
    attempt(() => b.put('tree', 3, 3));
    return [
      { kind: 'door', x: 5, y, z: 5 },
      { kind: 'pier', x: 5, y: 0, z: 9 },
    ];
  });
}
