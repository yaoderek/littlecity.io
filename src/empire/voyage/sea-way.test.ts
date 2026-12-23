// The shortest way over the water (./sea-way.ts): as long as the world maker's search finds, or none where it finds none.
import { describe, expect, test } from 'vitest';
import { distanceToLand, seaPath } from '@/world/big/finds';
import { seaWay } from './sea-way';

const SIZE = 64;
/** A sea of islands, from a seed. */
function sea(seed: number, isles: number): Uint8Array {
  let s = seed;
  const rnd = (): number => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) >>> 8) / 2 ** 24;
  const mask = new Uint8Array(SIZE * SIZE);
  for (let k = 0; k < isles; k++) {
    const cx = rnd() * SIZE, cz = rnd() * SIZE, rx = 1 + rnd() * 9, rz = 1 + rnd() * 5;
    for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) if (((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 <= 1) mask[x + z * SIZE] = 1;
  }
  return mask;
}
const long = (p: readonly number[]): number => {
  let d = 0;
  for (let k = 1; k < p.length; k++) {
    const dx = Math.abs((p[k]! % SIZE) - (p[k - 1]! % SIZE)), dz = Math.abs(Math.floor(p[k]! / SIZE) - Math.floor(p[k - 1]! / SIZE));
    expect(Math.max(dx, dz), 'a step to the next column').toBe(1);
    d += dx && dz ? Math.SQRT2 : 1;
  }
  return d;
};

describe('the way over the water', () => {
  test('as long as the world maker’s own search finds, to a column or to within reach, and none where there is none', () => {
    let ways = 0, none = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const mask = sea(seed, 6 + (seed % 20)), dl = distanceToLand(mask, SIZE, 4);
      for (const clear of [1, 2, 3]) for (const reach of [0, 5]) {
        const from = (seed * 977 + clear * 131) % (SIZE * SIZE), goal = (seed * 3571 + reach * 17) % (SIZE * SIZE);
        const gx = goal % SIZE, gz = Math.floor(goal / SIZE);
        const shut = seed % 3 === 0 ? (c: number): boolean => c % 11 === 0 : undefined;
        const open = (c: number): boolean => (dl[c]! >= clear && !shut?.(c)) || c === from || (reach === 0 && c === goal);
        const was = seaPath(SIZE, dl, open, from, (c) => (reach ? Math.hypot((c % SIZE) - gx, Math.floor(c / SIZE) - gz) <= reach : c === goal));
        const now = seaWay(SIZE, mask, clear, from, { x: gx, z: gz, reach }, shut);
        expect(now === null, `seed ${seed}, ${clear} clear, reach ${reach}`).toBe(was === null);
        if (!was || !now) {
          none++;
          continue;
        }
        ways++;
        expect(now[0]).toBe(from);
        expect(now.every(open)).toBe(true);
        expect(long(now)).toBeCloseTo(long(was), 6);
      }
    }
    expect(ways).toBeGreaterThan(100);
    expect(none).toBeGreaterThan(50);
  });

  test('over open water it goes straight there: one bend, and hardly a column looked at beside the way', () => {
    const size = 1024, mask = new Uint8Array(size * size);
    let looked = 0;
    const p = seaWay(size, mask, 0, 100 + 100 * size, { x: 700, z: 420 }, () => (looked++, false))!;
    expect(p.length).toBe(601);
    const steps = p.slice(1).map((c, k) => c - p[k]!);
    expect(steps.filter((s, k) => k > 0 && s !== steps[k - 1]).length).toBe(1);
    expect(looked).toBeLessThan(1500 + 8 * 601 + 100);
  });
});
