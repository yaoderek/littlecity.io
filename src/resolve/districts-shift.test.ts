// (Platform 33) A column newly built on, or no more: the districts as the whole chart divided again has them.
import { afterAll, beforeAll, expect, test } from 'vitest';
import { setMapSize, SIZE_X, SIZE_Z } from '@/core/grid';
import { DISTRICT_JOIN, DISTRICT_REACH, partition } from './districts';
import { shiftDistricts } from './districts-shift';

beforeAll(() => setMapSize(96));
afterAll(() => setMapSize(48));

const rand = (seed: number) => () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 2 ** 32);

test('column by column, one to three at a time, over islands near and far', () => {
  let told = 0, joins = 0, wrong = 0, moved = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const r = rand(seed * 977), n = SIZE_X * SIZE_Z, solid = new Uint8Array(n);
    // Islands, some within reach of each other, and piers out of them.
    for (let k = 0; k < 9 + seed; k++) {
      const cx = Math.floor(r() * SIZE_X), cz = Math.floor(r() * SIZE_Z), q = 1 + Math.floor(r() * 7);
      for (let z = Math.max(0, cz - q); z <= Math.min(SIZE_Z - 1, cz + q); z++)
        for (let x = Math.max(0, cx - q); x <= Math.min(SIZE_X - 1, cx + q); x++) if ((x - cx) ** 2 + (z - cz) ** 2 <= q * q * (0.6 + r() * 0.6)) solid[x + z * SIZE_X] = 1;
    }
    let was = partition(solid);
    for (let i = 0; i < 160; i++) {
      const cols = new Set<number>();
      const base = Math.floor(r() * n);
      for (let k = 0; k < 1 + (i % 3); k++) cols.add(Math.min(n - 1, base + k * (i % 2 ? 1 : SIZE_X)));
      for (const c of cols) solid[c] = solid[c] ? 0 : 1;
      const now = partition(solid);
      const got = shiftDistricts(was.list, was.owner, [...cols], (c) => solid[c] === 1, DISTRICT_JOIN, DISTRICT_REACH);
      if (!got) joins++;
      else {
        told++;
        const owner = was.owner.slice();
        got.owner.forEach((p, c) => (owner[c] = p));
        if (got.owner.size) moved++;
        if (Buffer.compare(Buffer.from(owner.buffer), Buffer.from(now.owner.buffer)) !== 0) wrong++;
        else {
          expect(got.list.map((d) => d.box)).toEqual(now.list.map((d) => d.box));
          expect(got.list.map((d) => [...d.own])).toEqual(now.list.map((d) => [...d.own]));
        }
      }
      was = now;
    }
  }
  expect(wrong).toBe(0);
  expect(told).toBeGreaterThan(300);
  expect(moved).toBeGreaterThan(200);
  expect(joins).toBeGreaterThan(20);
});

test('for a preview, a column with no shore near is a district of its own after the others, with the water round it', () => {
  const n = SIZE_X * SIZE_Z, solid = new Uint8Array(n);
  for (let z = 10; z < 20; z++) for (let x = 10; x < 20; x++) solid[x + z * SIZE_X] = 1;
  const was = partition(solid), cols = [60 + 60 * SIZE_X, 61 + 60 * SIZE_X];
  for (const c of cols) solid[c] = 1;
  const now = partition(solid), at = (c: number): boolean => solid[c] === 1;
  expect(shiftDistricts(was.list, was.owner, cols, at, DISTRICT_JOIN, DISTRICT_REACH)).toBeNull();
  const got = shiftDistricts(was.list, was.owner, cols, at, DISTRICT_JOIN, DISTRICT_REACH, true)!;
  expect(got.list.map((d) => d.box)).toEqual(now.list.map((d) => d.box));
  expect(got.list.map((d) => [...d.own])).toEqual(now.list.map((d) => [...d.own]));
  // (Taken away again it is not looked at: nobody previews that.)
  solid[cols[0]!] = 0;
  solid[cols[1]!] = 0;
  expect(shiftDistricts(now.list, now.owner, cols, at, DISTRICT_JOIN, DISTRICT_REACH, true)).toBeNull();
});
