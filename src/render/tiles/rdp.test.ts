import { afterEach, describe, expect, test } from 'vitest';
import { columnIndex, setMapSize, SIZE_X, SIZE_Z } from '@/core/grid';
import { rand } from '@/core/rand';
import { MAT, type Terrain } from '@/core/world';
import { traceSquare } from './contours';
import { crossings, rdp, segDistance, segmentsMeet, simplifyLevel, simplifyRing, type Pt } from './rdp';

/** Blobs of land at a few levels. */
function blobs(seed: number): Terrain {
  const t: Terrain = { seed, height: new Uint8Array(SIZE_X * SIZE_Z), material: new Uint8Array(SIZE_X * SIZE_Z).fill(MAT.grass) };
  for (let z = 0; z < SIZE_Z; z++)
    for (let x = 0; x < SIZE_X; x++) {
      const broad = 2.5 + 2.5 * Math.sin(x / 9 + seed) * Math.cos(z / 7 - seed);
      t.height[columnIndex(x, z)] = Math.max(0, Math.round(broad + (rand(seed, x, z) < 0.2 ? 1 : 0)));
    }
  return t;
}
/** Distance from a point to a closed outline. */
const toRing = (px: number, pz: number, r: readonly number[]): number => {
  let d = Infinity;
  const n = r.length >> 1;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    d = Math.min(d, segDistance(px, pz, r[2 * i]!, r[2 * i + 1]!, r[2 * j]!, r[2 * j + 1]!));
  }
  return d;
};

describe('RDP on closed outlines', () => {
  afterEach(() => setMapSize(48));

  test('every corner dropped lies within the tolerance of the outline kept, and the error says how far', () => {
    setMapSize(128);
    const t = blobs(4);
    const x0 = 0, z0 = 0, x1 = 128, z1 = 128;
    const border = (x: number, z: number): boolean => x === x0 || x === x1 || z === z0 || z === z1;
    for (const tol of [1, 2, 4]) {
      let dropped = 0;
      for (const lv of traceSquare(t, x0, z0, x1, z1)) {
        for (const ring of lv.rings) {
          const s = simplifyRing(ring, tol, border);
          expect(s.dev).toBeLessThanOrEqual(tol + 1e-9);
          if (s.pts.length === 0) continue;
          dropped += (ring.length - s.pts.length) / 2;
          for (let i = 0; i < ring.length; i += 2) expect(toRing(ring[i]!, ring[i + 1]!, s.pts)).toBeLessThanOrEqual(s.dev + 1e-9);
        }
      }
      expect(dropped).toBeGreaterThan(0);
    }
  });

  test('corners on the tile\'s border are kept, so a neighbour\'s outline meets them', () => {
    setMapSize(128);
    const t = blobs(5);
    const x0 = 32, z0 = 32, x1 = 96, z1 = 96;
    const border = (x: number, z: number): boolean => x === x0 || x === x1 || z === z0 || z === z1;
    for (const lv of traceSquare(t, x0, z0, x1, z1)) {
      for (const ring of lv.rings) {
        const s = simplifyRing(ring, 8, border);
        const kept = new Set<string>();
        for (let i = 0; i < s.pts.length; i += 2) kept.add(`${s.pts[i]},${s.pts[i + 1]}`);
        for (let i = 0; i < ring.length; i += 2) if (border(ring[i]!, ring[i + 1]!) && s.pts.length > 0) expect(kept.has(`${ring[i]},${ring[i + 1]}`)).toBe(true);
      }
    }
  });

  test('no tolerance: the outline as it is', () => {
    const r = [0, 0, 3, 0, 3, 1, 4, 1, 4, 4, 0, 4];
    expect(simplifyRing(r, 0, () => false)).toEqual({ pts: r, dev: 0 });
  });

  test('a staircase within the tolerance becomes its diagonal', () => {
    // A right triangle with a stair of unit steps as its long side.
    const r: number[] = [0, 0, 8, 0];
    for (let i = 8; i > 0; i--) r.push(i, 8 - i + 1, i - 1, 8 - i + 1);
    const s = simplifyRing(r, 1, () => false);
    expect(s.pts.length / 2).toBeLessThanOrEqual(4);
    expect(s.dev).toBeLessThanOrEqual(1);
  });

  test('segments that cross or touch inside meet; segments that share an end do not', () => {
    expect(segmentsMeet(0, 0, 4, 4, 0, 4, 4, 0)).toBe(true);
    expect(segmentsMeet(0, 0, 4, 0, 2, 0, 2, 3)).toBe(true);
    expect(segmentsMeet(0, 0, 4, 0, 4, 0, 4, 3)).toBe(false);
    expect(segmentsMeet(0, 0, 4, 0, 0, 1, 4, 1)).toBe(false);
  });

  test('a level simplified hard has no outline crossing another or itself', () => {
    setMapSize(128);
    for (const seed of [6, 7, 8]) {
      const t = blobs(seed);
      const border = (x: number, z: number): boolean => x === 0 || x === 128 || z === 0 || z === 128;
      let retried = 0;
      for (const lv of traceSquare(t, 0, 0, 128, 128)) {
        const s = simplifyLevel(lv.rings, 6, border);
        retried += s.retried;
        expect(crossings(s.rings.filter((r) => r.length >= 6)).size).toBe(0);
        expect(s.dev).toBeLessThanOrEqual(6);
      }
      expect(retried).toBeGreaterThanOrEqual(0);
    }
  });

  test('the exact outlines never cross (the last resort is sound)', () => {
    setMapSize(128);
    const t = blobs(9);
    for (const lv of traceSquare(t, 0, 0, 128, 128)) expect(crossings(lv.rings).size).toBe(0);
  });
});

describe('(Platform 31) an open run simplified', () => {
  test('Ramer-Douglas-Peucker turns a staircase into its diagonal, and keeps a real corner', () => {
    const stairs: Pt[] = [];
    for (let i = 0; i < 10; i++) stairs.push([i, i], [i + 1, i]);
    stairs.push([10, 10]);
    expect(rdp(stairs, 0.8)).toEqual([[0, 0], [10, 10]]);
    expect(rdp([[0, 0], [5, 0], [5, 5]], 0.5)).toEqual([[0, 0], [5, 0], [5, 5]]);
  });
});
