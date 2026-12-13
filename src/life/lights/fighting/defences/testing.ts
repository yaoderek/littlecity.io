// Helpers for the defences' tests (not a test file): a defence installed through `createEmpire`, and a small raid
// at a beach at (0, 0), the sea to −x. Owner: Fighting.

import { expect } from 'vitest';
import { createEmpire } from '@/empire/lights-api';
import type { DefenceRules } from '@/empire/lights/fighting/defence';
import type { RaidPlanInput } from '@/empire/lights/fighting/raid-plan';
import { contentOf } from '@/empire/lights/shared/content';
import { allDefences } from './index';

/** Installed in an empire through `createEmpire`, found by file name: its api tells its kind; saved, it loads again. */
export function installs(rules: DefenceRules): void {
  expect(allDefences()).toContain(rules);
  const e = createEmpire(1, null, 0, [rules]);
  expect(contentOf(e, rules)!.kind).toBe(rules.kind);
  const again = createEmpire(1, e.snapshot(), 0, [rules]);
  expect(contentOf(again, rules)!.kind).toBe(rules.kind);
}

/** A raid of `raiders` in `ships` at a beach at (0, 0), the sea to −x, on these buildings. */
export function raidOn(seed: number, buildings: RaidPlanInput['buildings'], raiders = 4, ships = 1): RaidPlanInput {
  return { seed, id: 3, first: false, raiders, ships, beach: { x: 0, z: 0 }, buildings, treasury: null };
}

export const FROM = { x: -60, z: 0 };
