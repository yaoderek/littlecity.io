// (Slice 03) The way round what is solid has a budget: an aim walled off from her gives up after ROUND_LOOKS cells
// rather than searching the whole sea in one frame, and a way round a long wall over open sea still comes well within it.
import { describe, expect, test } from 'vitest';
import { ROUND_LOOKS, roundLooked, wayRound } from './keepoff';
import type { Solid } from './sailing';

const SIZE = 512;

describe('the way round has a budget', () => {
  test('an aim inside a closed ring: the search stops at ROUND_LOOKS and she is given the straight line', () => {
    // A ring of land two columns thick round (300, 300), nothing else in the sea.
    const ring: Solid = (x, z) => {
      const d = Math.hypot(x + 0.5 - 300, z + 0.5 - 300);
      return d >= 8 && d <= 10;
    };
    const t0 = performance.now();
    const r = wayRound({ x: 100, z: 100, heading: 45 }, { x: 300, z: 300 }, ring, 2, 0.8, SIZE);
    const ms = performance.now() - t0;
    expect(roundLooked.last).toBeLessThanOrEqual(ROUND_LOOKS);
    expect(roundLooked.last).toBeGreaterThan(0);
    expect(r.points.length).toBeGreaterThanOrEqual(2);
    expect(ms).toBeLessThan(5000);
  });

  test('a long wall across the way over open sea: laid round it, well within the budget', () => {
    const wall: Solid = (x, z) => z >= 120 && z < 122 && x >= 40 && x < 160;
    const r = wayRound({ x: 100, z: 100, heading: 0 }, { x: 100, z: 140 }, wall, 2, 0.8, SIZE);
    expect(roundLooked.last).toBeLessThan(ROUND_LOOKS / 2);
    expect(r.points.length).toBeGreaterThan(2);
    expect(r.points.at(-1)).toEqual({ x: 100, z: 140 });
    // No piece of it crosses the wall.
    for (let k = 1; k < r.points.length; k++) {
      const [a, b] = [r.points[k - 1]!, r.points[k]!];
      for (let u = 0; u <= 1; u += 0.01) expect(wall(Math.floor(a.x + (b.x - a.x) * u), Math.floor(a.z + (b.z - a.z) * u))).toBe(false);
    }
  });
});
