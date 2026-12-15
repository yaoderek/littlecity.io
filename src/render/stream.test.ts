import { describe, expect, test } from 'vitest';
import { allChunks, chunkAt, key, SIZE_X, SIZE_Z } from '@/core/grid';
import { MAT, type Terrain } from '@/core/world';
import { vertexCount } from '@/gen/mesh';
import type { Structure } from '@/resolve/plan';
import { chunkDistance, chunkKey, FAR, farHash, farTerrain, NEAR, silhouetteOf, streamPlan } from './stream';

const flat = (level: number): Terrain => ({
  seed: 1,
  height: new Uint8Array(SIZE_X * SIZE_Z).fill(level),
  material: new Uint8Array(SIZE_X * SIZE_Z).fill(MAT.grass),
});

const house = (id: string, x0: number, z0: number, w: number, h: number, y0 = 1): Structure => {
  const cells = [];
  for (let y = y0; y < y0 + h; y++) for (let z = z0; z < z0 + w; z++) for (let x = x0; x < x0 + w; x++) cells.push(key(x, y, z));
  return { id, kind: 'house', color: 2, seed: 1, cells: cells.sort((a, b) => a - b), edges: [], hash: 7 } as unknown as Structure;
};

describe('which chunks stream', () => {
  test('distance is to the nearest edge of the chunk, zero inside it', () => {
    const c = chunkAt(1, 1); // columns 16..31
    expect(chunkDistance(c, 20, 20)).toBe(0);
    expect(chunkDistance(c, 10, 20)).toBe(6);
    expect(chunkDistance(c, 35, 20)).toBe(3);
    expect(chunkDistance(c, 13, 12)).toBeCloseTo(5);
  });

  test('chunks within NEAR come in nearest first; full ones go back only beyond FAR', () => {
    const chunks = Array.from({ length: 12 }, (_, i) => chunkAt(i, 0));
    const { enter, leave } = streamPlan(chunks, new Set(), 8, 8);
    expect(enter.map((c) => c.cx)).toEqual(enter.map((c) => c.cx).sort((a, b) => a - b));
    expect(enter.every((c) => chunkDistance(c, 8, 8) <= NEAR)).toBe(true);
    expect(enter.length).toBe(chunks.filter((c) => chunkDistance(c, 8, 8) <= NEAR).length);
    expect(leave).toEqual([]);
    // Between NEAR and FAR a full chunk stays as it is: no flicker when she sails along the line.
    const between = chunks.find((c) => chunkDistance(c, 8, 8) > NEAR && chunkDistance(c, 8, 8) <= FAR)!;
    const beyond = chunks.find((c) => chunkDistance(c, 8, 8) > FAR)!;
    const full = new Set([chunkKey(chunks[0]!), chunkKey(between), chunkKey(beyond)]);
    const p = streamPlan(chunks, full, 8, 8);
    expect(p.leave).toEqual([chunkKey(beyond)]);
    expect(p.enter.some((c) => full.has(chunkKey(c)))).toBe(false);
  });
});

describe('the silhouette', () => {
  test('a block of a house is one box: inner faces culled, floor on the ground left out', () => {
    const s = house('h', 4, 4, 3, 2);
    const m = silhouetteOf([s], flat(1));
    // 9 columns × one run each; outer faces only: top 9 quads + 12 side quads (each 2 cells high, one box a run).
    expect(vertexCount(m)).toBe((9 + 12) * 6);
    // Far fewer than one box per cell (18 cells × 36).
    expect(vertexCount(m)).toBeLessThan(18 * 36);
  });

  test('two structures side by side hide the faces between them', () => {
    const a = silhouetteOf([house('a', 4, 4, 1, 1)], flat(1));
    const ab = silhouetteOf([house('a', 4, 4, 1, 1), house('b', 5, 4, 1, 1)], flat(1));
    expect(vertexCount(a)).toBe(5 * 6);
    expect(vertexCount(ab)).toBe(2 * 4 * 6);
  });

  test('far land: a flat chunk is its tops, a sea sheet and the world edge; the sea alone is a sheet', () => {
    const c = allChunks()[0]!;
    const land = farTerrain(c, flat(1));
    const sea = farTerrain(c, flat(0));
    expect(vertexCount(sea)).toBeGreaterThanOrEqual(6);
    // 256 tops, plus the sea sheet and the slab at the world's edge; no inner sides.
    expect(vertexCount(land)).toBeGreaterThanOrEqual(256 * 6 + 6);
    expect(vertexCount(land)).toBeLessThan(256 * 6 + 6 + 16 * 2 * 4 * 6 + 600);
  });

  test('the hash follows what it is drawn from', () => {
    const c = allChunks()[0]!;
    const t = flat(1);
    const s = house('h', 4, 4, 1, 1);
    expect(farHash(c, [s], t)).toBe(farHash(c, [s], t));
    expect(farHash(c, [s], t)).not.toBe(farHash(c, [], t));
    const t2 = flat(1);
    t2.height[0] = 2;
    expect(farHash(c, [s], t2)).not.toBe(farHash(c, [s], t));
  });
});
