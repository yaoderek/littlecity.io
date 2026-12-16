// (Platform 19) The districts' numbering worked out on the rows' runs (solidParts) is the one the look round each
// column gave (the old partition, copied here as it was): by seeded chance, on masks of scattered islets, coasts with
// gaps of every width up to past DISTRICT_JOIN, and a single column.

import { afterAll, describe, expect, test } from 'vitest';
import { rand } from '@/core/rand';
import { setMapSize, SIZE_X, SIZE_Z } from '@/core/grid';
import { DISTRICT_JOIN, solidParts } from './districts';

afterAll(() => setMapSize(48));

/** The old way: from each solid column not yet numbered, every solid column within JOIN, a 9 × 9 look round each. */
function lookRound(solid: Uint8Array): Int32Array {
  const n = SIZE_X * SIZE_Z;
  const owner = new Int32Array(n).fill(-1);
  const queue = new Int32Array(n);
  let parts = 0;
  for (let s = 0; s < n; s++) {
    if (!solid[s] || owner[s] !== -1) continue;
    let head = 0, tail = 0;
    owner[s] = parts;
    queue[tail++] = s;
    while (head < tail) {
      const c = queue[head++]!;
      const x = c % SIZE_X, z = (c / SIZE_X) | 0;
      for (let dz = -DISTRICT_JOIN; dz <= DISTRICT_JOIN; dz++) {
        const nz = z + dz;
        if (nz < 0 || nz >= SIZE_Z) continue;
        for (let dx = -DISTRICT_JOIN; dx <= DISTRICT_JOIN; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= SIZE_X) continue;
          const m = nx + nz * SIZE_X;
          if (!solid[m] || owner[m] !== -1) continue;
          owner[m] = parts;
          queue[tail++] = m;
        }
      }
    }
    parts++;
  }
  return owner;
}

function compare(solid: Uint8Array): number {
  const want = lookRound(solid);
  const got = new Int32Array(SIZE_X * SIZE_Z).fill(-1);
  const parts = solidParts(solid, got);
  const differ: number[] = [];
  for (let i = 0; i < got.length; i++) if (got[i] !== want[i]) differ.push(i);
  expect(differ).toEqual([]);
  return parts;
}

describe('the districts numbered on the runs', () => {
  test('scattered islets and specks, 30 masks at 160 columns', () => {
    setMapSize(160);
    let many = 0;
    for (let s = 0; s < 30; s++) {
      const solid = new Uint8Array(160 * 160);
      const density = 0.002 + rand(s, 'd') * 0.05;
      for (let i = 0; i < solid.length; i++) if (rand(s, 'c', i) < density) solid[i] = 1;
      // A few blobs with ragged edges.
      for (let b = 0; b < 6; b++) {
        const cx = Math.floor(rand(s, 'bx', b) * 160), cz = Math.floor(rand(s, 'bz', b) * 160), r = 2 + rand(s, 'br', b) * 14;
        for (let z = 0; z < 160; z++) for (let x = 0; x < 160; x++) if (Math.hypot(x - cx, z - cz) < r + rand(s, 'e', x, z) * 3) solid[x + z * 160] = 1;
      }
      if (compare(solid) > 5) many++;
    }
    expect(many).toBeGreaterThan(20);
  });

  test('gaps of 1 to 7 columns across, along and on the diagonal; one column; none; all', () => {
    setMapSize(64);
    for (let gap = 1; gap <= 7; gap++) {
      for (const [dx, dz] of [[1, 0], [0, 1], [1, 1], [1, -1]] as const) {
        const solid = new Uint8Array(64 * 64);
        const a = [20, 30], b = [20 + dx * gap, 30 + dz * gap];
        solid[a[0]! + a[1]! * 64] = 1;
        solid[b[0]! + b[1]! * 64] = 1;
        // And a line after b, then one more after a gap at the map's edge.
        for (let k = 1; k < 5; k++) solid[b[0]! + dx * k + (b[1]! + dz * k) * 64] = 1;
        solid[63 + 63 * 64] = 1;
        solid[63 - gap + 63 * 64] = 1;
        compare(solid);
      }
    }
    const one = new Uint8Array(64 * 64);
    one[0] = 1;
    expect(compare(one)).toBe(1);
    expect(compare(new Uint8Array(64 * 64))).toBe(0);
    expect(compare(new Uint8Array(64 * 64).fill(1))).toBe(1);
  });
});
