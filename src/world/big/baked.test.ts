// (Platform 44) The world written down as the beta is built is the very one a page makes: a kept Empire opened from the file, or
// without it, must stand on the same ground.
import '@/life/lights/towns/grow';
import { afterAll, expect, test } from 'vitest';
import { setMapSize, SIZE_X } from '@/core/grid';
import { packWorld, unpackWorld } from './baked';
import { EMPIRE_SIZE, generateEmpireWorld, LANDING } from './empire-world';

afterAll(() => setMapSize(48));

test('the world written down and read again is the same world, and a torn or other file is none', () => {
  const seed = 7, made = generateEmpireWorld(seed, { landing: LANDING }), file = packWorld(made, LANDING).buffer;
  setMapSize(48);
  const read = unpackWorld(file, seed, LANDING)!;
  expect(SIZE_X).toBe(EMPIRE_SIZE);
  // (In the same order too: the first piece found is the one a rule takes.)
  expect([...read.world.blocks]).toEqual([...made.world.blocks]);
  expect([...read.world.floors]).toEqual([...made.world.floors]);
  expect([...read.world.edges]).toEqual([...made.world.edges]);
  expect({ ...read.world, blocks: 0, floors: 0, edges: 0 }).toEqual({ ...made.world, blocks: 0, floors: 0, edges: 0 });
  for (const k of ['height', 'material', 'shelf'] as const) expect(Buffer.compare(read.terrain[k]!, made.terrain[k]!), k).toBe(0);
  expect(read.terrain.seed).toBe(made.terrain.seed);
  expect(JSON.stringify(read.plan)).toBe(JSON.stringify(made.plan));
  expect(read.ports!.length).toBe(made.ports!.length);
  for (const [i, p] of made.ports!.entries()) expect(read.ports![i]).toEqual(p);
  expect(unpackWorld(file, seed + 1, LANDING)).toBeNull();
  expect(unpackWorld(file, seed, LANDING - 1)).toBeNull();
  expect(unpackWorld(file.slice(0, file.byteLength - 4), seed, LANDING)).toBeNull();
  expect(unpackWorld(new TextEncoder().encode('<!doctype html>').buffer, seed, LANDING)).toBeNull();
});
