// (Platform 19b) The passing ship's line kept from an earlier ask with the same obstacles near the map's edges is the
// line worked out, every time: by seeded chance, land raised and dug and pieces built near the edges and far from
// them, on the island's map and on a bigger one in scan boxes (a district's).

import { afterAll, describe, expect, test } from 'vitest';
import { key, setMapSize, SIZE_X, SIZE_Z, withScanBox } from '@/core/grid';
import type { Kind } from '@/core/kinds';
import { rand } from '@/core/rand';
import type { Terrain } from '@/core/world';
import type { Facts } from '@/resolve/facts/api';
import { generateTerrain } from '@/terrain/terrain';
import { passingLine, passingLineForTest, passingWays } from './L42.passing-sails.rule';

afterAll(() => setMapSize(48));

/** `steps` changes to a terrain and its pieces, each asked both ways. */
function walk(t: Terrain, seed: number, steps: number, box: readonly [number, number, number, number] | null, fresh = false): void {
  const kinds = new Map<number, Kind>();
  let height = t.height.slice();
  for (let k = 0; k < steps; k++) {
    // `fresh`: each change on the map as it was (one or two obstacles near the edges at a time, the lines open).
    if (fresh && k % 2 === 0) {
      height = t.height.slice();
      kinds.clear();
    }
    // Mostly near an edge (where the line runs), now and then anywhere.
    const nearEdge = rand(seed, 'edge', k) < 0.7;
    const side = Math.floor(rand(seed, 'side', k) * 4);
    const along = Math.floor(rand(seed, 'along', k) * SIZE_X);
    const off = Math.floor(rand(seed, 'off', k) * (nearEdge ? 18 : SIZE_X));
    const [x, z] = side === 0 ? [along, off] : side === 1 ? [off, along] : side === 2 ? [along, SIZE_Z - 1 - off] : [SIZE_X - 1 - off, along];
    const i = x + z * SIZE_X;
    const what = rand(seed, 'what', k);
    if (what < 0.4) height[i] = Math.min(10, height[i]! + 1);
    else if (what < 0.75) height[i] = 0;
    else if (what < 0.9) kinds.set(key(x, 0, z), 'dock');
    else kinds.clear();
    const f = { terrain: { seed: t.seed, height: height.slice(), material: t.material }, kinds } as unknown as Facts;
    const ask = (): [unknown, unknown] => [passingLine(f), passingLineForTest(f)];
    const [kept, worked] = box ? withScanBox(box[0], box[1], box[2], box[3], ask) : ask();
    expect(kept, `seed ${seed} step ${k}`).toEqual(worked);
  }
}

describe('the passing line kept is the line worked out', () => {
  test('on 48-column islands, 6 walks of 120 changes', () => {
    setMapSize(48);
    const kept = passingWays.kept;
    for (let s = 1; s <= 6; s++) walk(generateTerrain(s, 2), s * 31, 120, null);
    expect(passingWays.kept - kept).toBeGreaterThan(100);
  });

  test('on a 160-column map in scan boxes, 3 walks of 160 changes, a few at a time', () => {
    setMapSize(160);
    const kept = passingWays.kept;
    for (let s = 1; s <= 3; s++) {
      const t: Terrain = { seed: s, height: new Uint8Array(160 * 160), material: new Uint8Array(160 * 160) };
      for (let z = 24; z < 136; z++) for (let x = 24; x < 136; x++) if (rand(s, 'land', x, z) < 0.05) t.height[x + z * 160] = 1 + Math.floor(rand(s, 'h', x, z) * 4);
      walk(t, s * 71, 160, s === 2 ? null : [0, s * 12, 160, 160], true);
    }
    expect(passingWays.kept - kept).toBeGreaterThan(30);
  });
});
