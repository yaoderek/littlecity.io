// Platform 33: on a world of districts the birds (and what else reads a district once and keeps it) find what they would
// of the whole world's plan, whichever districts come and go.
import { afterEach, expect, test } from 'vitest';
import { columnIndex, DIR4, inColumnBounds, keyX, keyZ, setMapSize, SIZE_X } from '@/core/grid';
import { rand } from '@/core/rand';
import { createDistrictResolver, setDressFocus } from '@/resolve/districts';
import { partBox, shapeParts } from '@/resolve/parts';
import { damagedCells } from '@/resolve/ruins';
import type { Facts } from '@/resolve/facts/api';
import { planningMask } from '@/rules/life/berths.fact';
import { obstacleColumns, sameBytes } from '@/rules/life/ship-routes';
import { generateOneWorld } from '@/townmaker/oneworld';
import { yardsOf } from '../lights/pieces/yards';
import { columnTops, tallestNear, wrecked } from './town';

afterEach(() => {
  setDressFocus(null);
  setMapSize(48);
});

test('roofs, wrecks and yards are the same, district by district, as the whole world gives', () => {
  setMapSize(512);
  const ow = generateOneWorld(3, 512);
  const at = { x: 60, z: 60 };
  let clock = 0;
  setDressFocus({ at: () => at, lazyShapes: true, slice: { ms: 40, now: () => clock++ } });
  const r = createDistrictResolver(ow.terrain);
  let shape = r.update(ow.world);
  const seen = new Set<number>();
  const check = (): void => {
    // (A copy says nothing of its districts: read whole.)
    const whole = { ...shape };
    expect(shapeParts(whole)).toEqual([whole]);
    seen.add(shapeParts(shape).length);
    expect(columnTops(shape)).toEqual(columnTops(whole));
    for (let k = 0; k < 40; k++) {
      const x = rand(k, 'x') * SIZE_X, z = rand(k, 'z') * SIZE_X;
      expect(tallestNear(shape, x, z, 9)).toBe(tallestNear(whole, x, z, 9));
      const near = [...shape.structures.values()][Math.floor(rand(k, 's') * shape.structures.size)]!, b = near.cells[0]! & 63;
      expect(tallestNear(shape, b, z, 14, near.id)).toBe(tallestNear(whole, b, z, 14, near.id));
    }
    expect([...wrecked(shape)]).toEqual([...wrecked(whole)]);
    expect(yardsOf(shape)).toEqual(yardsOf(whole));
    // (What a ship plans round: every piece's column, and the water off every mooring.)
    const { terrain, kinds } = shape, mask = obstacleColumns(terrain, new Map(kinds));
    for (const s of shape.sockets) {
      if (s.type !== 'mooring' || s.dir === undefined) continue;
      const x = keyX(s.cell) + DIR4[s.dir]![0], z = keyZ(s.cell) + DIR4[s.dir]![1];
      if (inColumnBounds(x, z)) mask[columnIndex(x, z)] = 1;
    }
    expect(sameBytes(planningMask({ terrain, kinds, shape, shapeReady: true } as unknown as Facts, null), mask)).toBe(true);
    for (const p of shapeParts(shape)) {
      const [x0, z0, x1, z1] = partBox(p);
      expect(x0 <= x1 && z0 <= z1).toBe(true);
    }
  };
  check();
  for (let i = 0, handed = 0; i < 4000 && handed < 8; i++) {
    const got = r.poll();
    if (!got || got.shape === shape) continue;
    shape = got.shape;
    handed++;
    check();
  }
  expect(Math.max(...seen)).toBeGreaterThan(2);
  expect(damagedCells(ow.world)).toBe(damagedCells(ow.world));
}, 120_000);
