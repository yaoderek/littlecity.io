// The `raid-buckets` scene: at midday, a Fountain 5 columns from the Mill and no Cannon, and within ten seconds
// a raid sets out.

import { afterAll, beforeAll, expect, test } from 'vitest';
import { keyX, keyZ, setMapSize } from '@/core/grid';
import { setBuildGate } from '@/world/world';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { openRaid } from '../../raiders/scene-testing';
import buckets from './buckets.rules';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

test('raid-buckets: midday, a Fountain 5 columns from the Mill, no Cannon; a raid within ten seconds', () => {
  const o = openRaid('raid-buckets');
  expect(o.sky.part).toBe('day');
  expect(Math.abs(o.sky.progress - 0.5)).toBeLessThan(0.05);
  const blocks = [...o.boot.world.blocks.entries()];
  // (Fighting 26) None of hers: the forts' and wonders' far off keep theirs.
  const fire = o.boot.plan.landing.fire;
  expect(blocks.some(([c, b]) => b.kind === 'cannon' && Math.hypot(keyX(c) - fire.x, keyZ(c) - fire.z) < 40)).toBe(false);
  const fountain = blocks.find(([, b]) => b.kind === 'fountain');
  const mills = blocks.filter(([, b]) => b.kind === 'windmill');
  expect(fountain && mills.length > 0).toBeTruthy();
  const d = Math.min(...mills.map(([c]) => Math.hypot(keyX(c) - keyX(fountain![0]), keyZ(c) - keyZ(fountain![0]))));
  expect(Math.abs(d - 5)).toBeLessThanOrEqual(1);
  expect(contentOf(o.run.empire, buckets)?.kind.bell?.around).toBe(8);
  expect(o.after).not.toBeNull();
  expect(o.after!).toBeLessThanOrEqual(10);
});
