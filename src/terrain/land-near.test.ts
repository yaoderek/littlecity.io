// (Platform 19) An island derived from the last one round the moved columns only (deriveTerrain's quick way, when
// only dry land moved) is the island worked out whole, byte for byte: by seeded chance, on generated islands with
// rivers, beaches and cliffs, dabs that stay dry and dabs that reach the water, one after another as a drag makes
// them.

import { afterAll, describe, expect, test } from 'vitest';
import { rand } from '@/core/rand';
import { setMapSize, SIZE_X, SIZE_Z } from '@/core/grid';
import type { Terrain } from '@/core/world';
import { deriveTerrain, LAND_MAX } from './land';
import { generateTerrain } from './terrain';
import { distanceFrom } from './noise';

afterAll(() => setMapSize(48));

/** A drag of `dabs` from (x, z); how many dabs kept to dry land (deriveTerrain's quick way) and how many were checked. */
function drag(base: Terrain, seed: number, dabs: number, x: number, z: number): { dry: number; checked: number } {
  const edits = new Map<number, number>();
  const heights = base.height.slice();
  let checked = 0, dry = 0;
  for (let k = 0; k < dabs; k++) {
    // Along a wandering line, a brush of one to three, up or down, now and then all the way to the water.
    x = Math.max(6, Math.min(SIZE_X - 7, x + Math.floor(rand(seed, 'dx', k) * 3) - 1));
    z = Math.max(6, Math.min(SIZE_Z - 7, z + Math.floor(rand(seed, 'dz', k) * 3) - 1));
    const up = rand(seed, 'up', k) < 0.45;
    const size = 1 + Math.floor(rand(seed, 'size', k) * 3);
    let wet = false;
    for (let dz = 0; dz < size; dz++) {
      for (let dx = 0; dx < size; dx++) {
        const i = x + dx + (z + dz) * SIZE_X;
        const v = Math.max(0, Math.min(LAND_MAX, heights[i]! + (up ? 1 : -1)));
        if ((v === 0) !== (heights[i] === 0)) wet = true;
        heights[i] = v;
        if (v === base.height[i]) edits.delete(i);
        else edits.set(i, v);
      }
    }
    const quick = deriveTerrain(base, new Map(edits));
    const whole = deriveTerrain(base, new Map(edits), true);
    expect(quick.height).toEqual(whole.height);
    // One compare of the whole table (an expect a column would be slow): the columns that differ, none.
    const differ: number[] = [];
    for (let i = 0; i < quick.material.length; i++) if (quick.material[i] !== whole.material[i]) differ.push(i);
    expect(differ, `seed ${seed} dab ${k}`).toEqual([]);
    checked++;
    if (!wet) dry++;
  }
  return { dry, checked };
}

describe('the quick island after a dab is the whole one', () => {
  test('on 48-column islands (the Free game), 12 drags of 40 dabs', () => {
    setMapSize(48);
    let dry = 0;
    for (let s = 1; s <= 12; s++) {
      const base = generateTerrain(s, s % 2 ? 2 : 1);
      const r = drag(base, s * 101, 40, 20, 20);
      expect(r.checked).toBe(40);
      dry += r.dry;
    }
    // Most dabs keep to dry land, the quick way; the rest reach the water and are worked out whole.
    expect(dry).toBeGreaterThan(200);
  });

  test('on a 160-column map of the same islands laid four times, 3 drags of 60 dabs', () => {
    setMapSize(160);
    for (let s = 1; s <= 3; s++) {
      // Four generated islands side by side (each made at 48 and copied in), with sea between and round them.
      setMapSize(48);
      const parts = [0, 1, 2, 3].map((k) => generateTerrain(s * 7 + k, 2));
      setMapSize(160);
      const height = new Uint8Array(160 * 160), material = new Uint8Array(160 * 160);
      parts.forEach((p, k) => {
        const ox = 16 + (k % 2) * 64, oz = 16 + Math.floor(k / 2) * 64;
        for (let z = 0; z < 48; z++)
          for (let x = 0; x < 48; x++) {
            height[ox + x + (oz + z) * 160] = p.height[x + z * 48]!;
            material[ox + x + (oz + z) * 160] = p.material[x + z * 48]!;
          }
      });
      const base: Terrain = { seed: s, height, material };
      const r = drag(base, s * 313, 60, 16 + 20 + (s % 2) * 64, 16 + 20);
      expect(r.checked).toBe(60);
      expect(r.dry).toBeGreaterThan(10);
    }
  });

  test('the sea within three steps of a walk over every column is the sea within a Manhattan distance of three', () => {
    // (Sand on a river bank near its mouth asked distanceFrom for this; the land rules now look at the 25 columns round.)
    setMapSize(64);
    for (let s = 0; s < 20; s++) {
      const sea = new Uint8Array(64 * 64);
      for (let i = 0; i < sea.length; i++) if (rand(s, 'sea', i) < 0.004 * (s + 1)) sea[i] = 1;
      const d = distanceFrom((i) => sea[i] === 1);
      const differ: number[] = [];
      for (let z = 0; z < 64; z++)
        for (let x = 0; x < 64; x++) {
          let near = false;
          for (let dz = -3; dz <= 3; dz++)
            for (let dx = -(3 - Math.abs(dz)); dx <= 3 - Math.abs(dz); dx++) {
              const nx = x + dx, nz = z + dz;
              if (nx >= 0 && nz >= 0 && nx < 64 && nz < 64 && sea[nx + nz * 64]) near = true;
            }
          const i = x + z * 64;
          if (near !== (d[i]! >= 0 && d[i]! <= 3)) differ.push(i);
        }
      expect(differ).toEqual([]);
    }
  });
});
