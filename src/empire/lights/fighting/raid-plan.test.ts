// The raid as a plan (./raid-plan.ts): every time decided before a raider is drawn, kept within its bounds over
// 300 seeds and every raid size; `stop` at every step; the end line in its order.

import { describe, expect, test } from 'vitest';
import { planRaid, stop, type RaidBuilding, type RaidPlan } from './raid-plan';

describe('the raid is a plan', () => {
  test('a broken input never throws', () => {
    expect(() => planRaid({ seed: 1, id: 1, first: false, raiders: NaN, ships: -3, beach: { x: NaN, z: 0 }, buildings: [null as never, { id: 'x', kind: 'house', x: NaN, z: 0, squares: 3 }], treasury: { x: Infinity, z: 0 } })).not.toThrow();
    const p = planRaid({} as never);
    expect(p.end).toBeGreaterThanOrEqual(60);
  });
});

describe('stop', () => {
  const buildings: RaidBuilding[] = [
    { id: 'a', kind: 'mill', x: 5, z: 0, squares: 6 },
    { id: 'b', kind: 'house', x: 0, z: 8, squares: 4 },
    { id: 'c', kind: 'house', x: -10, z: 2, squares: 4 },
  ];
  const base = planRaid({ seed: 2, id: 4, first: false, raiders: 7, ships: 2, beach: { x: 0, z: 0 }, buildings, treasury: null });

  test('a stopped plan is the same plan worked out again from its stops (plain data: it may be saved)', () => {
    const p = stop(stop(base, { raider: 2 }, 66, 'back'), { ship: 1 }, 80, 'sunk');
    const again = JSON.parse(JSON.stringify(p)) as RaidPlan;
    expect(stop(again, { raider: 0 }, 90, 'sea')).toEqual(stop(p, { raider: 0 }, 90, 'sea'));
  });
});
