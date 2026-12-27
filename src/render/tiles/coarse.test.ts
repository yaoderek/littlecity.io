import { afterEach, describe, expect, test } from 'vitest';
import { CELL_H, columnIndex, key, SEA_Y, setMapSize, SIZE_X, SIZE_Z } from '@/core/grid';
import { MAT, type Terrain } from '@/core/world';
import { vertexCount, type MeshData } from '@/gen/mesh';
import type { Structure } from '@/resolve/plan';
import { coarseTile } from './coarse';

const sea = (): Terrain => ({ seed: 1, height: new Uint8Array(SIZE_X * SIZE_Z), material: new Uint8Array(SIZE_X * SIZE_Z).fill(MAT.grass) });
const maxY = (m: { position: Float32Array | number[] }): number => {
  let y = -Infinity;
  for (let i = 1; i < m.position.length; i += 3) y = Math.max(y, m.position[i]!);
  return y;
};

describe('a coarse tile', () => {
  afterEach(() => setMapSize(48));

  test('open sea is exact: one sheet, error 0', () => {
    setMapSize(256);
    const t = coarseTile(64, 64, 64, 2, sea(), []);
    expect(t.error).toBe(0);
    expect(vertexCount(t.mesh)).toBe(6);
    expect(maxY(t.mesh)).toBeCloseTo(SEA_Y);
  });

  test('one raised column lifts its whole cell, and the cell is (step − 1)·√2 off', () => {
    setMapSize(256);
    const t0 = sea();
    t0.height[columnIndex(65, 65)] = 3;
    const t = coarseTile(64, 64, 64, 2, t0, []);
    expect(t.error).toBeCloseTo(Math.SQRT2);
    expect(maxY(t.mesh)).toBeCloseTo(3 * CELL_H);
    // The top of the 2 × 2 cell: 64..66 on both axes.
    const p = t.mesh.position;
    let xs = [Infinity, -Infinity];
    for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i + 1]! - 3 * CELL_H) < 1e-6) xs = [Math.min(xs[0]!, p[i]!), Math.max(xs[1]!, p[i]!)];
    expect(xs).toEqual([64, 66]);
  });

  test('a piece is one box per cell up to its top, standing on the land', () => {
    setMapSize(256);
    const cells = [key(70, 1, 70), key(70, 2, 70), key(70, 3, 70)];
    const s = { id: 'h', kind: 'house', color: 2, seed: 1, cells, edges: [], hash: 1 } as unknown as Structure;
    const t = coarseTile(64, 64, 64, 2, sea(), [s]);
    expect(maxY(t.mesh)).toBeCloseTo(4 * CELL_H);
    expect(t.error).toBeCloseTo(Math.SQRT2);
  });

  test("a wonder's pieces keep their own shape: an arch is not filled down to the ground", () => {
    setMapSize(256);
    const cells = [key(70, 5, 70), key(71, 5, 70)];
    const s = { id: 'h', kind: 'house', color: 2, seed: 1, cells, edges: [], hash: 1 } as unknown as Structure;
    const lowest = (m: MeshData): number => Math.min(...Array.from(m.position).filter((_, i) => i % 3 === 1 && m.position[i]! > SEA_Y + 0.01));
    expect(lowest(coarseTile(64, 64, 64, 2, sea(), [s], [[64, 64, 80, 80]]).mesh)).toBeCloseTo(5 * CELL_H);
    expect(lowest(coarseTile(64, 64, 64, 2, sea(), [s], [[90, 90, 99, 99]]).mesh)).toBeCloseTo(6 * CELL_H);
  });

  test('fewer vertices than the land column by column on rough ground', () => {
    setMapSize(256);
    const t0 = sea();
    for (let z = 0; z < SIZE_Z; z++) for (let x = 0; x < SIZE_X; x++) t0.height[columnIndex(x, z)] = (x * 7 + z * 13) % 5;
    const coarse = coarseTile(0, 0, 64, 2, t0, []);
    const finer = coarseTile(0, 0, 64, 1, t0, []);
    expect(finer.error).toBe(0);
    expect(vertexCount(coarse.mesh)).toBeLessThan(vertexCount(finer.mesh) / 2);
  });
});
