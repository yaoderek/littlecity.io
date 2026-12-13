// The `raid-red` scene: at midday, a keep and a Cannon by the shore, and within ten seconds three red longships
// of the Red Sails' set out.

import { afterAll, beforeAll, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { setBuildGate } from '@/world/world';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { openRaid } from '../scene-testing';
import redSails from './red-sails.rules';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

test('raid-red: midday, a keep and a Cannon; three red longships within ten seconds', () => {
  const o = openRaid('raid-red');
  expect(o.unreached).toBe(0);
  expect(o.sky.part).toBe('day');
  expect(Math.abs(o.sky.progress - 0.5)).toBeLessThan(0.05);
  const blocks = [...o.boot.world.blocks.values()];
  expect(blocks.some((b) => b.kind === 'cannon')).toBe(true);
  expect(blocks.filter((b) => b.kind === 'marble').length).toBeGreaterThanOrEqual(12);
  expect(o.after).not.toBeNull();
  expect(o.after!).toBeLessThanOrEqual(10);
  expect(o.raid).toMatchObject({ ships: 3, raiders: 12 });
  expect(contentOf(o.run.empire, redSails)?.of(o.raid!.id)).toBe(true);
});
