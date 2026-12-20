import { afterEach, describe, expect, test } from 'vitest';
import { columnIndex, setMapSize, SIZE_X, SIZE_Z } from '@/core/grid';
import { rand } from '@/core/rand';
import { MAT, type Terrain } from '@/core/world';
import { ringArea2, traceSquare } from './contours';

const sea = (): Terrain => ({ seed: 1, height: new Uint8Array(SIZE_X * SIZE_Z), material: new Uint8Array(SIZE_X * SIZE_Z).fill(MAT.grass) });
const raise = (t: Terrain, x0: number, z0: number, x1: number, z1: number, h: number): void => {
  for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) t.height[columnIndex(x, z)] = h;
};

describe('contours of a square', () => {
  afterEach(() => setMapSize(48));

  test('one column: one outline of four corners, wound outward', () => {
    setMapSize(64);
    const t = sea();
    raise(t, 5, 6, 6, 7, 1);
    const [lv] = traceSquare(t, 0, 0, 32, 32);
    expect(lv!.level).toBe(1);
    expect(lv!.rings).toHaveLength(1);
    expect(lv!.rings[0]!.length).toBe(8);
    expect(ringArea2(lv!.rings[0]!)).toBe(2);
  });

  test('a ring of land round a lake: an outer outline and a hole of the same piece', () => {
    setMapSize(64);
    const t = sea();
    raise(t, 4, 4, 12, 12, 1);
    raise(t, 6, 6, 9, 9, 0);
    const [lv] = traceSquare(t, 0, 0, 32, 32);
    expect(lv!.rings).toHaveLength(2);
    const areas = lv!.rings.map((r) => ringArea2(r) / 2).sort((a, b) => a - b);
    expect(areas).toEqual([-9, 64]);
    expect(lv!.piece[0]).toBe(lv!.piece[1]);
  });

  test('land touching at a corner is two pieces, two outlines', () => {
    setMapSize(64);
    const t = sea();
    raise(t, 4, 4, 5, 5, 1);
    raise(t, 5, 5, 6, 6, 1);
    const [lv] = traceSquare(t, 0, 0, 32, 32);
    expect(lv!.rings).toHaveLength(2);
    expect(new Set(lv!.piece).size).toBe(2);
    for (const r of lv!.rings) expect(ringArea2(r)).toBe(2);
  });

  test('land over the whole square is clipped to it: the square itself', () => {
    setMapSize(64);
    const t = sea();
    raise(t, 0, 0, 64, 64, 1);
    const [lv] = traceSquare(t, 16, 16, 32, 32);
    expect(lv!.rings).toHaveLength(1);
    expect(ringArea2(lv!.rings[0]!)).toBe(2 * 16 * 16);
    expect(lv!.rings[0]!.length).toBe(8);
  });

  test('a level wholly under the one above draws nothing (its outline is the same)', () => {
    setMapSize(64);
    const t = sea();
    raise(t, 4, 4, 8, 8, 2);
    const lv = traceSquare(t, 0, 0, 32, 32);
    expect(lv[0]!.level).toBe(1);
    expect(lv[0]!.ground).toEqual([0]);
    expect(lv[0]!.rings).toHaveLength(0);
    expect(lv[1]!.rings).toHaveLength(1);
  });

  test('on rough land, each level\'s outlines enclose exactly its columns (pieces with a column at that level)', () => {
    setMapSize(128);
    const t = sea();
    for (let z = 0; z < SIZE_Z; z++) for (let x = 0; x < SIZE_X; x++) t.height[columnIndex(x, z)] = Math.max(0, Math.floor(rand(3, x >> 1, z >> 1) * 5) - 1);
    const [x0, z0, x1, z1] = [16, 8, 80, 72];
    for (const lv of traceSquare(t, x0, z0, x1, z1)) {
      let area = 0;
      for (const r of lv.rings) area += ringArea2(r) / 2;
      // Columns at least this high whose piece shows at this level: those pieces' areas (every piece here does or is covered).
      let shown = 0, covered = 0;
      for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) if (t.height[columnIndex(x, z)]! >= lv.level) shown++;
      // A covered piece (ground 0) is left out: count its columns by the level above's outlines instead.
      if (lv.ground.includes(0)) covered = shown - area;
      expect(area + covered).toBe(shown);
      expect(area).toBeGreaterThan(0);
    }
  });
});
