// (Platform 19) The river field kept from the last island when only dry land, or water far from every river, moved
// (riverField's quick way) is the field worked out whole, value for value: by seeded chance, on islands with rivers
// laid on a bigger map, drags of Dig and Raise that now and then reach the water, near the rivers and far from them.

import { afterAll, describe, expect, test } from 'vitest';
import { rand } from '@/core/rand';
import { setMapSize, SIZE_X } from '@/core/grid';
import type { Terrain } from '@/core/world';
import { deriveTerrain, LAND_MAX } from '@/terrain/land';
import { generateTerrain } from '@/terrain/terrain';
import { MAT_RIVER } from '@/terrain/terrain2';
import { riverFieldForTest } from './terrain.gen';

afterAll(() => setMapSize(48));

const clone = (t: Terrain): Terrain => ({ seed: t.seed, height: t.height.slice(), material: t.material.slice() });

describe('the river field kept is the field worked out whole', () => {
  test('3 maps of 160 columns, 80 dabs each', () => {
    let kept = 0, rivers = 0;
    for (let s = 1; s <= 3; s++) {
      setMapSize(48);
      // Islands with rivers among the first seeds.
      const parts: Terrain[] = [];
      for (let k = 0; parts.length < 4 && k < 200; k++) {
        const t = generateTerrain(s * 1000 + k, 2);
        if (t.material.some((m) => m === MAT_RIVER)) parts.push(t);
      }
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
      const edits = new Map<number, number>();
      const heights = base.height.slice();
      let last = riverFieldForTest(base);
      for (let k = 0; k < 80; k++) {
        // A dab of one to three columns anywhere on the islands: up or down, now and then to the water.
        const isl = Math.floor(rand(s, 'isl', k) * 4);
        const x = 16 + (isl % 2) * 64 + 2 + Math.floor(rand(s, 'x', k) * 44), z = 16 + Math.floor(isl / 2) * 64 + 2 + Math.floor(rand(s, 'z', k) * 44);
        const size = 1 + Math.floor(rand(s, 'size', k) * 3), up = rand(s, 'up', k) < 0.4;
        for (let dz = 0; dz < size; dz++)
          for (let dx = 0; dx < size; dx++) {
            const i = x + dx + (z + dz) * SIZE_X;
            const v = Math.max(0, Math.min(LAND_MAX, heights[i]! + (up ? 1 : -1)));
            heights[i] = v;
            if (v === base.height[i]) edits.delete(i);
            else edits.set(i, v);
          }
        const t = deriveTerrain(base, new Map(edits));
        const quick = riverFieldForTest(t);
        const whole = riverFieldForTest(clone(t), true);
        if (quick && quick === last) kept++;
        if (whole) rivers++;
        last = quick;
        expect(!!quick, `seed ${s} dab ${k}`).toBe(!!whole);
        if (!quick || !whole) continue;
        for (const f of ['riv', 'fx', 'fz'] as const) {
          const differ: number[] = [];
          for (let i = 0; i < whole[f].length; i++) if (quick[f][i] !== whole[f][i]) differ.push(i);
          expect(differ, `seed ${s} dab ${k} ${f}`).toEqual([]);
        }
      }
    }
    // Most of the dabs kept the field; the islands had rivers.
    expect(rivers).toBeGreaterThan(200);
    expect(kept).toBeGreaterThan(100);
  });
});
