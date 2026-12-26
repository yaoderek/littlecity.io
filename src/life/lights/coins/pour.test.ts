// (Home 40) The coins of a sum: none lost, none hanging in the air, and never more than may be drawn.
import { describe, expect, test } from 'vitest';
import { rand } from '@/core/rand';
import { PIECE } from '@/parts/lights/coins';
import { COINS, coinsFor, heapOf, lasts, timesOf } from './pour';

const dice = (seed: number): (() => number) => {
  let i = 0;
  return () => rand(seed, i++);
};

describe('the coins of a sum', () => {
  test('more gold is more coins and never too many, a little over half a second to about three', () => {
    const sums = [1, 5, 40, 300, 5000, 100_000, 5e6];
    const n = sums.map((g) => coinsFor(g));
    expect([...n].sort((a, b) => a - b)).toEqual(n);
    expect(n.at(-1)).toBe(COINS.most);
    expect(lasts(timesOf(2))).toBeLessThan(0.9);
    expect(lasts(timesOf(100_000))).toBeLessThan(3.6);
  });

  test('every heap is worth its sum, and each piece lies on the ground or on another', () => {
    for (const gold of [2, 60, 900, 7000, 30_000, 100_000])
      for (const ok of [undefined, (x: number) => x > 0.1]) {
        const n = coinsFor(gold), heap = heapOf(gold, n, dice(gold), ok)!;
        expect(heap.length).toBe(n);
        expect(heap.reduce((s, c) => s + c.gold, 0)).toBeCloseTo(gold, 3);
        for (const c of heap) {
          if (c.y < 0.06) continue;
          const under = heap.some((o) => o !== c && Math.abs(o.y + PIECE[o.kind].thick - c.y) < 0.01 && Math.hypot(o.x - c.x, o.z - c.z) < 0.2);
          expect(under, `${gold}: ${c.kind} at ${c.y}`).toBe(true);
        }
      }
    expect(heapOf(100, 12, dice(1), () => false)).toBeNull();
  });
});
