// A town that works together (Home 39): what a road joins, what size pays, and that no older town pays less.
import { afterAll, beforeAll, expect, test } from 'vitest';
import { columnIndex, key, setMapSize, type CellKey } from '@/core/grid';
import type { FloorKind } from '@/core/kinds';
import type { World } from '@/core/world';
import { Stage, town } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import { fieldBlocks } from '@/life/lights/home/bread/bread.rules';
import { setBuildGate } from '@/world/world';
import { joinedBy, roadTimes } from './roads';
import { SERVES } from './tuning';
import { shareOf, sizeTimes } from './works';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const at = (x: number, z: number, y = 1): CellKey => key(x, y, z);

test('a house counts by itself near a building, and further off where a road touches both: over steps and a pier, on every building of that road', () => {
  const floors = new Map<CellKey, FloorKind>(), blocks = new Map<CellKey, unknown>();
  for (let x = 2; x <= 10; x++) floors.set(at(x, 5), 'path');
  // Steps up at the end of it, and a path above; a Garden is no road.
  blocks.set(at(11, 5), { kind: 'stairs', rot: 0, seq: 1, color: 0 });
  floors.set(at(12, 5, 2), 'plaza');
  floors.set(at(3, 9), 'garden');
  // A dock at the other end.
  blocks.set(at(1, 5, 0), { kind: 'dock', rot: 0, seq: 2, color: 0 });
  const w = { floors, blocks } as unknown as World;
  const houses = [
    { id: 1, cells: [at(3, 4), at(3, 4, 2)] },
    { id: 2, cells: [at(12, 6, 2)] },
    { id: 3, cells: [at(1, 4, 0)] },
    { id: 4, cells: [at(5, 7)] }, // two squares off
    { id: 5, cells: [at(4, 4), at(5, 4)] },
    { id: 6, cells: [at(3, 8)] }, // on the Garden
  ];
  const sellers = [{ key: 'stall', kind: 'stall' as const, cells: [at(8, 6)] }, { key: 'mint', kind: 'mint' as const, cells: [at(9, 4)] }, { key: 'far', kind: 'shop' as const, cells: [at(20, 20)] }, { key: 'near', kind: 'inn' as const, cells: [at(1, 13)] }];
  const { by } = joinedBy(w, houses, sellers);
  // (4, on no road, is near the stall; 6 too.)
  expect([...by.get('stall')!.houses].sort()).toEqual([1, 2, 3, 4, 5, 6]);
  // No road at all: the house five squares off, none further.
  expect(by.get('near')).toEqual({ roads: [], houses: [6] });
  expect([...by.get('mint')!.houses].sort()).toEqual([1, 2, 3, 4, 5]);
  expect(by.has('far')).toBe(false);
  expect(roadTimes('mint', 4)).toBeCloseTo(1.2);
  expect(roadTimes('stall', 400)).toBeCloseTo(1 + 0.05 * SERVES.stall!);
  // A square lifted out of the middle: only what is this side of it, or near.
  floors.delete(at(6, 5));
  expect([...joinedBy(w, houses, sellers).by.get('mint')!.houses].sort()).toEqual([2, 4, 5]);
});

test('a field pays by its squares, the smallest as ever, and split in five less than the one; every size of a paddock costs its fence', () => {
  const row = (n: number): CellKey[] => Array.from({ length: n }, (_, i) => at(i % 10, Math.floor(i / 10)));
  expect([1, 4, 8, 100].map((n) => sizeTimes('wheat-field', row(n)))).toEqual([1, 1, 2, 25]);
  expect(sizeTimes('orchard', row(4))).toBe(1);
  expect(sizeTimes('stall', row(4))).toBe(1);
  const five = [0, 1, 2, 3, 4].reduce((n, i) => n + sizeTimes('wheat-field', row(20)) * shareOf('wheat-field', i), 0);
  expect(five).toBeLessThan(sizeTimes('wheat-field', row(100)));
  // Never less than a dock's levels paid.
  for (let n = 1; n < 40; n++) expect(sizeTimes('pier', row(n))).toBeGreaterThanOrEqual(n >= 16 ? 3 : n >= 8 ? 2 : 1);
});

test('what an older save laid stays as it was charged, there and back; a square more is at the new price', () => {
  for (let n = 0; n <= 120; n++) expect(fieldBlocks(n, 120)).toBe(Math.ceil(n / 4));
  expect(fieldBlocks(121, 120)).toBe(31);
  expect([4, 16, 18, 64, 70].map((n) => fieldBlocks(n))).toEqual([1, 4, 5, 28, 34]);
  for (let n = 0; n < 90; n++) expect(fieldBlocks(n + 1, 30)).toBeGreaterThanOrEqual(fieldBlocks(n, 30));
});

test('an older town opens with nothing lost, and earns no less', () => {
  const st = new Stage(7);
  town(st);
  const s = JSON.parse(JSON.stringify(st.e.snapshot())) as Record<string, unknown> & { content: Record<string, unknown> };
  if (s.content.bread) delete (s.content.bread as Record<string, unknown>).old;
  const [gold, blocks] = [st.e.gold, st.e.blocks];
  st.e = st.fresh(s);
  st.look();
  st.tick(0.1);
  expect([st.e.gold, st.e.blocks]).toEqual([gold, blocks]);
  for (const p of st.e.served!()) expect(p.houses.length).toBe(new Set(p.houses).size);
  expect(st.e.rate).toBeGreaterThan(0);
});

test('(Home 43) what the hand says a house will earn comes when it is laid, never less', () => {
  const st = new Stage(7);
  town(st);
  st.look();
  const { x: fx, z: fz } = { x: Math.floor(st.fire.x), z: Math.floor(st.fire.z) }, h = st.g.terrain.height;
  let laid = 0, brought = 0;
  for (let i = 0; i < 400 && laid < 12; i++) {
    const x = fx - 10 + (i % 20), z = fz - 10 + Math.floor(i / 20), y = h[columnIndex(x, z)]!, cell = key(x, y, z);
    if (!y || st.b.world.blocks.has(cell) || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => st.b.world.blocks.has(key(x + a!, y, z + b!)))) continue;
    const said = st.e.wouldEarn!([cell], 'house').gold, was = st.e.rate, stand = () => st.e.producers().map((p) => p.key).sort().join(), kinds = stand();
    if (!said) continue;
    st.b.block('house', x, y, z);
    if (!st.b.world.blocks.has(cell)) continue;
    st.look();
    if (stand() !== kinds) continue; // (it became part of another building)
    laid++;
    brought += st.e.rate - was;
    // (More, when a shop overtakes another of its kind by it.)
    expect(st.e.rate - was).toBeGreaterThan(said - 1e-6);
  }
  expect(laid).toBeGreaterThan(2);
  expect(brought).toBeGreaterThan(0);
});
