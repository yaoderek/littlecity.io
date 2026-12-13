// The `raid-thieves` scene: at midday, 300 gold and a keep 10 columns from the beach, and within ten seconds a
// skiff of two thieves sets out.

import { afterAll, beforeAll, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { setBuildGate } from '@/world/world';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { openRaid } from '../scene-testing';
import thieves from './gold-thieves.rules';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

test('raid-thieves: midday, 300 gold, a keep; a skiff of two within ten seconds', () => {
  const o = openRaid('raid-thieves');
  expect(o.unreached).toBe(0);
  expect(o.sky.part).toBe('day');
  expect(Math.abs(o.sky.progress - 0.5)).toBeLessThan(0.05);
  expect((o.boot.state.empire as { gold: number }).gold).toBe(300);
  expect([...o.boot.world.blocks.values()].filter((b) => b.kind === 'marble').length).toBeGreaterThanOrEqual(12);
  expect(o.after).not.toBeNull();
  expect(o.after!).toBeLessThanOrEqual(10);
  expect(o.raid).toMatchObject({ ships: 1, raiders: 2 });
  expect(contentOf(o.run.empire, thieves)?.of(o.raid!.id)).toBe(true);
});
