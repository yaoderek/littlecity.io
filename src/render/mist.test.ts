import { describe, expect, test } from 'vitest';
import { mistField, standInMask } from './mist';

describe('the mist field', () => {
  const size = 96;
  const mask = standInMask(size, 48, 48, 20);
  const f = mistField(size, mask.bytes);
  const clear = (x: number, z: number): number => f[(z * size + x) * 4]! / 255;
  const seen = (x: number, z: number): number => f[(z * size + x) * 4 + 1]! / 255;

  test('every clear column is fully clear, to its edge', () => {
    for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) if (mask.bytes[z * size + x] === 2) expect(clear(x, z)).toBe(1);
  });

  test('past the light the mist thickens smoothly, with no step', () => {
    let last = 1;
    for (let x = 48; x < size; x++) {
      const c = clear(x, 48);
      expect(c).toBeLessThanOrEqual(last + 1e-9);
      expect(last - c).toBeLessThan(0.3);
      last = c;
    }
    expect(clear(48 + 30, 48)).toBe(0);
  });

  test('seen ground shows through; far beyond it is unknown', () => {
    expect(seen(48 + 23, 48)).toBeGreaterThan(0.9);
    expect(seen(48 + 40, 48)).toBe(0);
    expect(seen(2, 2)).toBe(0);
  });
});
