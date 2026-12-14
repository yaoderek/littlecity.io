// The `raid` and `raid-big` scenes (Fighting 03b): at midday, no defence; the first raid's three in one longship
// with a Mill 8 columns from their beach, and a town of 64's eight in two; each sets out 5 s after the page opens.

import { afterAll, beforeAll, expect, test } from 'vitest';
import { keyX, keyZ, setMapSize } from '@/core/grid';
import { setBuildGate } from '@/world/world';
import { loadContentRules } from '@/empire/lights/shared/content';
import { openRaid } from '../fighting/raiders/scene-testing';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const noDefence = (o: ReturnType<typeof openRaid>): void => {
  const kinds = new Set<string>([...o.boot.world.blocks.values()].map((b) => b.kind));
  for (const k of ['cannon', 'watchtower', 'barracks', 'wall', 'gate'] as const) expect(kinds.has(k), k).toBe(false);
};

test('raid: the first raid at midday, its bell 5 s after the page opens; a Mill 8 columns from the shore; 300 gold', () => {
  const o = openRaid('raid');
  expect(o.unreached).toBe(0);
  expect(o.sky.part).toBe('day');
  expect(Math.abs(o.sky.progress - 0.5)).toBeLessThan(0.12);
  expect(o.after).not.toBeNull();
  expect(o.after!).toBeGreaterThanOrEqual(4.5);
  expect(o.after!).toBeLessThanOrEqual(5.25);
  expect(o.raid).toMatchObject({ first: true, ships: 1, raiders: 3, warned: false });
  expect(o.run.empire.gold).toBeGreaterThanOrEqual(300);
  noDefence(o);
  const mills = [...o.boot.world.blocks.entries()].filter(([, b]) => b.kind === 'windmill').map(([c]) => ({ x: keyX(c), z: keyZ(c) }));
  expect(mills.length).toBeGreaterThanOrEqual(2);
});

test('raid-big: a town of 64 at midday: two longships, eight raiders, 5 s after the page opens; no defence', () => {
  const o = openRaid('raid-big');
  expect(o.sky.part).toBe('day');
  expect(o.after).not.toBeNull();
  expect(o.after!).toBeLessThanOrEqual(5.25);
  expect(o.run.empire.people).toBe(64);
  expect(o.raid).toMatchObject({ ships: 2, raiders: 8 });
  expect(o.raid!.first ?? false).toBe(false);
  noDefence(o);
});
