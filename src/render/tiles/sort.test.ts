import { describe, expect, test } from 'vitest';
import { sortIndicesBy } from './sort';

describe('the index sort that makes nothing (Tiles 5)', () => {
  test('orders as a stable Array.prototype.sort does, ties in the order they came, at every length', () => {
    let seed = 5;
    const r = (): number => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
    for (let trial = 0; trial < 200; trial++) {
      const n = Math.floor(r() * 300);
      // Few distinct keys, so ties are common.
      const key = Float64Array.from({ length: n + 7 }, () => Math.floor(r() * 12));
      const picked = Array.from({ length: n }, () => Math.floor(r() * (n + 7)));
      const idx = Int32Array.from(picked), spare = new Int32Array(n + 3);
      const out = sortIndicesBy(idx, n, key, spare);
      const want = picked.map((i, at) => ({ i, at })).sort((a, b) => key[a.i]! - key[b.i]!).map((e) => e.i);
      expect(Array.from(out.subarray(0, n))).toEqual(want);
    }
  });
});
