import { describe, expect, test } from 'vitest';
import {
  above, allChunks, below, chunkOf, COL_LIMIT, colKey, DIR4, E, edgeCells, edgeKey, edgeOf, inBounds, key, keyX, keyY, keyZ, N, neighbor,
  NO_CELL, opposite, S, SIZE_X, SIZE_Y, SIZE_Z, turn, unedge, unkey, W,
} from './grid';

describe('grid', () => {
  test('key/unkey round-trips', () => {
    const seen = new Set<number>();
    for (let y = 0; y < SIZE_Y; y++) {
      for (let z = 0; z < SIZE_Z; z++) {
        for (let x = 0; x < SIZE_X; x++) {
          const k = key(x, y, z);
          expect(unkey(k)).toEqual({ x, y, z });
          expect([keyX(k), keyY(k), keyZ(k)]).toEqual([x, y, z]);
          seen.add(k);
        }
      }
    }
    expect(seen.size).toBe(SIZE_X * SIZE_Y * SIZE_Z);
  });

  test('(World 01) a 512 map: every column round-trips, and below 256 every key and column key is the number it always was', () => {
    const old = (x: number, y: number, z: number): number => (x & 63) | ((z & 63) << 6) | (y << 12) | ((x >> 6) << 18) | ((z >> 6) << 20);
    const cols = new Set<number>();
    for (let z = 0; z < 512; z += 3) {
      for (let x = 0; x < 512; x += 5) {
        for (const y of [0, 17, 63]) {
          const k = key(x, y, z);
          expect([keyX(k), keyY(k), keyZ(k)]).toEqual([x, y, z]);
          if (x < 256 && z < 256) expect(k).toBe(old(x, y, z));
        }
        const c = colKey(x, z);
        expect(c).toBeLessThan(COL_LIMIT);
        if (x < 256 && z < 256) expect(c).toBe(x | (z << 8));
        cols.add(c);
      }
    }
    expect(cols.size).toBe(Math.ceil(512 / 3) * Math.ceil(512 / 5));
    expect(key(511, 63, 511)).toBeLessThan(1 << 24);
  });

  test('(World 06) a 1024 map: below 512 every key and column key is the number the 512 chart gave it', () => {
    // The trunk's functions before World 06, copied as they were: the table every old save's keys were written by.
    const was = (x: number, y: number, z: number): number => (x & 63) | ((z & 63) << 6) | (y << 12) | (((x >> 6) & 3) << 18) | (((z >> 6) & 3) << 20) | ((x >> 8) << 22) | ((z >> 8) << 23);
    const wasCol = (x: number, z: number): number => (x < 256 && z < 256 ? x | (z << 8) : (x & 255) | ((z & 255) << 8) | ((x >> 8) << 16) | ((z >> 8) << 17));
    let wrong = 0;
    for (let z = 0; z < 512; z++) {
      for (let x = 0; x < 512; x++) {
        if (colKey(x, z) !== wasCol(x, z)) wrong++;
        for (const y of [0, 1, 9, 31, 63]) if (key(x, y, z) !== was(x, y, z)) wrong++;
      }
    }
    expect(wrong).toBe(0);
  });

  test('(World 06) a 1024 map: keys round-trip at the block lines, and no two cells share one', () => {
    const at = [0, 255, 256, 511, 512, 767, 768, 1023];
    for (const x of at) {
      for (const z of at) {
        for (const y of [0, 63]) {
          const k = key(x, y, z);
          expect([keyX(k), keyY(k), keyZ(k)]).toEqual([x, y, z]);
          // An edge's key is its cell's twice and its side: below 2^53, and its cell read back by a 32-bit shift.
          expect(edgeKey(x, y, z, 'S')).toBeLessThan(2 ** 31);
          expect(unedge(edgeKey(x, y, z, 'S')).cell).toBe(k);
        }
        expect(colKey(x, z)).toBeLessThan(COL_LIMIT);
      }
    }
    const keys = new Set<number>(), cols = new Set<number>();
    let n = 0;
    for (let z = 0; z < 1024; z += 7) {
      for (let x = 0; x < 1024; x += 7) {
        cols.add(colKey(x, z));
        for (let y = 0; y < 64; y++, n++) keys.add(key(x, y, z));
      }
    }
    expect(keys.size).toBe(n);
    expect(cols.size).toBe(Math.ceil(1024 / 7) ** 2);
    expect(key(1023, 63, 1023)).toBeLessThan(1 << 26);
  });

  test('keys sort by y, then z, then x', () => {
    expect(key(5, 0, 0)).toBeLessThan(key(0, 0, 1));
    expect(key(47, 0, 47)).toBeLessThan(key(0, 1, 0));
  });

  test('inBounds covers exactly the grid', () => {
    expect(inBounds(0, 0, 0)).toBe(true);
    expect(inBounds(47, SIZE_Y - 1, 47)).toBe(true);
    expect(inBounds(48, 0, 0)).toBe(false);
    expect(inBounds(0, SIZE_Y, 0)).toBe(false);
    expect(inBounds(0, 0, -1)).toBe(false);
  });

  test('directions: N is −z, E is +x, S is +z, W is −x', () => {
    expect(DIR4[N]).toEqual([0, -1]);
    expect(DIR4[E]).toEqual([1, 0]);
    expect(DIR4[S]).toEqual([0, 1]);
    expect(DIR4[W]).toEqual([-1, 0]);
    expect(opposite(N)).toBe(S);
    expect(turn(N, 1)).toBe(E);
    expect(turn(N, -1)).toBe(W);
  });

  test('neighbours stop at the border', () => {
    expect(neighbor(key(3, 2, 3), E)).toBe(key(4, 2, 3));
    expect(neighbor(key(0, 2, 3), W)).toBe(NO_CELL);
    expect(neighbor(key(3, 2, 47), S)).toBe(NO_CELL);
    expect(above(key(1, SIZE_Y - 1, 1))).toBe(NO_CELL);
    expect(above(key(1, 31, 1))).toBe(key(1, 32, 1)); // the world is 64 storeys tall now
    expect(below(key(1, 0, 1))).toBe(NO_CELL);
    expect(above(key(1, 4, 1))).toBe(key(1, 5, 1));
  });

  test('edges are canonical: each boundary has one key', () => {
    expect(unedge(edgeKey(3, 1, 4, 'S'))).toEqual({ cell: key(3, 1, 4), side: 'S' });
    expect(edgeOf(key(3, 1, 4), E)).toBe(edgeKey(3, 1, 4, 'E'));
    expect(edgeOf(key(4, 1, 4), W)).toBe(edgeKey(3, 1, 4, 'E'));
    expect(edgeOf(key(3, 1, 5), N)).toBe(edgeKey(3, 1, 4, 'S'));
    expect(edgeOf(key(0, 1, 5), W)).toBe(NO_CELL);
    expect(edgeCells(edgeKey(3, 1, 4, 'E'))).toEqual([key(3, 1, 4), key(4, 1, 4)]);
  });

  test('chunks tile the map', () => {
    expect(allChunks()).toHaveLength(9);
    expect(chunkOf(17, 40)).toMatchObject({ cx: 1, cz: 2, x0: 16, x1: 31, z0: 32, z1: 47 });
  });
});
