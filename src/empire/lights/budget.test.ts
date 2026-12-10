// The rules' budgets (plan, Stage 1's Rules row): see() under 3 ms on a 2,000-block town, tick() under 0.05 ms.

import { describe, expect, test } from 'vitest';
import { createEmpire } from '../lights-api';
import { play, town } from './testing';

describe('budgets', () => {
  // About 2,000 blocks: 49 houses of 45 blocks on a grid of streets, a stall at each corner, trees between.
  const big = town((b) => {
    for (let x = 6; x <= 36; x += 5) for (let z = 6; z <= 36; z += 5) b.house(x, z, { w: 3, d: 3, floors: 5, color: (x + z) % 8 });
    for (let z = 10; z <= 40; z += 5) b.path(5, z, 41, z);
    for (let x = 5; x <= 40; x += 5) for (let z = 9; z <= 39; z += 5) b.put('stall', x, z);
    for (let x = 6; x <= 40; x += 2) b.put('tree', x, 42);
  });

  test('the town is the size the budget names', () => {
    expect(big.world.blocks.size).toBeGreaterThanOrEqual(2000);
  });

  test('see() takes under 3 ms', () => {
    const e = createEmpire(1, null, 0);
    const empty = town(() => {});
    e.see(empty.world, empty.shape, empty.dressing, null);
    e.see(big.world, big.shape, big.dressing, null); // the first look pays the almanac's recipes once
    for (let i = 0; i < 3; i++) e.see(big.world, big.shape, big.dressing, null); // warm
    // The median of single runs: the Mac is shared, and one run stalled by another's work is not the rules' cost.
    const times: number[] = [];
    for (let i = 0; i < 15; i++) {
      const t0 = performance.now();
      e.see(big.world, big.shape, big.dressing, null);
      times.push(performance.now() - t0);
    }
    times.sort((a, b) => a - b);
    expect(times[7]!).toBeLessThan(3);
  });

  test('tick() takes under 0.05 ms', () => {
    const e = createEmpire(1, null, 0);
    const empty = town(() => {});
    e.see(empty.world, empty.shape, empty.dressing, null);
    e.see(big.world, big.shape, big.dressing, null);
    const at = play(e, 3000); // settled: people in, producers staffed
    expect(e.producers().filter((p) => p.staffed).length).toBeGreaterThan(10);
    const n = 5000;
    const t0 = performance.now();
    for (let i = 1; i <= n; i++) e.tick(at.now + i * 16, at.play + i * 0.016);
    const ms = (performance.now() - t0) / n;
    expect(ms).toBeLessThan(0.05);
  });
});
