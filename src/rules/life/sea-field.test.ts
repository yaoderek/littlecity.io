// One world: a big map's sea field, worked out a tile at a time, reads exactly as the whole field does.
import { afterAll, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { generateOneWorld } from '@/townmaker/oneworld';
import { eagerSeaField, lazySeaField, obstacleColumns } from './ship-routes';

afterAll(() => setMapSize(48));

test('the lazy field equals the whole field everywhere', () => {
  setMapSize(96);
  const ow = generateOneWorld(2, 96, 1);
  const blocked = obstacleColumns(ow.terrain, ow.world.blocks.keys());
  const a = eagerSeaField(blocked), b = lazySeaField(blocked);
  for (let z = 0; z <= 96; z += 0.37) for (let x = 0; x <= 96; x += 0.41) expect(b.at(x, z)).toBe(a.at(x, z));
});

test('(Platform 23) a field borrowing a recent field\'s tiles reads as its own whole field, a few columns changed', () => {
  setMapSize(96);
  const ow = generateOneWorld(2, 96, 1);
  const blocked = obstacleColumns(ow.terrain, ow.world.blocks.keys());
  const first = lazySeaField(blocked);
  for (let z = 0; z <= 96; z += 0.5) for (let x = 0; x <= 96; x += 0.5) first.at(x, z);
  // A hull's columns moved: some words of the mask differ, most do not; one also past the last whole word.
  const next = blocked.slice();
  for (const [x, z] of [[40, 40], [41, 40], [70, 12], [95, 95]] as const) next[z * 96 + x] = 1 - next[z * 96 + x]!;
  const a = eagerSeaField(next), b = lazySeaField(next, first);
  for (let z = 0; z <= 96; z += 0.37) for (let x = 0; x <= 96; x += 0.41) expect(b.at(x, z)).toBe(a.at(x, z));
  // Not aligned to four bytes: read a column at a time, the same numbers.
  const shifted = new Uint8Array(next.length + 1);
  shifted.set(next, 1);
  const c = lazySeaField(shifted.subarray(1), first);
  for (let z = 0; z <= 96; z += 0.37) for (let x = 0; x <= 96; x += 0.41) expect(c.at(x, z)).toBe(a.at(x, z));
});
