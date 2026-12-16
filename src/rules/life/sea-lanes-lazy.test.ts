// (Platform 24) The sea lane's distance field worked out only where it is read is, at every grid point, the field
// worked out whole: islands and scattered docks, on the island's map and in scan boxes of a bigger one.

import { afterAll, describe, expect, test } from 'vitest';
import { columnIndex, setMapSize, SIZE_X, SIZE_Z, withScanBox } from '@/core/grid';
import { rand } from '@/core/rand';
import { generateTerrain } from '@/terrain/terrain';
import { distanceFieldWhole, lazyField } from './sea-lanes.fact';

afterAll(() => setMapSize(48));

const REACH = 3 + 0.16 + 1;

/** Every grid point of the box and a ring round it, lazily (in a scattered order) against whole. */
function same(obstacle: Uint8Array, label: string): void {
  const whole = distanceFieldWhole(obstacle, REACH);
  const lazy = lazyField(obstacle, REACH);
  expect([lazy.i0, lazy.j0, lazy.w, lazy.h]).toEqual([whole.i0, whole.j0, whole.w, whole.h]);
  const n = whole.w * whole.h;
  // A scattered order: the lazy field's answers must not lean on which points were asked first.
  const step = 7919 % n || 1;
  let bad = 0;
  for (let k = 0, at = 0; k < n; k++, at = (at + step) % n) {
    const a = at % whole.w, b = Math.floor(at / whole.w);
    if (!Object.is(lazy.at(a, b), whole.at(a, b))) bad++;
  }
  expect(bad, label).toBe(0);
}

describe("the lane's field, lazily", () => {
  test('48-column islands with docks', () => {
    setMapSize(48);
    for (let s = 1; s <= 8; s++) {
      const t = generateTerrain(s, s % 2 ? 2 : 1);
      const o = new Uint8Array(SIZE_X * SIZE_Z);
      for (let i = 0; i < o.length; i++) if (t.height[i]! > 0 || rand(s, 'dock', i) < 0.02) o[i] = 1;
      same(o, `island ${s}`);
    }
  });

  test('a 160-column map, islands in scan boxes, docks outside them too', () => {
    setMapSize(48);
    const isl = [1, 2, 3].map((s) => generateTerrain(s + 30, 2));
    setMapSize(160);
    const o = new Uint8Array(SIZE_X * SIZE_Z);
    isl.forEach((p, k) => {
      const ox = 6 + k * 50, oz = 50 + k * 20;
      for (let z = 0; z < 48; z++) for (let x = 0; x < 48; x++) if (p.height[x + z * 48]! > 0) o[columnIndex(ox + x, oz + z)] = 1;
    });
    for (let i = 0; i < o.length; i++) if (rand(9, 'dock', i) < 0.01) o[i] = 1;
    // The map's edge reached by land.
    for (let z = 0; z < 20; z++) o[columnIndex(0, z)] = o[columnIndex(1, z)] = 1;
    same(o, 'whole map');
    for (const [x0, z0, x1, z1] of [[10, 50, 60, 100], [0, 0, 40, 40], [100, 80, 160, 160], [55, 60, 57, 63]] as const) withScanBox(x0, z0, x1, z1, () => same(o, `box ${x0},${z0}`));
  });
});
