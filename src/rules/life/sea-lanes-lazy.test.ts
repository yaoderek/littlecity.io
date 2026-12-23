// (Platform 24) The sea lane's distance field worked out only where it is read is, at every grid point, the field
// worked out whole: islands and scattered docks, on the island's map and in scan boxes of a bigger one.

import { afterAll, describe, expect, test } from 'vitest';
import { columnIndex, key, setMapSize, SIZE_X, SIZE_Z, withScanBox } from '@/core/grid';
import type { Kind } from '@/core/kinds';
import { rand } from '@/core/rand';
import { generateTerrain } from '@/terrain/terrain';
import { computeLane, distanceFieldWhole, lazyField, type SeaLane } from './sea-lanes.fact';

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

describe('the lane read with what was kept of the land', () => {
  test('things built on the water one after another, on one land: each lane is the lane worked out from nothing', () => {
    setMapSize(160);
    const height = new Uint8Array(SIZE_X * SIZE_Z);
    setMapSize(48);
    const isl = generateTerrain(41, 2);
    setMapSize(160);
    for (let z = 0; z < 48; z++) for (let x = 0; x < 48; x++) height[columnIndex(56 + x, 56 + z)] = isl.height[x + z * 48]!;
    const shore: number[] = [];
    for (let z = 40; z < 120; z++)
      for (let x = 40; x < 120; x++) {
        const at = (r: number): boolean => [-r, 0, r].some((dz) => [-r, 0, r].some((dx) => height[columnIndex(x + dx, z + dz)]! > 0));
        if (height[columnIndex(x, z)] === 0 && (at(1) || at(3) || at(6))) shore.push(columnIndex(x, z));
      }
    const terrain = { seed: 3, height, material: new Uint8Array(height.length) };
    const plain = (l: SeaLane): unknown => ({ kind: l.kind, points: l.points, length: l.length, width: l.width });
    const kinds = new Map<number, Kind>();
    const seen = new Set<string>();
    for (let k = 0; k < 120; k++) {
      // On the water by the shore, where the lane goes round it; some are taken away again.
      const i = shore[Math.floor(rand(5, 'at', k) * shore.length)]!, x = i % SIZE_X, z = (i - x) / SIZE_X;
      if (rand(5, 'gone', k) < 0.45 && kinds.size) kinds.delete([...kinds.keys()][Math.floor(rand(5, 'which', k) * kinds.size)]!);
      else kinds.set(key(x, 0, z), 'dock');
      // (Now and then in a smaller scan box: what was kept is that box's.)
      const ask = (): [unknown, unknown] => [plain(computeLane(terrain, kinds)), plain(computeLane({ ...terrain }, kinds, false))];
      const [kept, worked] = k % 7 === 6 ? withScanBox(50, 50, 100, 104, ask) : ask();
      expect(kept, `step ${k}`).toEqual(worked);
      seen.add(JSON.stringify(kept));
    }
    expect(seen.size).toBeGreaterThan(20);
  });
});
