// The pacing windows of design 6.4 (corrected 2026-12-09: coming back must beat grinding), checked by
// the model player (sim.ts) on eight seeds, for three players: three sittings a day (20, 25, 45
// minutes), one 30-minute sitting a day, and one long sitting never away. Days are counted from the
// first: "day 2" is the second day, `days` 1.0 to 2.0. Never left with no income and no stock. The
// times are written at the top of tuning.ts.

import { describe, expect, test } from 'vitest';
import { DAILY, ONCE, simulate, STEADY, type SimResult } from './sim';

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
const minutes = (r: SimResult, rank: number) => (r.ranks.find((x) => x.rank === rank)?.play ?? Infinity) / 60;
const day = (r: SimResult, rank: number) => r.ranks.find((x) => x.rank === rank)?.days ?? Infinity;
const said = (r: SimResult) => `${r.profile}: ${r.ranks.map((x) => `${x.rank} at ${minutes(r, x.rank).toFixed(0)} min, day ${(x.days + 1).toFixed(1)}`).join('; ')}`;

function early(r: SimResult): void {
  expect(minutes(r, 1), said(r)).toBeGreaterThanOrEqual(4);
  expect(minutes(r, 1), said(r)).toBeLessThanOrEqual(8);
  expect(minutes(r, 2), said(r)).toBeLessThanOrEqual(25);
  expect(r.stuck, said(r)).toBe(0);
}

describe('pacing', () => {
  test.each(SEEDS)('three sittings a day, seed %i: Town on day 1, City on day 2–4 in 2.5–5 h, Capital on day 7–14; purses pay most after Town; a trader earns its keel back in 1.5–3 days', (seed) => {
    const r = simulate(DAILY, { seed, days: 16 });
    early(r);
    expect(minutes(r, 3), said(r)).toBeLessThanOrEqual(70);
    expect(day(r, 3), said(r)).toBeLessThan(1);
    expect(day(r, 4), said(r)).toBeGreaterThanOrEqual(1);
    expect(day(r, 4), said(r)).toBeLessThan(4);
    expect(minutes(r, 4) / 60, said(r)).toBeGreaterThanOrEqual(2.5);
    expect(minutes(r, 4) / 60, said(r)).toBeLessThanOrEqual(5);
    expect(day(r, 5), said(r)).toBeGreaterThanOrEqual(6);
    expect(day(r, 5), said(r)).toBeLessThan(14);
    expect(r.afterTown.purses, said(r)).toBeGreaterThan(r.afterTown.active);
    expect(r.traderPayback, said(r)).not.toBeNull();
    expect(r.traderPayback!, said(r)).toBeGreaterThanOrEqual(1.5);
    expect(r.traderPayback!, said(r)).toBeLessThanOrEqual(3);
  });

  test.each(SEEDS)('one 30-minute sitting a day, seed %i: Town on day 2–3, City on day 5–9, Capital in 3–5 weeks', (seed) => {
    const r = simulate(ONCE, { seed, days: 40 });
    early(r);
    expect(day(r, 3), said(r)).toBeGreaterThanOrEqual(1);
    expect(day(r, 3), said(r)).toBeLessThan(3);
    expect(day(r, 4), said(r)).toBeGreaterThanOrEqual(4);
    expect(day(r, 4), said(r)).toBeLessThan(9);
    expect(day(r, 5), said(r)).toBeGreaterThanOrEqual(21);
    expect(day(r, 5), said(r)).toBeLessThan(35);
    expect(r.afterTown.purses, said(r)).toBeGreaterThan(r.afterTown.active);
  });

  test.each(SEEDS)('one long sitting, never away, seed %i: Town by 70 min, City not before 6 hours', (seed) => {
    const r = simulate(STEADY, { seed, maxPlayHours: 7 });
    early(r);
    expect(minutes(r, 3), said(r)).toBeLessThanOrEqual(70);
    expect(minutes(r, 4) / 60, said(r)).toBeGreaterThanOrEqual(6);
  });
});
