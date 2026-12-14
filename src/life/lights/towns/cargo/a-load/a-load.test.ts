// A load, a trader's cargo: the same good, producer and gold as the trader's second deal before the slot
// (towns.ts drawDeals), for her want or not, with sellers or none (a load of fish by hand).
import { describe, expect, test } from 'vitest';
import type { Good } from '@/empire/lights-api';
import { drawDeals, type Seller } from '@/empire/lights/neighbours/towns';
import aLoad from './a-load.rules';

const price = (n: number) => 6 * n;
const SELLERS: Seller[][] = [
  [],
  [{ key: 'a', kind: 'orchard', rate: 0.2, staffed: true }],
  [
    { key: 'a', kind: 'orchard', rate: 0.2, staffed: true },
    { key: 'b', kind: 'pier', rate: 0.35, staffed: true },
    { key: 'c', kind: 'bakery', rate: 0.5, staffed: false },
  ],
];

describe('a load', () => {
  test('what she takes and pays is as before, for many towns, calls, wants and sellers', () => {
    for (const sellers of SELLERS)
      for (const wants of ['apples', 'fish', 'honey'] as Good[])
        for (let seed = 1; seed < 20; seed++)
          for (let call = 0; call < 8; call++)
            expect(aLoad.cargo.deal({ seed, call, wants, sellers, blockPrice: price })).toEqual(drawDeals(seed, call, wants, sellers, price)[1]);
  });
});
