// The return (coins.ts): the shower roof by roof, the biggest first, over five seconds, capped.

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { returnShower } from './coins';

const at = (x: number): number => key(x, 1, 10);

describe('the return', () => {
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
