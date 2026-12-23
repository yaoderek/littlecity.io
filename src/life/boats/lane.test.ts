// Platform 33: on a big world the little boats keep their lane while what is built stands clear of it.
import { afterEach, expect, test, vi } from 'vitest';
import { columnIndex, key, setMapSize, SIZE_X, SIZE_Z, type CellKey } from '@/core/grid';
import type { Kind } from '@/core/kinds';
import { createFacts, type Facts } from '@/resolve/facts/api';
import { BIG_LANE_STALE_MS, laneOf } from './lane';

afterEach(() => {
  vi.restoreAllMocks();
  setMapSize(48);
});

test('a pier far from the lane leaves it as it is; one on it has it made again', () => {
  setMapSize(512);
  let clock = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => (clock += 2 * BIG_LANE_STALE_MS));
  const height = new Uint8Array(SIZE_X * SIZE_Z);
  for (let z = 236; z < 276; z++) for (let x = 236; x < 276; x++) height[columnIndex(x, z)] = 1;
  const terrain = { height, seed: 4 };
  const facts = (cells: readonly CellKey[]): Facts => createFacts({ world: { seed: 4, blocks: new Map() }, terrain, kinds: new Map<CellKey, Kind>(cells.map((c) => [c, 'dock'])) } as unknown as Parameters<typeof createFacts>[0]);
  const first = laneOf(facts([]));
  expect(first.kind).not.toBe('none');
  // (The shore's own pier, and one out by the map's edge.)
  const p = first.at(first.length / 3);
  const off = [key(276, 0, 256), key(12, 0, 12)].filter((c) => c !== undefined);
  expect(laneOf(facts(off))).toBe(first);
  expect(laneOf(facts([]))).toBe(first);
  const on = laneOf(facts([key(Math.floor(p.x), 0, Math.floor(p.z))]));
  expect(on).not.toBe(first);
});
