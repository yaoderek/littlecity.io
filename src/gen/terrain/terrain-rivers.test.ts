// (Platform 19) The river field kept from the last island when only dry land, or water far from every river, moved
// (riverField's quick way) is the field worked out whole, value for value: by seeded chance, on islands with rivers
// laid on a bigger map, drags of Dig and Raise that now and then reach the water, near the rivers and far from them.
// (Platform 19b) And the field worked out round a change near a river (dug into it, cut, a new mouth) is too.

import { afterAll, describe, expect, test } from "vitest";
import { rand } from "@/core/rand";
import { CHUNK, setMapSize, SIZE_X } from "@/core/grid";
import type { Terrain } from "@/core/world";
import { deriveTerrain, LAND_MAX } from "@/terrain/land";
import { generateTerrain } from "@/terrain/terrain";
import { MAT_RIVER } from "@/terrain/terrain2";
import { riverFieldForTest, riversLeft, riverWays } from "./terrain.gen";

afterAll(() => setMapSize(48));

const clone = (t: Terrain): Terrain => ({
  seed: t.seed,
  height: t.height.slice(),
  material: t.material.slice(),
});

describe("(Platform 22) a big map's river field, filled in where the chunks ask", () => {
  test("chunk by chunk, in a scattered order: each chunk's columns as the whole field, at once; and whole at the end", () => {
    for (let s = 1; s <= 3; s++) {
      const base = riverMap(s);
      const whole = riverFieldForTest(base, true)!;
      const t: Terrain = { ...base };
      const n = SIZE_X / CHUNK;
      const order = [...Array(n * n).keys()].sort((a, b) => rand(s, "order", a) - rand(s, "order", b));
      for (const k of order) {
        const cx = k % n, cz = Math.floor(k / n);
        const box = [cx * CHUNK - 3, cz * CHUNK - 3, cx * CHUNK + CHUNK + 2, cz * CHUNK + CHUNK + 2] as const;
        const f = riverFieldForTest(t, false, box)!;
        for (let z = Math.max(0, box[1]); z <= Math.min(SIZE_X - 1, box[3]); z++)
          for (let x = Math.max(0, box[0]); x <= Math.min(SIZE_X - 1, box[2]); x++)
            for (const g of ["riv", "fx", "fz"] as const) {
              const i = x + z * SIZE_X;
              if (f[g][i] !== whole[g][i]) expect(f[g][i], `seed ${s} chunk ${cx},${cz} ${g} at ${x},${z}`).toBe(whole[g][i]);
            }
      }
      expect(riversLeft(t)).toBe(0);
      const f = riverFieldForTest(t)!;
      for (const g of ["riv", "fx", "fz"] as const) expect(f[g]).toEqual(whole[g]);
    }
  });
});

describe("the river field kept is the field worked out whole", () => {
  test("3 maps of 160 columns, 80 dabs each", () => {
    const r = drags(3, 80, false);
    // Most of the dabs kept the field; the islands had rivers.
    expect(r.rivers).toBeGreaterThan(200);
    expect(r.kept).toBeGreaterThan(100);
  });

  test("(Platform 19b) dabs on the rivers, two levels deep: worked out round each, the same field", () => {
    const near = riverWays.near,
      whole = riverWays.whole;
    const r = drags(4, 120, true);
    expect(r.rivers).toBeGreaterThan(300);
    // Nearly every dab that moved the field was worked out round it, not whole.
    expect(riverWays.near - near).toBeGreaterThan(150);
    expect(riverWays.whole - whole).toBeLessThan((riverWays.near - near) / 4);
  });
});

/**
 * `maps` maps of four islands with rivers, `dabs` dabs on each: each field as riverField gives it against the field
 * worked out whole. `onRivers`: each dab within three columns of a river, two levels up or down.
 */
function drags(
  maps: number,
  dabs: number,
  onRivers: boolean,
): { kept: number; rivers: number } {
  let kept = 0,
    rivers = 0;
  for (let s = 1; s <= maps; s++) {
    const base = riverMap(s);
    const edits = new Map<number, number>();
    const heights = base.height.slice();
    let last = riverFieldForTest(base);
    const riverCols: number[] = [];
    for (let i = 0; i < base.material.length; i++)
      if (base.material[i] === MAT_RIVER) riverCols.push(i);
    for (let k = 0; k < dabs; k++) {
      // A dab of one to three columns anywhere on the islands: up or down, now and then to the water.
      const isl = Math.floor(rand(s, "isl", k) * 4);
      let x = 16 + (isl % 2) * 64 + 2 + Math.floor(rand(s, "x", k) * 44),
        z =
          16 + Math.floor(isl / 2) * 64 + 2 + Math.floor(rand(s, "z", k) * 44);
      if (onRivers) {
        const c =
          riverCols[Math.floor(rand(s, "river", k) * riverCols.length)]!;
        x = Math.max(
          6,
          Math.min(150, (c % SIZE_X) + Math.floor(rand(s, "rx", k) * 7) - 3),
        );
        z = Math.max(
          6,
          Math.min(
            150,
            Math.floor(c / SIZE_X) + Math.floor(rand(s, "rz", k) * 7) - 3,
          ),
        );
      }
      const size = 1 + Math.floor(rand(s, "size", k) * 3),
        up = rand(s, "up", k) < 0.4;
      for (let dz = 0; dz < size; dz++)
        for (let dx = 0; dx < size; dx++) {
          const i = x + dx + (z + dz) * SIZE_X;
          const v = Math.max(
            0,
            Math.min(
              LAND_MAX,
              heights[i]! + (up ? 1 : -1) * (onRivers ? 2 : 1),
            ),
          );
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
      for (const f of ["riv", "fx", "fz"] as const) {
        const differ: number[] = [];
        for (let i = 0; i < whole[f].length; i++)
          if (quick[f][i] !== whole[f][i]) differ.push(i);
        expect(differ, `seed ${s} dab ${k} ${f}`).toEqual([]);
      }
    }
  }
  return { kept, rivers };
}

/** (Platform 22) A 160 map with four islands that have rivers (the seed's first ones), 64 apart. */
function riverMap(s: number): Terrain {
    setMapSize(48);
    // Islands with rivers among the first seeds.
    const parts: Terrain[] = [];
    for (let k = 0; parts.length < 4 && k < 200; k++) {
      const t = generateTerrain(s * 1000 + k, 2);
      if (t.material.some((m) => m === MAT_RIVER)) parts.push(t);
    }
    setMapSize(160);
    const height = new Uint8Array(160 * 160),
      material = new Uint8Array(160 * 160);
    parts.forEach((p, k) => {
      const ox = 16 + (k % 2) * 64,
        oz = 16 + Math.floor(k / 2) * 64;
      for (let z = 0; z < 48; z++)
        for (let x = 0; x < 48; x++) {
          height[ox + x + (oz + z) * 160] = p.height[x + z * 48]!;
          material[ox + x + (oz + z) * 160] = p.material[x + z * 48]!;
        }
    });
    return { seed: s, height, material };
}
