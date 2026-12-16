// (Platform 19b) A sea lane kept from an earlier ask with the same obstacles in and round the scan box is the lane
// worked out, every time: by seeded chance, land raised and dug and pieces built in the box, round its edge and
// outside it, on the island's map and in scan boxes of a bigger one (a district's).

import { afterAll, describe, expect, test } from 'vitest';
import { key, setMapSize, SIZE_X, SIZE_Z, withScanBox } from '@/core/grid';
import type { Kind } from '@/core/kinds';
import { rand } from '@/core/rand';
import type { Terrain } from '@/core/world';
import { generateTerrain } from '@/terrain/terrain';
import { computeLane, laneWays, type SeaLane } from './sea-lanes.fact';

afterAll(() => setMapSize(48));

const plain = (l: SeaLane): unknown => ({ kind: l.kind, points: l.points, length: l.length, width: l.width });

function walk(t: Terrain, seed: number, steps: number, box: readonly [number, number, number, number] | null): void {
  const kinds = new Map<number, Kind>();
  const height = t.height.slice();
  const [bx0, bz0, bx1, bz1] = box ?? [0, 0, SIZE_X, SIZE_Z];
  for (let k = 0; k < steps; k++) {
    // In the box, on its edge, or just outside it; now and then nothing at all (asked again as it is).
    const x = Math.max(0, Math.min(SIZE_X - 1, bx0 - 2 + Math.floor(rand(seed, 'x', k) * (bx1 - bx0 + 4))));
    const z = Math.max(0, Math.min(SIZE_Z - 1, bz0 - 2 + Math.floor(rand(seed, 'z', k) * (bz1 - bz0 + 4))));
    const i = x + z * SIZE_X;
    const what = rand(seed, 'what', k);
    if (what < 0.3) height[i] = Math.min(10, height[i]! + 1);
    else if (what < 0.55) height[i] = 0;
    else if (what < 0.7) kinds.set(key(x, 0, z), 'dock');
    else if (what < 0.75) kinds.clear();
    const terrain = { seed: t.seed, height: height.slice(), material: t.material };
    const ask = (): [unknown, unknown] => [plain(computeLane(terrain, kinds)), plain(computeLane(terrain, kinds, false))];
    const [kept, worked] = box ? withScanBox(box[0], box[1], box[2], box[3], ask) : ask();
    expect(kept, `seed ${seed} step ${k}`).toEqual(worked);
  }
}

describe('the sea lane kept is the lane worked out', () => {
  test('on 48-column islands, 6 walks of 60 changes', () => {
    setMapSize(48);
    const kept = laneWays.kept;
    for (let s = 1; s <= 6; s++) walk(generateTerrain(s, 2), s * 13, 60, null);
    expect(laneWays.kept - kept).toBeGreaterThan(40);
  });

  test('on a 128-column map, islands in scan boxes: 3 walks of 60 changes', () => {
    setMapSize(48);
    const isl = [1, 2, 3].map((s) => generateTerrain(s + 20, 2));
    setMapSize(128);
    const kept = laneWays.kept;
    isl.forEach((p, k) => {
      const t: Terrain = { seed: k, height: new Uint8Array(128 * 128), material: new Uint8Array(128 * 128) };
      const ox = 10 + k * 30, oz = 40;
      for (let z = 0; z < 48; z++) for (let x = 0; x < 48; x++) t.height[ox + x + (oz + z) * 128] = p.height[x + z * 48]!;
      walk(t, k * 7 + 3, 60, [ox + 4, oz + 4, ox + 44, oz + 44]);
    });
    expect(laneWays.kept - kept).toBeGreaterThan(20);
  });
});
