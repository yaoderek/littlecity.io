// One world (docs/empire/requests/oneworld.md): the map's size is data, up to 256, and every key on a
// 48-column map is the number it always was.
import { afterEach, describe, expect, it } from 'vitest';
import { above, below, CHUNKS_X, COLUMNS, KEY_LIMIT, key, keyX, keyY, keyZ, neighbor, NO_CELL, setMapSize, SIZE_X, SIZE_Y, E, S } from './grid';

afterEach(() => setMapSize(48));

describe('map size', () => {
  it('leaves every key on a 48 map numerically unchanged', () => {
    for (let y = 0; y < SIZE_Y; y++) for (let z = 0; z < 48; z++) for (let x = 0; x < 48; x++) expect(key(x, y, z)).toBe(x | (z << 6) | (y << 12));
  });
  it('names every cell of a 256 map uniquely and decodes it back', () => {
    setMapSize(256);
    expect(SIZE_X).toBe(256);
    expect(COLUMNS).toBe(65536);
    expect(CHUNKS_X).toBe(16);
    const seen = new Set<number>();
    for (const y of [0, 1, 31, 63]) {
      for (let z = 0; z < 256; z++) {
        for (let x = 0; x < 256; x++) {
          const k = key(x, y, z);
          expect(keyX(k)).toBe(x);
          expect(keyY(k)).toBe(y);
          expect(keyZ(k)).toBe(z);
          expect(k).toBeGreaterThanOrEqual(0);
          expect(k).toBeLessThan(KEY_LIMIT);
          expect(seen.has(k)).toBe(false);
          seen.add(k);
        }
      }
    }
  });
  it('steps a level with 1 << 12 and walks across the 64-column seams', () => {
    setMapSize(256);
    const k = key(63, 5, 127);
    expect(above(k)).toBe(key(63, 6, 127));
    expect(below(k)).toBe(key(63, 4, 127));
    expect(neighbor(k, E)).toBe(key(64, 5, 127));
    expect(neighbor(k, S)).toBe(key(63, 5, 128));
    expect(neighbor(key(255, 0, 0), E)).toBe(NO_CELL);
  });
});
