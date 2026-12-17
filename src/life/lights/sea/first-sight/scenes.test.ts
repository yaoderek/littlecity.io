// (Sea 31) The first-sight scenes open as the shell opens them: her ship at the helm just inside the wonder's sight,
// bow on it, that wonder not yet seen and every other one seen, so the helm's first look round is that wonder's.
import { beforeAll, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import { headingOf } from '@/empire/voyage/sailing';
import { wonderInSight, wondersSeen } from './first-sight';
import first from './first-sight.scene';
import great from './first-sight-great.scene';
import iron from './first-sight-iron.scene';

beforeAll(async () => {
  await loadContentRules();
});

test.each([
  [first, 'world-tree'],
  [iron, 'iron-city'],
  [great, 'great-lighthouse'],
] as const)('%s: at the helm within sight of it, bow on it, its look round next', (scene, id) => {
  const r = readyScene(scene.from, 7, 1_700_000_000_000, [], scene);
  expect(r.look).toMatchObject({ on: 'boat' });
  expect(scene.up).toBeDefined();
  const state = r.boot.state as Record<string, unknown>;
  const at = (state.voyage as { craft?: number; ships?: Record<string, { x: number; z: number; heading: number }> }) ?? {};
  const her = at.ships?.[String(at.craft)];
  expect(her).toBeDefined();
  const seen = wondersSeen(state.seaWondersSeen);
  const wonders = r.boot.plan.wonders ?? [];
  expect(seen).not.toContain(id);
  expect(seen.length).toBe(wonders.length - 1);
  const w = wonderInSight(wonders, her!.x, her!.z, () => null, (v) => seen.includes(v));
  expect(w?.id).toBe(id);
  const bow = (((headingOf(w!.x - her!.x, w!.z - her!.z) - her!.heading) % 360) + 540) % 360 - 180;
  expect(Math.abs(bow)).toBeLessThan(10);
}, 240_000);
