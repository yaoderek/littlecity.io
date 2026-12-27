import { describe, expect, it } from 'vitest';
import { AUTO, createAuto, detailOf, keepFound, readFound, towards } from './auto';
import { LEVELS, type Graphics } from './levels';

const GAP = 1000 / 60;
/** `seconds` of frames whose page work is what `cost` says of the level then; the levels it came through. */
function play(auto: ReturnType<typeof createAuto>, seconds: number, cost: (page: Graphics, frame: number) => number, sharp: Graphics = auto.card): Graphics[] {
  const seen: Graphics[] = [];
  for (let i = 0; i < seconds * 60; i++) if (auto.frame(GAP, cost(auto.page, i), GAP, sharp, true)) seen.push(auto.page);
  return seen;
}

describe('Auto (Platform 36)', () => {
  it('goes down in three seconds where the page is slow, and its card keeps what it has', () => {
    const auto = createAuto('high', 'high', 'ultra');
    expect(play(auto, 3.3, () => 15)).toEqual(['medium']);
    expect([auto.card, auto.now]).toEqual(['high', 'medium']);
    const d = detailOf(auto.card, auto.page, false);
    expect([d.skyClouds, d.people]).toEqual([LEVELS.high.skyClouds, LEVELS.medium.people]);
  });

  it('is not moved by a few long frames, nor between two levels for ever', () => {
    expect(play(createAuto('high', 'high', 'ultra'), 60, (_, i) => (i % 10 === 0 ? 40 : 7))).toEqual([]);
    // High is far dearer than it was seen to be: up again seldom, and seldomer each time.
    const auto = createAuto('high', 'high', 'high'), hard = 60;
    expect(play(auto, hard, () => 14).at(-1)).toBe('low');
    let fight = false;
    const moves = play(auto, 1800, (page, i) => ((fight = i % 3600 < 600) ? { low: 7, medium: 13, high: 16, ultra: 20 }[page] : 3));
    expect(fight).toBe(false);
    expect(moves.length).toBeLessThan(24);
  });

  it('comes up where there is room, one level at a time, to the most it may have', () => {
    const auto = createAuto('high', 'low', 'high');
    expect(play(auto, 60, () => 3)).toEqual(['medium', 'high']);
    expect(auto.short()).toBe(true);
    expect(play(auto, 120, () => 2)).toEqual([]);
    expect(readFound(keepFound(auto))).toEqual({ page: 'medium', most: 'medium' });
    expect(readFound('0:high:ultra')).toBeNull();
  });

  it('follows a sharpness only once it stays', () => {
    const auto = createAuto('high', 'high', 'high');
    play(auto, AUTO.stay / 2000, () => 7, 'low');
    play(auto, 1, () => 7, 'high');
    expect(auto.card).toBe('high');
    play(auto, 3, () => 7, 'low');
    expect(auto.card).toBe('low');
  });

  it('eases what would show, and arrives', () => {
    let d = LEVELS.medium;
    d = towards(d, LEVELS.low, GAP);
    expect(d.marks).toBeGreaterThan(0.99);
    for (let i = 0; i < 60 * 5; i++) d = towards(d, LEVELS.low, GAP);
    expect(d).toBe(LEVELS.low);
  });
});
