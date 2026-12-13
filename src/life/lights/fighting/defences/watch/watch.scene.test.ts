// The `raid-watch` scene: at midday, a Tower and a Cannon by the landing, and within ten seconds a raid sets out.

import { afterAll, beforeAll, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { setBuildGate } from '@/world/world';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { openRaid } from '../../raiders/scene-testing';
import watch from './watch.rules';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

test('raid-watch: midday, a Tower and a Cannon; a raid within ten seconds', () => {
  const o = openRaid('raid-watch');
  expect(o.unreached).toBe(0);
  expect(o.sky.part).toBe('day');
  expect(Math.abs(o.sky.progress - 0.5)).toBeLessThan(0.05);
  const blocks = [...o.boot.world.blocks.entries()];
  const gun = blocks.find(([, b]) => b.kind === 'cannon');
  const tower = blocks.find(([, b]) => b.kind === 'tower');
  expect(gun && tower).toBeTruthy();
  expect(contentOf(o.run.empire, watch)?.kind.reach).toBe(12);
  expect(o.after).not.toBeNull();
  expect(o.after!).toBeLessThanOrEqual(10);
});
