// (Home 06a6) Who takes a tap: a square marked for building keeps it from whatever is drawn over it.
import { expect, test } from 'vitest';
import { CELL_H, key } from '@/core/grid';
import type { LifeStage } from '@/life/api';
import { onMarked } from './shore/pencil.system';
import { addTapKeeps, addTapTargets, tapAt } from './taps';

test('a find\'s hand over a marked square does not eat the tap: the square takes it; elsewhere the hand does', () => {
  const stage = {} as LifeStage;
  let acted = 0;
  addTapTargets(stage, () => [{ hit: () => 1, act: () => void acted++ }]);
  // The Orchard's plot at 10,10 to 14,12 on level 2; a tree already on 12,10.
  const st = {
    now: { entry: 'orchard', x0: 10, z0: 10, x1: 14, z1: 12, y: 2 * CELL_H },
    shape: { kinds: new Map([[key(12, 2, 10), 'tree']]) },
  } as unknown as Parameters<typeof onMarked>[0];
  addTapKeeps(stage, (o, d) => onMarked(st, o, d));
  const down = (x: number, z: number) => ({ origin: [x, 50, z] as const, dir: [0, -1, 0] as const });
  expect(tapAt(stage, down(10.5, 10.5))).toBe(false);
  expect(tapAt(stage, down(14.5, 12.5))).toBe(false);
  expect(acted).toBe(0);
  // Planted already, between the marks, or off the plot: the hand takes it.
  expect(tapAt(stage, down(12.5, 10.5))).toBe(true);
  expect(tapAt(stage, down(11.5, 10.5))).toBe(true);
  expect(tapAt(stage, down(30.5, 30.5))).toBe(true);
  expect(acted).toBe(3);
  // No Orchard pencilled: the hand takes it.
  st.now = null;
  expect(tapAt(stage, down(10.5, 10.5))).toBe(true);
});
