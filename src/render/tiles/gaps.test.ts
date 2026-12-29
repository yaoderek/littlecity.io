import { afterEach, beforeEach, expect, test } from 'vitest';
import { CHUNK, setMapSize, SIZE_X } from '@/core/grid';
import { seaUnder } from './gaps';
import { tileKey } from './quadtree';

const was = SIZE_X;
beforeEach(() => setMapSize(1024));
afterEach(() => setMapSize(was));

test('the sea lies under each missing chunk and nowhere else, neighbours in one piece', () => {
  const at = [[3, 2], [5, 2], [4, 2], [9, 2], [0, 3]], mesh = seaUnder(at.map(([x, y]) => tileKey(0, x!, y!)).reverse());
  let area = 0;
  for (let i = 0; i < mesh.position.length; i += 9) {
    const p = (k: number, c: number): number => mesh.position[i + k * 3 + c]!;
    area += Math.abs((p(1, 0) - p(0, 0)) * (p(2, 2) - p(0, 2)) - (p(2, 0) - p(0, 0)) * (p(1, 2) - p(0, 2))) / 2;
    const x = (p(0, 0) + p(1, 0) + p(2, 0)) / 3, z = (p(0, 2) + p(1, 2) + p(2, 2)) / 3;
    expect(at).toContainEqual([Math.floor(x / CHUNK), Math.floor(z / CHUNK)]);
  }
  expect(area).toBeCloseTo(at.length * CHUNK * CHUNK);
  expect(mesh.position.length / 18).toBe(3);
  expect(seaUnder([]).position.length).toBe(0);
});
