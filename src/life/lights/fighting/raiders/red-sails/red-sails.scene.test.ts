// The `raid-red` scene: at midday, a keep and a Cannon by the shore, and within ten seconds three red longships
// of the Red Sails' set out.

import { afterAll, beforeAll, expect, test } from 'vitest';
import { keyX, keyZ, setMapSize } from '@/core/grid';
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
  expect(o.sky.part).toBe('day');
  expect(Math.abs(o.sky.progress - 0.5)).toBeLessThan(0.05);
  // (Fighting 26) Both by her own fire: a fort's Cannon far off was taken for hers, the keep and the view laid there, and
  // no raid sets out while she looks away from home.
  const fire = o.boot.plan.landing.fire;
  const home = [...o.boot.world.blocks].filter(([c]) => Math.hypot(keyX(c) - fire.x, keyZ(c) - fire.z) < 40).map(([, b]) => b);
  expect(home.some((b) => b.kind === 'cannon')).toBe(true);
  expect(home.filter((b) => b.kind === 'marble').length).toBeGreaterThanOrEqual(12);
  expect(o.after).not.toBeNull();
  expect(o.after!).toBeLessThanOrEqual(10);
  expect(o.raid).toMatchObject({ ships: 3, raiders: 12 });
  expect(contentOf(o.run.empire, redSails)?.of(o.raid!.id)).toBe(true);
});
