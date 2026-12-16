// (Slice 04d) Her first two Docks on the water are free; each after them costs DOCK_GOLD, taken as it is laid and
// given back as it is taken up (Derek, 2026-12-16: "the first two are free, the last needs to wait like 1 second").

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { createEmpire } from '../../lights-api';
import { town } from '../testing';
import { DOCK_FREE, DOCK_GOLD, docksGold } from './tuning';

function opened(gold: number) {
  const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, chapter: 3, gold, baseSeq: 1 }, 0);
  e.setWater((_x, z) => z === 20);
  return e;
}
/** Land at height 1, a strait of water along z = 20: `n` Docks laid on it. */
const pier = (n: number) =>
  town(
    (b) => {
      for (let i = 0; i < n; i++) b.block('dock', 10 + i, 0, 20);
    },
    1,
    (t) => t.flat(1).water(0, 20, 63, 20),
  );

describe('dock gold', () => {
  test('two free, then DOCK_GOLD each', () => {
    expect(DOCK_FREE).toBe(2);
    expect(docksGold(0)).toBe(0);
    expect(docksGold(2)).toBe(0);
    expect(docksGold(3)).toBe(DOCK_GOLD);
    expect(docksGold(23)).toBe(21 * DOCK_GOLD);
  });

  test('the next Dock’s price: free for the first two, gold after; taken when seen, given back when taken up', () => {
    const e = opened(100);
    const none = pier(0);
    e.see(none.world, none.shape, none.dressing, null);
    const gold = e.gold;
    expect(e.dockPrice?.()).toBe(0);
    const two = pier(2);
    e.see(two.world, two.shape, two.dressing, null);
    expect(e.gold).toBe(gold);
    expect(e.dockPrice?.()).toBe(DOCK_GOLD);
    const dock = { type: 'placeBlock' as const, cell: key(12, 0, 20), kind: 'dock' as const, color: 0, from: null };
    expect(e.bridgePrice([dock])).toBe(DOCK_GOLD);
    const three = pier(3);
    e.see(three.world, three.shape, three.dressing, null);
    expect(e.gold).toBe(gold - DOCK_GOLD);
    e.see(two.world, two.shape, two.dressing, null);
    expect(e.gold).toBe(gold);
  });

  test('with no gold, the first two Docks are still allowed', () => {
    const e = opened(0);
    const none = pier(0);
    e.see(none.world, none.shape, none.dressing, null);
    const docks = [0, 1].map((i) => ({ type: 'placeBlock' as const, cell: key(10 + i, 0, 20), kind: 'dock' as const, color: 0, from: null }));
    expect(e.bridgePrice(docks)).toBe(0);
  });
});
