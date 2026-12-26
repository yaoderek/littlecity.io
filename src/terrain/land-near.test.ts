// (Platform 19) An island derived from the last one round the moved columns only (deriveTerrain's quick way; since
// Platform 19b also when water came or went) is the island worked out whole, byte for byte: by seeded chance, on generated islands with
// rivers, beaches and cliffs, dabs that stay dry and dabs that reach the water, one after another as a drag makes
// them.

import { afterAll, describe, expect, test } from 'vitest';
import { rand } from '@/core/rand';
import { setMapSize, SIZE_X, SIZE_Z } from '@/core/grid';
import type { Terrain } from '@/core/world';
import { MAT } from '@/core/world';
import { deriveTerrain, deriveWays, LAND_MAX, MAT_POND } from './land';
import { MAT_RIVER } from './terrain2';
import { generateTerrain } from './terrain';
import { components, componentsSteps, distanceFrom } from './noise';

afterAll(() => setMapSize(48));

/** What a drag's dabs did: how many kept to dry land, were checked, and were worked out the quick way; waters changed. */
interface Dragged {
  dry: number;
  checked: number;
  quick: number;
  /** Columns that became pond, or stopped being one; became river, or stopped being one. */
  ponds: number;
  rivers: number;
}

/**
 * A drag of `dabs` from (x, z); how many dabs kept to dry land and how many were checked. `deep`: a dab moves the
 * ground two levels, so it reaches the water and leaves it more often (Platform 19b, the water's quick way).
 */
function drag(base: Terrain, seed: number, dabs: number, x: number, z: number, deep = false): Dragged {
  const edits = new Map<number, number>();
  const heights = base.height.slice();
  let checked = 0, dry = 0, quick = 0, ponds = 0, rivers = 0;
  let last = base.material;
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
        const v = Math.max(0, Math.min(LAND_MAX, heights[i]! + (up ? 1 : -1) * (deep ? 2 : 1)));
        if ((v === 0) !== (heights[i] === 0)) wet = true;
        heights[i] = v;
        if (v === base.height[i]) edits.delete(i);
        else edits.set(i, v);
      }
    }
    const near = deriveWays.near;
    const island = deriveTerrain(base, new Map(edits));
    if (deriveWays.near > near) quick++;
    const whole = deriveTerrain(base, new Map(edits), true);
    expect(island.height).toEqual(whole.height);
    // One compare of the whole table (an expect a column would be slow): the columns that differ, none.
    const differ: number[] = [];
    for (let i = 0; i < island.material.length; i++) if (island.material[i] !== whole.material[i]) differ.push(i);
    expect(differ, `seed ${seed} dab ${k}`).toEqual([]);
    for (let i = 0; i < last.length; i++) {
      const a = last[i], b = whole.material[i];
      if ((a === MAT_POND) !== (b === MAT_POND)) ponds++;
      if ((a === MAT_RIVER) !== (b === MAT_RIVER) && heights[i] === 0) rivers++;
    }
    last = whole.material;
    checked++;
    if (!wet) dry++;
  }
  return { dry, checked, quick, ponds, rivers };
}

/**
 * (Platform 19b) The island with water of the generator's own shut in by its land, as the big chart has: a lake (sea
 * water's material) and an inland river (a river's), each a blob of `r` round a point inland. Returns the points.
 */
function withLakes(t: Terrain, seed: number, r = 2): [number, number][] {
  const out: [number, number][] = [];
  for (let k = 0; k < 6 && out.length < 2; k++) {
    const x = 12 + Math.floor(rand(seed, 'lx', k) * (SIZE_X - 24)), z = 12 + Math.floor(rand(seed, 'lz', k) * (SIZE_Z - 24));
    let dry = true;
    for (let dz = -r - 2; dz <= r + 2; dz++) for (let dx = -r - 2; dx <= r + 2; dx++) if (t.height[x + dx + (z + dz) * SIZE_X] === 0) dry = false;
    if (!dry) continue;
    const mat = out.length === 0 ? MAT.water : MAT_RIVER;
    for (let dz = -r; dz <= r; dz++)
      for (let dx = -r; dx <= r; dx++) {
        if (out.length === 1 && Math.abs(dx) > 0) continue;
        t.height[x + dx + (z + dz) * SIZE_X] = 0;
        t.material[x + dx + (z + dz) * SIZE_X] = mat;
      }
    out.push([x, z]);
  }
  return out;
}

