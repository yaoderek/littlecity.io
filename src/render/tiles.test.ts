import { describe, expect, test } from 'vitest';
import { columnIndex, SIZE_X, SIZE_Z, allChunks } from '@/core/grid';
import { MAT, type Terrain } from '@/core/world';
import { farTerrain } from './stream';
import { area2, decimate, LEVELS, outlines, rdp, rdpLoop, tileMesh, withHoles, type Pt } from './tiles';

const grid = (rows: string[]): { set: Uint8Array; w: number; h: number } => {
  const h = rows.length, w = rows[0]!.length;
  const set = new Uint8Array(w * h);
  rows.forEach((r, j) => [...r].forEach((c, i) => (set[i + j * w] = c === '#' ? 1 : 0)));
  return { set, w, h };
};

describe('(Platform 31) vector tiles', () => {
  test('a ring is one outline with one hole; the set cells are on each loop’s left', () => {
    const { set, w, h } = grid(['#####', '#...#', '#...#', '#####']);
    const loops = outlines(set, w, h);
    expect(loops.length).toBe(2);
    const shapes = withHoles(loops);
    expect(shapes.length).toBe(1);
    expect(shapes[0]!.holes.length).toBe(1);
    expect(area2(shapes[0]!.outer)).toBe(2 * 20);
    expect(area2(shapes[0]!.holes[0]!)).toBe(-2 * 6);
    // Only corners are kept: the outer outline is four points.
    expect(shapes[0]!.outer.length).toBe(4);
  });

  test('two cells touching at a corner stay two outlines', () => {
    const { set, w, h } = grid(['#.', '.#']);
    const loops = outlines(set, w, h);
    expect(loops.length).toBe(2);
    expect(loops.every((l) => area2(l) === 2)).toBe(true);
  });

  test('Ramer-Douglas-Peucker turns a staircase into its diagonal, and keeps a real corner', () => {
    const stairs: Pt[] = [];
    for (let i = 0; i < 10; i++) stairs.push([i, i], [i + 1, i]);
    stairs.push([10, 10]);
    expect(rdp(stairs, 0.8)).toEqual([[0, 0], [10, 10]]);
    expect(rdp([[0, 0], [5, 0], [5, 5]], 0.5)).toEqual([[0, 0], [5, 0], [5, 5]]);
    const square: Pt[] = [[0, 0], [0, 4], [4, 4], [4, 0]];
    expect(rdpLoop(square, 0.5).length).toBe(4);
  });

  test('decimation keeps each block’s highest column and its ground', () => {
    const t = flat();
    t.height[columnIndex(10, 11)] = 5;
    t.material[columnIndex(10, 11)] = MAT.rock;
    const d = decimate(t, 8, 8, 16, 4);
    expect(d.w).toBe(4);
    expect(d.height[0 + 0 * 4]).toBe(5);
    expect(d.ground[0]).toBe(MAT.rock);
  });

  test('a tile of a round island at the coarser levels is a fraction of the silhouettes’ vertices', () => {
    const t = flat();
    for (let z = 0; z < 256; z++)
      for (let x = 0; x < 256; x++) {
        const r = Math.hypot(x - 128, z - 128);
        if (r < 100) {
          t.height[columnIndex(x, z)] = Math.max(1, Math.min(6, Math.round((100 - r) / 15)));
          t.material[columnIndex(x, z)] = r > 95 ? MAT.sand : MAT.grass;
        }
      }
    const chunks = allChunks().filter((c) => c.x0 < 256 && c.z0 < 256);
    let fine = 0;
    for (const c of chunks) fine += farTerrain(c, t).position.length / 3;
    const l2 = tileMesh(t, 0, 0, LEVELS[1]!, []);
    const v = l2.land.position.length / 3;
    expect(v).toBeGreaterThan(0);
    expect(v).toBeLessThan(fine / 4);
  });
});

function flat(): Terrain {
  return { seed: 1, height: new Uint8Array(SIZE_X * SIZE_Z), material: new Uint8Array(SIZE_X * SIZE_Z) };
}
