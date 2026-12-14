import { describe, expect, test } from 'vitest';
import { key, keyX } from '@/core/grid';
import type { Structure } from '@/resolve/plan';
import { anchorOfKey, HELD_PRODUCER, homeCells, MOST_LINES, reachOf } from './reach';

const P = (kind: string, x: number, z: number) => ({ kind, at: key(x, 2, z) }) as never;

describe('(Home 06c) who one more building would feed', () => {
  test('only the Stall and the Windmill stand as a working building by themselves', () => {
    expect(Object.keys(HELD_PRODUCER).sort()).toEqual(['stall', 'windmill']);
  });

  test('a Windmill feeds the nearest bakeries a carrier reaches, three at most, and no home (flour is not eaten)', () => {
    const producers = [P('bakery', 14, 10), P('bakery', 10, 30), P('bakery', 10, 12), P('bakery', 10, 18), P('bakery', 100, 10), P('stall', 11, 10)];
    const homes = [key(11, 2, 11)];
    const to = reachOf('windmill', key(10, 2, 10), producers, homes);
    expect(to.map((r) => [r.who, r.steps])).toEqual([
      ['taker', 2],
      ['taker', 4],
      ['taker', 8],
    ]);
  });

  test('a Stall reaches the homes within a seller’s walk, nearest five', () => {
    const homes = [key(30, 2, 10), key(12, 2, 10), key(10, 2, 26), key(10, 2, 27), key(11, 2, 11), key(13, 2, 13), key(15, 2, 12), key(9, 2, 9)];
    const to = reachOf('stall', key(10, 2, 10), [], homes);
    expect(to.length).toBe(MOST_LINES);
    expect(to.every((r) => r.who === 'home' && r.steps <= 16)).toBe(true);
    expect(to.map((r) => r.steps)).toEqual([2, 2, 2, 6, 7]);
    expect(to.some((r) => keyX(r.at) === 30)).toBe(false);
  });

  test('nothing to feed: no lines', () => {
    expect(reachOf('stall', key(10, 2, 10), [], [])).toEqual([]);
    expect(reachOf('windmill', key(10, 2, 10), [P('stall', 11, 10)], [key(11, 2, 11)])).toEqual([]);
  });

  test('a home is a house no producer stands in, at its lowest cell', () => {
    const house = (id: number, cells: number[]): Structure => ({ id, kind: 'house', cells, color: 0, seed: 0, edges: [], hash: 0 }) as unknown as Structure;
    const shop = house(2, [key(20, 2, 20), key(20, 3, 20)]);
    const shape = { structures: new Map([[1, house(1, [key(5, 3, 5), key(5, 2, 5)].sort((a, b) => a - b))], [2, shop], [3, { ...house(3, [key(1, 2, 1)]), kind: 'tree' } as Structure]]) };
    const homes = homeCells(shape as never, new Set([anchorOfKey(`bakery@${shop.cells[0]}`)]));
    expect(homes).toEqual([key(5, 2, 5)]);
  });
});