/** A land column beside the sea, near (x, z): where a drag at the shore starts. */
function shoreNear(t: Terrain, x: number, z: number): [number, number] {
  for (let r = 0; r < SIZE_X; r++) {
    for (let dz = -r; dz <= r; dz++) {
      for (let dx = -r; dx <= r; dx++) {
        const cx = x + dx, cz = z + dz;
        if (cx < 7 || cz < 7 || cx >= SIZE_X - 8 || cz >= SIZE_Z - 8) continue;
        const i = cx + cz * SIZE_X;
        if (t.height[i] === 0) continue;
        if (t.height[i + 1] === 0 || t.height[i - 1] === 0 || t.height[i + SIZE_X] === 0 || t.height[i - SIZE_X] === 0) return [cx, cz];
      }
    }
  }
  return [x, z];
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

  test('(Platform 19b) at the shore, dabs that reach the water and leave it: the quick way, the same island', () => {
    setMapSize(48);
    let checked = 0, quick = 0, ponds = 0, rivers = 0;
    for (let s = 1; s <= 16; s++) {
      const base = generateTerrain(s, s % 2 ? 2 : 1);
      for (const [x0, z0] of [[12, 12], [34, 30], [24, 10]] as const) {
        const [x, z] = shoreNear(base, x0, z0);
        const r = drag(base, s * 977 + x0, 50, x - 1, z - 1, s % 3 !== 0);
        checked += r.checked;
        quick += r.quick;
        ponds += r.ponds;
        rivers += r.rivers;
      }
    }
    expect(checked).toBe(16 * 3 * 50);
    // Nearly every dab the quick way (a dab that makes water and dry land at once is worked out whole), and ponds made
    // and joined to the sea, rivers dug and cut, on the way.
    expect(quick).toBeGreaterThan(checked * 0.9);
    expect(ponds).toBeGreaterThan(50);
    expect(rivers).toBeGreaterThan(50);
  });

  test('(Platform 19b) round lakes and inland rivers of the generator\'s own: the quick way, the same island', () => {
    setMapSize(48);
    let checked = 0, quick = 0;
    for (let s = 1; s <= 16; s++) {
      const base = generateTerrain(s, s % 2 ? 2 : 1);
      const lakes = withLakes(base, s);
      for (const [x, z] of lakes) {
        // From beside the lake (now and then into it, filling it, cutting it, joining it to the sea).
        const r = drag(base, s * 389 + x, 40, x - 3, z - 3, s % 2 === 0);
        checked += r.checked;
        quick += r.quick;
      }
      const [x, z] = shoreNear(base, 24, 24);
      const r = drag(base, s * 17, 40, x - 1, z - 1, true);
      checked += r.checked;
      quick += r.quick;
    }
    expect(checked).toBeGreaterThan(16 * 40 * 2);
    expect(quick).toBeGreaterThan(checked * 0.9);
  });

  test('(Platform 19b) the first dab keeps the generator\'s lakes and inland rivers as they are', () => {
    setMapSize(48);
    const base = generateTerrain(3, 2);
    const lakes = withLakes(base, 3);
    expect(lakes.length).toBe(2);
    const [x, z] = shoreNear(base, 24, 24);
    const i = x + z * SIZE_X;
    const t = deriveTerrain(base, new Map([[i, base.height[i]! + 1]]), true);
    for (const [lx, lz] of lakes) expect(t.material[lx + lz * SIZE_X]).toBe(base.material[lx + lz * SIZE_X]);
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

test('(Platform 33) the map’s parts found a few columns at a time are those found at once', () => {
  setMapSize(48);
  const t = generateTerrain(5);
  for (const wet of [true, false]) {
    const inSet = (i: number): boolean => (t.height[i] === 0) === wet;
    const steps = componentsSteps(inSet, 7);
    let r = steps.next(), n = 0;
    for (; !r.done; r = steps.next()) n++;
    expect(r.value).toEqual(components(inSet));
    expect(n).toBeGreaterThan(300);
  }
});

test('an Empire\'s island keeps the chart\'s sea (its depths, warmth, snow line) once she shapes the land', () => {
  const g = generateTerrain(5, 2), base: Terrain = { ...g, shelf: new Uint8Array(g.height.length) }, i = base.height.findIndex((h) => h > 1);
  const t = deriveTerrain(base, new Map([[i, base.height[i]! - 1]]));
  expect(t).not.toBe(base);
  expect(t.shelf).toBe(base.shelf);
});
