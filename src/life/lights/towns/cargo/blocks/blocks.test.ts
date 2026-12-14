// Blocks, a trader's cargo: the same lot and price as the trader's first deal before the slot (towns.ts
// drawDeals), call after call; installed, it is what her trader brings first.
import { describe, expect, test } from 'vitest';
import { cargoOf } from '@/empire/lights/neighbours/slots';
import { drawDeals } from '@/empire/lights/neighbours/towns';
import type { Ctx } from '@/empire/lights/shared/context';
import blocks from './blocks.rules';
import aLoad from '../a-load/a-load.rules';

const price = (n: number) => 6 * n;

describe('blocks', () => {
  test('her lot and its price are as before, for many towns and calls', () => {
    for (let seed = 1; seed < 40; seed++)
      for (let call = 0; call < 12; call++)
        expect(blocks.cargo.deal({ seed, call, wants: 'apples', sellers: [], blockPrice: price })).toEqual(drawDeals(seed, call, 'apples', [], price)[0]);
  });

  test('installed, it comes before what she takes away', () => {
    const ctx = {} as Ctx;
    for (const r of [aLoad, blocks]) r.install({ ctx, bag: {}, seed: 1 });
    expect(cargoOf(ctx).map((c) => c.name)).toEqual(['blocks', 'a-load']);
  });
});
