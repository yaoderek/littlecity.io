// The pacing windows of design 6.4, checked by the model player (sim.ts) on eight seeds: Hamlet in
// 4–8 minutes of play, Village by 25, Town by 70, City in 3–5 hours of play spread over at least two
// days of purses, Capital in one to two weeks; with and without time away; never left with no income
// and no stock. How the City window is read with time away is said at windows(); the times are written
// at the top of tuning.ts.

import { describe, expect, test } from 'vitest';
import { DAILY, simulate, STEADY, type SimResult } from './sim';

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
const minutes = (r: SimResult, rank: number) => (r.ranks.find((x) => x.rank === rank)?.play ?? Infinity) / 60;
const days = (r: SimResult, rank: number) => r.ranks.find((x) => x.rank === rank)?.days ?? Infinity;

/** City's window: 3–5 hours of play in one sitting; with time away the purses stand in for some play, so 2.25–5 hours, on the second day or later. */
function windows(r: SimResult, cityFrom = 3): void {
  const at = `${r.profile}: ${r.ranks.map((x) => `${x.rank} at ${(x.play / 60).toFixed(0)} min, day ${x.days.toFixed(1)}`).join('; ')}`;
  expect(minutes(r, 1), at).toBeGreaterThanOrEqual(4);
  expect(minutes(r, 1), at).toBeLessThanOrEqual(8);
  expect(minutes(r, 2), at).toBeLessThanOrEqual(25);
  expect(minutes(r, 3), at).toBeLessThanOrEqual(70);
  expect(minutes(r, 4) / 60, at).toBeGreaterThanOrEqual(cityFrom);
  expect(minutes(r, 4) / 60, at).toBeLessThanOrEqual(5);
  expect(r.stuck, at).toBe(0);
}

describe('pacing', () => {
  test.each(SEEDS)('without time away (one long sitting), seed %i', (seed) => {
    windows(simulate(STEADY, { seed, maxPlayHours: 6 }));
  });

  test.each(SEEDS)('with time away (three sittings a day), seed %i: City on the second day or later, Capital in one to two weeks', (seed) => {
    const r = simulate(DAILY, { seed, days: 16 });
    windows(r, 2.25);
    expect(days(r, 4)).toBeGreaterThanOrEqual(1);
    expect(days(r, 5)).toBeGreaterThanOrEqual(7);
    expect(days(r, 5)).toBeLessThanOrEqual(14);
  });
});
