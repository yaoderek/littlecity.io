import { describe, expect, test } from 'vitest';
import { HOME, REGION } from '../api';
import { middleOf } from '../chart';
import { channelRoute } from './voyage';

describe('Sail there: the way along the channels', () => {
  test('straight in within the same region', () => {
    expect(channelRoute(middleOf(HOME), HOME)).toEqual([middleOf(HOME)]);
  });
  test('corners of the channels, then the island; each leg along one channel', () => {
    const to = HOME - 25 * 3 - 2; // three rows up, two columns left
    const way = channelRoute({ sx: middleOf(HOME).sx + 10, sz: middleOf(HOME).sz + 15 }, to);
    expect(way[way.length - 1]).toEqual(middleOf(to));
    const corners = way.slice(0, -1);
    for (const p of corners) {
      expect(p.sx % REGION).toBe(0);
      expect(p.sz % REGION).toBe(0);
    }
    for (let i = 1; i < corners.length; i++) expect(corners[i]!.sx === corners[i - 1]!.sx || corners[i]!.sz === corners[i - 1]!.sz).toBe(true);
  });
});
