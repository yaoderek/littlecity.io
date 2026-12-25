import { expect, test } from 'vitest';
import { clearest, roomBefore } from './wonder';

// (Slice 06, Derek 2026-12-25: the Colossus met with a fleet; the first shot went through the ironclad's funnel.)
const mid = { x: 0, z: 0 }, ways = [1, -1, 2, -2], eye = (m: number) => [[5 * m, 3, 60], [4 * m, 3, 55]] as const;
const pick = (ships: { x: number; z: number }[], land: (m: number) => number = () => 0): number => clearest(ways, land, (m) => roomBefore(eye(m), mid, ships));

test('the first eye keeps clear of her other ships, and of land', () => {
  expect(pick([])).toBe(1);
  expect(pick([{ x: 5, z: 54 }])).toBe(-1);
  expect(pick([{ x: 4, z: 54 }, { x: -4, z: 54 }])).toBe(2);
  expect(pick([{ x: 3, z: 54 }], (m) => (m === -1 ? 1 : 0))).toBe(2);
  // A ship astern of the eye, or far on beyond it, is no matter.
  expect(pick([{ x: 5, z: 70 }, { x: 0, z: 20 }])).toBe(1);
});
