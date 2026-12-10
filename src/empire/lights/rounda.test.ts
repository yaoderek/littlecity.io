// Round A (docs/lights/discovery-a.md; docs/lights/CONTRACTS.md, Round A): the mends and proposals the first
// play-through of chapters 1 and 2 asked for.

import { describe, expect, test } from 'vitest';
import { ENTRIES } from '@/guide/entries';
import { createEmpire, type EmpireEvents } from '../lights-api';
import { findProducers } from './gold';
import { countWants, wantsOf } from './happiness';
import { play, played, town } from './testing';
import { BLOCK_EASE, BLOCK_PRICE, FUN_SERVES, MARKET_BONUS, PRIZE_BLOCKS_MIN, PRIZE_GOLD_PER_BLOCK, RATE } from './tuning';

const entry = (id: string) => ENTRIES.find((e) => e.id === id)!;

describe('mend 1: a discovery pays by what the player built', () => {
  test('a thing made only of free ground pays the least prize (2 blocks, 8 gold)', () => {
    const e = createEmpire(1, null, 0);
    const found: EmpireEvents['discovered'][] = [];
    e.on('discovered', (p) => found.push(p));
    played((b) => entry('kickabout-green').build(b), e, entry('kickabout-green').seed);
    const green = found.find((f) => f.entry === 'kickabout-green')!;
    expect(green).toMatchObject({ blocks: PRIZE_BLOCKS_MIN, gold: PRIZE_BLOCKS_MIN * PRIZE_GOLD_PER_BLOCK });
    expect(PRIZE_BLOCKS_MIN * PRIZE_GOLD_PER_BLOCK).toBe(8);
    for (const f of found) expect(f.blocks).toBe(PRIZE_BLOCKS_MIN);
  });

  test('a building of many blocks pays more', () => {
    const e = createEmpire(1, null, 0);
    const found: EmpireEvents['discovered'][] = [];
    e.on('discovered', (p) => found.push(p));
    played((b) => entry('town-hall').build(b), e, entry('town-hall').seed);
    expect(found.find((f) => f.entry === 'town-hall')!.blocks).toBeGreaterThan(PRIZE_BLOCKS_MIN);
  });
});

describe('mend 5: the bought blocks ease back', () => {
  test('one step back for each minute of play without buying, never below the first price', () => {
    const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
    const e = createEmpire(1, { ...base, gold: 10_000 }, 0);
    expect(e.buyBlocks(5)).toBe(true);
    const dear = e.blockPrice(1);
    const t = play(e, BLOCK_EASE + 1);
    expect(e.blockPrice(1)).toBeLessThan(dear);
    play(e, BLOCK_EASE * 10, t);
    expect(e.blockPrice(1)).toBe(BLOCK_PRICE.first);
  });
});

describe('mend 6: a playing field serves the 20 people nearest it', () => {
  test('one green in a big town meets only the share of it that it serves', () => {
    const t = town((b) => {
      b.house(6, 6, { w: 5, d: 4, floors: 2 }).house(14, 6, { w: 5, d: 4, floors: 2 }).house(22, 6, { w: 5, d: 4, floors: 2 });
      entry('kickabout-green').build(b);
    });
    const c = countWants(t.shape, null, new Set());
    expect(c.homeCap).toBeGreaterThanOrEqual(60);
    expect(c.fun).toBe(FUN_SERVES);
    expect(wantsOf(c, c.homeCap!, 0, false).fun).toBeCloseTo(FUN_SERVES / c.homeCap!);
  });
});

describe('mend 7: the stall and the shop need each other', () => {
  test('a shop on a plaza with a stall earns half as much again; the stall out-earns a plain shop', () => {
    const plain = town((b) => entry('shop').build(b));
    const shop = findProducers(plain.shape, plain.dressing, null).find((p) => p.kind === 'shop' || p.kind === 'bakery')!;
    const market = town((b) => {
      entry('shop').build(b);
      b.put('stall', 20, 21);
    });
    const withStall = findProducers(market.shape, market.dressing, null).find((p) => p.key === shop.key)!;
    expect(withStall.base).toBeCloseTo(shop.base * MARKET_BONUS);
    expect(RATE.stall).toBeGreaterThan(RATE.shop);
  });
});
