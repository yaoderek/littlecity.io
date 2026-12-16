// (Slice 04d) "Autumn, Year 1": the season and the year's count from the play clock and the sky's year.

import { describe, expect, test } from 'vitest';
import { FIRST_YEAR } from '@/app/lights';
import { seasonAt, seasonWords, START_YEAR, yearCount } from './season';
import lines from './season.lines';

describe('the season and the year', () => {
  test('a new Empire starts where the shell starts its sky', () => {
    expect(START_YEAR).toBeCloseTo(FIRST_YEAR, 9);
  });

  test('Year 1 from late summer through winter; spring begins Year 2', () => {
    const L = 1000;
    expect(yearCount(0, START_YEAR, L)).toBe(1);
    // Autumn: a few hundred seconds on.
    expect(yearCount(200, START_YEAR + 0.2, L)).toBe(1);
    // Deep winter, just before the year turns.
    expect(yearCount(L * (0.999 - START_YEAR), 0.999, L)).toBe(1);
    // Just after: spring of Year 2.
    expect(yearCount(L * (1.001 - START_YEAR), 0.001, L)).toBe(2);
    // A sky a little ahead of or behind the play clock is still counted right.
    expect(yearCount(L * (1.3 - START_YEAR) + 20, 0.3, L)).toBe(2);
    expect(yearCount(L * (2.5 - START_YEAR) - 20, 0.5, L)).toBe(3);
  });

  test('the season by the year, and its words', () => {
    expect(seasonAt(0.1)).toBe('spring');
    expect(seasonAt(START_YEAR)).toBe('summer');
    expect(seasonAt(0.6)).toBe('autumn');
    expect(seasonAt(0.99)).toBe('winter');
    expect(lines.byLang.en['season.autumn']).toBe('Autumn, Year {n}');
    expect(typeof seasonWords('autumn', 1)).toBe('string');
  });
});
