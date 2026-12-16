// (Platform 17b) The noise worked out from the layer's hash state: the very numbers rand gives, bit for bit.
import { describe, expect, test } from 'vitest';
import { rand } from '@/core/rand';
import { fbm, valueNoise } from './noise';

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}
/** The noise as it was written before (rand at each corner). */
function valueNoiseBefore(seed: number, layer: string, x: number, z: number, size: number): number {
  const fx = x / size, fz = z / size, ix = Math.floor(fx), iz = Math.floor(fz), tx = smooth(fx - ix), tz = smooth(fz - iz);
  const v = (a: number, b: number): number => rand(seed, layer, a, b);
  const top = v(ix, iz) + (v(ix + 1, iz) - v(ix, iz)) * tx;
  const bot = v(ix, iz + 1) + (v(ix + 1, iz + 1) - v(ix, iz + 1)) * tx;
  return top + (bot - top) * tz;
}
const fbmBefore = (seed: number, layer: string, x: number, z: number, size: number): number => (valueNoiseBefore(seed, layer + '1', x, z, size) * 2 + valueNoiseBefore(seed, layer + '2', x, z, size / 2)) / 3;

describe('value noise', () => {
  test('the same numbers as rand at the corners, bit for bit', () => {
    const layers = ['coast2', 'terr', 'roll', 'x', '', 'sheerWall', 'é漢'];
    const seeds = [0, 1, 7, -5, 123456789, 2 ** 31 - 1, -(2 ** 31), 4294967295];
    let n = 0;
    for (const seed of seeds) {
      for (const layer of layers) {
        for (let k = 0; k < 60; k++) {
          const x = (k * 37.3) % 300 - 40 + k * 0.17, z = (k * 91.7) % 260 - 30, size = [3, 4, 5, 10, 0.5][k % 5]!;
          expect(valueNoise(seed, layer, x, z, size)).toBe(valueNoiseBefore(seed, layer, x, z, size));
          expect(fbm(seed, layer, x, z, size)).toBe(fbmBefore(seed, layer, x, z, size));
          n++;
        }
      }
    }
    // Far off and odd places: as rand hashes them.
    for (const [x, z] of [[1e12, 3], [-1e12, 5], [2 ** 32 * 3, 1], [NaN, 1], [Infinity, 2], [-0, -0]] as const) {
      expect(Object.is(valueNoise(7, 'terr', x, z, 4), valueNoiseBefore(7, 'terr', x, z, 4))).toBe(true);
      expect(Object.is(fbm(7, 'terr', x, z, 4), fbmBefore(7, 'terr', x, z, 4))).toBe(true);
    }
    expect(n).toBeGreaterThan(3000);
  });
});
