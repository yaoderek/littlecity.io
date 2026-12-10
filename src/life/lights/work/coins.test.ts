// Coins say what sold (coins.ts): the good's picture over a seller fed by a chain, grey pencil below its
// full share, 1.3 times for a chain, twice for a seller while the market is on; and the return's shower
// roof by roof, the biggest first, over five seconds.

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import type { ChainLink, Producer } from '@/empire/lights-api';
import { CHAIN_COIN, coinLook, MARKET_COIN, returnShower } from './coins';

const at = (x: number): number => key(x, 1, 10);
const prod = (kind: Producer['kind'], x: number): Producer => ({ key: `${kind}@${x}`, kind, at: at(x), rate: 0.3, staffed: true, worker: at(1) });
const link = (from: Producer, to: Producer, good: ChainLink['good'], share: number, rate = 0.1): ChainLink => ({ from: from.key, to: to.key, fromAt: from.at, toAt: to.at, good, steps: 5, share, rate });

describe('coins say what sold', () => {
  const bakery = prod('bakery', 4), stall = prod('stall', 8), orchard = prod('orchard', 12), shop = prod('shop', 16), house = prod('inn', 20);
  const producers = [bakery, stall, orchard, shop, house];

  test('a plain sale: a plain coin', () => {
    expect(coinLook(house.at, producers, [], [])).toEqual({ pic: null, pencil: false, big: 1 });
  });

  test('a chain\'s coin carries its good and is drawn 1.3 times; the busiest link\'s good', () => {
    const links = [link(bakery, stall, 'loaves', 1, 0.2), link(orchard, stall, 'apples', 1, 0.05)];
    expect(coinLook(stall.at, producers, links, [])).toEqual({ pic: 'loaf', pencil: false, big: CHAIN_COIN });
  });

  test('a link below its full share: the picture in grey pencil', () => {
    expect(coinLook(shop.at, producers, [link(orchard, shop, 'apples', 0.6)], [])).toEqual({ pic: 'apple', pencil: true, big: CHAIN_COIN });
  });

  test('while the market is on, a seller\'s coins are twice the size; a grower\'s are not', () => {
    const on = [{ kind: 'market' as const }];
    expect(coinLook(house.at, producers, [], on).big).toBe(MARKET_COIN);
    expect(coinLook(orchard.at, producers, [], on).big).toBe(1);
    expect(coinLook(house.at, producers, [], [{ kind: 'wedding' as const }]).big).toBe(1);
  });

  test('the return: roof by roof over five seconds, the biggest first, every roof at least one coin, capped', () => {
    const by = [{ at: at(1), gold: 100 }, { at: at(2), gold: 900 }, { at: at(3), gold: 0 }, { at: at(4), gold: 400 }];
    const r = returnShower(by, 5, 12, 30);
    expect(r.map((q) => q.at)).toEqual([at(2), at(4), at(1)]);
    expect(r[0]!.start).toBe(0);
    expect(r[1]!.start).toBeGreaterThan(r[0]!.start);
    expect(r[2]!.start).toBeLessThan(5);
    expect(r.every((q) => q.n >= 1)).toBe(true);
    expect(r[0]!.n).toBeGreaterThan(r[2]!.n);
    expect(r.reduce((s, q) => s + q.n, 0)).toBeLessThanOrEqual(30);
    const many = returnShower(Array.from({ length: 40 }, (_, i) => ({ at: at(i), gold: 10 + i })), 5, 12, 30);
    expect(many.length).toBe(12);
    expect(many.reduce((s, q) => s + q.n, 0)).toBeLessThanOrEqual(30);
  });
});
