import { expect, test } from 'vitest';
import { keysLift } from './invert';

test('W drops the nose and S lifts it; W held since before the flight does nothing till it is let go', () => {
  const f = {};
  expect(keysLift(f, 1)).toBe(0);
  expect(keysLift(f, 1)).toBe(0);
  expect(keysLift(f, 0)).toBe(0);
  expect(keysLift(f, 1)).toBe(-1);
  expect(keysLift({}, -1)).toBe(1);
});
