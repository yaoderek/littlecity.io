// The block works, the falling pay and the market post (Home 18, ./works.ts and ./rules.ts).
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { Stage } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import { setBuildGate } from '@/world/world';
import { RATE, WORKS } from './tuning';
import { blocksAt, buyOne, buyPrice, levelPrice, paidAt, readWorks, sellOne, sellPrice, shareOf } from './works';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

describe('the sums', () => {
  test('a yard makes 1, 2, then 4 Blocks a minute, one more on its best ground; a brickworks half as much again', () => {
    expect([1, 2, 3].map((l) => blocksAt('sawpit', l as 1, false))).toEqual([1, 2, 4]);
    expect(blocksAt('quarry', 3, true)).toBe(5);
    expect(blocksAt('brickworks', 1, false)).toBe(1.5);
    expect(levelPrice('sawpit', 3)).toBeNull();
    expect(levelPrice('brickworks', 1)).toEqual({ gold: 300, blocks: 12 });
  });
  test('of a kind in a town the first two pay in full, each further one less; a further yard half', () => {
    expect([0, 1, 2, 3].map((n) => shareOf('stall', n))).toEqual([1, 1, 0.65, 0.65 ** 2]);
    expect(shareOf('stall', 40)).toBe(0.05);
    expect([0, 1, 2].map((n) => shareOf('quarry', n))).toEqual([1, 0.5, 0.25]);
    expect(paidAt(0.38, 0.65)).toBe(0.25);
    expect(paidAt(0.04, 0.05)).toBe(0.01);
  });
  test('the market makes no gold: a Block never sells for what one costs, whatever she traded before', () => {
    let dearest = 0, cheapest = Infinity;
    for (let i = 0; i < 400; i++) {
      dearest = Math.max(dearest, sellOne(i));
      cheapest = Math.min(cheapest, buyOne(i));
    }
    expect(dearest).toBeLessThan(cheapest);
    for (const bought of [0, 3, 25, 80])
      for (const sold of [0, 4, 30])
        for (const n of [1, 7, 10, 60]) {
          expect(sellPrice(n, bought, sold), `${n} after ${bought}/${sold}`).toBeLessThan(buyPrice(n, bought, sold));
          // Bought and sold straight back, and the other way round.
          expect(sellPrice(n, bought + n, sold)).toBeLessThan(buyPrice(n, bought, sold));
        }
  });
  test('ten at once cost what ten one by one do, near enough (whole gold)', () => {
    let one = 0;
    for (let i = 0; i < 10; i++) one += buyPrice(1, i, 0);
    expect(one - buyPrice(10, 0, 0)).toBeGreaterThanOrEqual(0);
    expect(one - buyPrice(10, 0, 0)).toBeLessThanOrEqual(10);
  });
  test('a broken bag takes new values; an older empire is told apart', () => {
    expect(readWorks({ level: { 'sawpit@5': 9, 'stall@2': 2, 'quarry@7': 3 }, kept: 'x', sold: -4 }, true, 77)).toEqual({ level: { 'quarry@7': 3 }, kept: null, post: false, sold: 0, eased: 0 });
    expect(readWorks(undefined, true, 77).kept).toBe(77);
    expect(readWorks(undefined, false, 77).kept).toBeNull();
  });
});
