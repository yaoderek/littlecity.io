import { afterEach, describe, expect, test } from 'vitest';
import { CELL_H, columnIndex, key, SEA_Y, setMapSize, SIZE_X, SIZE_Z } from '@/core/grid';
import { rand } from '@/core/rand';
import { MAT, type Terrain } from '@/core/world';
import { vertexCount, type MeshData } from '@/gen/mesh';
import type { Structure } from '@/resolve/plan';
import { coarseTile } from './coarse';
import { vectorLand, vectorTile } from './vector';

const sea = (): Terrain => ({ seed: 1, height: new Uint8Array(SIZE_X * SIZE_Z), material: new Uint8Array(SIZE_X * SIZE_Z).fill(MAT.grass) });
/** Islands of terraces (as a chart's: broad, with ragged coasts). */
function islands(seed: number): Terrain {
  const t = sea();
  for (let z = 0; z < SIZE_Z; z++)
    for (let x = 0; x < SIZE_X; x++) {
      const broad = 3 + 6 * Math.sin(x / 23 + seed) * Math.cos(z / 19 - seed);
      const level = Math.max(0, Math.round(broad + (rand(seed, x, z) < 0.15 ? 1 : 0)));
      t.height[columnIndex(x, z)] = level;
      t.material[columnIndex(x, z)] = level <= 1 ? MAT.sand : level >= 7 ? MAT.rock : MAT.grass;
    }
  return t;
}
/** The area of the mesh's upward faces at height y. */
function topArea(m: MeshData, y: number): number {
  const p = m.position;
  let a = 0;
  for (let i = 0; i < p.length; i += 9) {
    if (Math.abs(p[i + 1]! - y) > 1e-5 || Math.abs(p[i + 4]! - y) > 1e-5 || Math.abs(p[i + 7]! - y) > 1e-5) continue;
    const cr = (p[i + 3]! - p[i]!) * (p[i + 8]! - p[i + 2]!) - (p[i + 5]! - p[i + 2]!) * (p[i + 6]! - p[i]!);
    a += -cr / 2;
  }
  return a;
}

describe('a vector tile', () => {
  afterEach(() => setMapSize(48));

  test('open sea is exact: one sheet, error 0', () => {
    setMapSize(512);
    const t = vectorTile(128, 128, 128, 2, 2, sea(), []);
    expect(t.error).toBe(0);
    expect(vertexCount(t.land.mesh)).toBe(6);
    expect(t.pieces).toBeNull();
  });

  test('with no tolerance its plates cover the land exactly, every face up', () => {
    setMapSize(256);
    const t0 = sea();
    for (let z = 0; z < SIZE_Z; z++) for (let x = 0; x < SIZE_X; x++) t0.height[columnIndex(x, z)] = rand(2, x >> 2, z >> 2) < 0.4 ? 1 : 0;
    const v = vectorLand(64, 64, 128, 0, t0);
    let land = 0;
    for (let z = 64; z < 192; z++) for (let x = 64; x < 192; x++) land += t0.height[columnIndex(x, z)]!;
    expect(topArea(v.mesh, CELL_H)).toBeCloseTo(land, 6);
    expect(v.error).toBe(0);
    // Every plate faces up.
    const n = v.mesh.normal;
    for (let i = 0; i < n.length; i += 3) if (Math.abs(v.mesh.position[i + 1]! - CELL_H) < 1e-6 && Math.abs(n[i + 1]!) > 0.5) expect(n[i + 1]).toBeGreaterThan(0.99);
  });

  test('simplified, its error is within the tolerance, and it is much lighter than a coarse page grid of the same land', () => {
    setMapSize(512);
    const t0 = islands(3);
    for (const [side, tol, step] of [[128, 2, 4], [256, 4, 8]] as const) {
      const v = vectorLand(128, 128, side, tol, t0);
      expect(v.error).toBeLessThanOrEqual(tol);
      expect(v.error).toBeGreaterThan(0);
      const grid = coarseTile(128, 128, side, step, t0, []);
      expect(vertexCount(v.mesh)).toBeLessThan(vertexCount(grid.mesh));
    }
  });

  test('two tiles side by side cover the land as one would (no crack on the border)', () => {
    setMapSize(256);
    const t0 = islands(5);
    // One level: the plates' area of the two halves is the whole's, within what simplifying may move.
    for (let i = 0; i < t0.height.length; i++) t0.height[i] = t0.height[i]! > 2 ? 1 : 0;
    const whole = topArea(vectorLand(0, 0, 256, 0, t0).mesh, CELL_H);
    let halves = 0;
    for (const [x0, z0] of [[0, 0], [128, 0], [0, 128], [128, 128]]) halves += topArea(vectorLand(x0!, z0!, 128, 0, t0).mesh, CELL_H);
    expect(halves).toBeCloseTo(whole, 6);
  });

  test('the pieces stand on the land as boxes on its grid, and count in its error', () => {
    setMapSize(256);
    const t0 = sea();
    const cells = [key(70, 1, 70), key(70, 2, 70), key(70, 3, 70)];
    const s = { id: 9, kind: 'house', color: 2, seed: 1, cells, edges: [], hash: 1 } as unknown as Structure;
    const v = vectorTile(64, 64, 128, 2, 2, t0, [s]);
    expect(v.pieces).not.toBeNull();
    let top = -Infinity;
    for (let i = 1; i < v.pieces!.position.length; i += 3) top = Math.max(top, v.pieces!.position[i]!);
    expect(top).toBeCloseTo(4 * CELL_H);
    expect(v.error).toBeCloseTo(Math.SQRT2);
    expect(SEA_Y).toBeLessThan(CELL_H);
  });
});
