import { afterEach, expect, it } from 'vitest';
import { framesOf, slice } from './slices';

afterEach(() => framesOf(undefined));

it('a slice is as written at 60 a second and slower, and its share of a shorter frame', () => {
  expect(slice(4)).toBe(4);
  framesOf(1000 / 120);
  expect(slice(4)).toBeCloseTo(2, 6);
  framesOf(1000 / 30);
  expect(slice(4)).toBe(4);
  framesOf(0);
  expect(slice(4)).toBe(4);
});
