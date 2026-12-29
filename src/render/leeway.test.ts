import { describe, expect, it } from 'vitest';
import { createLeeway, LEEWAY, type Leeway } from './leeway';
import { createPacer } from './pacer';
import { keenLevel, qualityLevels } from './quality';

const DUE = 1000 / 60;
/** So many seconds of frames at the sharpest level it allows (or the one given), one in `lateAt(level)` a refresh late. Returns the limits it went through. */
function play(l: Leeway, seconds: number, lateAt: (level: number) => number, o: { due?: number; work?: number; level?: number; judge?: boolean } = {}): number[] {
  const due = o.due ?? DUE, seen: number[] = [];
  let ms = 0;
  for (let n = 1; ms < seconds * 1000; n++) {
    const level = Math.max(l.sharpest, o.level ?? 0), every = lateAt(level);
    const gap = every > 0 && n % every === 0 ? due * 2 : due;
    ms += gap;
    if (l.frame(gap, due, o.work ?? 0.6 * due, level, o.judge ?? true)) seen.push(l.sharpest);
  }
  return seen;
}
const at = (sharpest = 0): Leeway => {
  const levels = qualityLevels(1, true);
  return createLeeway(levels.length, sharpest, (i) => keenLevel(levels[i]));
};

describe('a step of sharpness for a few late frames', () => {
  it('gives none while frames come in time, nor for a late one now and then', () => {
    expect(play(at(), 300, () => 0)).toEqual([]);
    expect(play(at(), 300, () => 200)).toEqual([]);
  });
  it('gives one for two frames in a hundred, within ten seconds, and keeps it where that helped', () => {
    const l = at();
    expect(play(l, 10, (level) => (level === 0 ? 45 : 200))).toEqual([1]);
    expect(play(l, 120, (level) => (level === 0 ? 45 : 200))).toEqual([]);
  });
  it('goes on from the level that is drawn, not from the sharpest it may draw', () => {
    expect(play(at(), 10, () => 45, { level: 1 })).toEqual([2]);
  });
  it('gives one within three seconds where the card is full, and waits as ever where it is not', () => {
    const after = (card: number): number => {
      const l = at();
      for (let i = 1, ms = 0; ; i++) {
        const gap = i % 20 ? DUE : 2 * DUE;
        ms += gap;
        if (l.frame(gap, DUE, 6, 0, true, card)) return ms / 1000;
      }
    };
    expect(after(16)).toBeLessThan(3.2);
    expect(after(9)).toBeGreaterThan(8);
    expect(after(0)).toBeGreaterThan(8);
  });
  it('gives a second where the first did not do it, and takes both back where neither did', () => {
    const l = at();
    expect(play(l, 30, (level) => (level < 2 ? 45 : 0))).toEqual([1, 2]);
    const other = at();
    expect(play(other, LEEWAY.rest / 1000, () => 45)).toEqual([1, 2, 0]);
    // ... and then, after a rest, tries again.
    expect(play(other, 60, () => 45)).toEqual([1, 2, 0]);
  });
  it('gives none for frames the page alone was too long for: they are late however little is drawn', () => {
    expect(play(at(), 120, () => 20, { work: 1.2 * DUE })).toEqual([]);
  });
  it('says while a step is only being tried, and no longer once it has helped or was taken back', () => {
    const l = at();
    play(l, 10, (level) => (level === 0 ? 45 : 0));
    expect([l.sharpest, l.trying]).toEqual([1, true]);
    play(l, 10, () => 0);
    expect([l.sharpest, l.trying]).toEqual([1, false]);
    const other = at();
    play(other, 30, () => 45);
    expect([other.sharpest, other.trying]).toEqual([0, false]);
  });
  it('never gives so much that lines are jagged', () => {
    const l = at();
    play(l, 200, (level) => [30, 60, 200, 0, 0, 0, 0][level]!);
    expect(qualityLevels(1, true)[l.sharpest]).toMatchObject({ superSample: 1.25 });
    expect(play(at(), 60, () => 45, { level: 2 })).toEqual([]);
  });
  it('lets the sharper one be tried after a quiet minute, and waits longer each time that was too soon', () => {
    const l = at(), late = (level: number): number => (level === 0 ? 45 : 0);
    play(l, 10, late);
    expect(l.sharpest).toBe(1);
    const calm = play(l, 75, () => 0);
    expect(calm).toEqual([0]);
    play(l, 12, late);
    expect(l.sharpest).toBe(1);
    expect(play(l, 90, () => 0)).toEqual([]);
    expect(play(l, 60, () => 0)).toEqual([0]);
  });
  it('leaves out pauses, the start, and a pace faster than sixty', () => {
    const l = at();
    for (let i = 0; i < 4000; i++) l.frame(i % 40 ? DUE : 900, DUE, 10, 0, true);
    expect(l.sharpest).toBe(0);
    expect(play(l, 60, () => 30, { judge: false })).toEqual([]);
    expect(play(l, 60, () => 30, { due: 1000 / 120 })).toEqual([]);
  });
  it('a slower pace begins its count again: what was late by the old one is nothing to give for', () => {
    const l = at();
    play(l, 30, () => 0);
    // (The browser saves the battery: 33 ms a frame. Two seconds until that is known, by the pace of before all late.)
    const seen: boolean[] = [];
    for (let i = 0; i < 60; i++) seen.push(l.frame(33.3, DUE, 9, 0, true));
    for (let i = 0; i < 900; i++) seen.push(l.frame(33.3, 33.3, 9, 0, true));
    expect(seen).not.toContain(true);
    expect(l.sharpest).toBe(0);
  });
  it('is kept by the pacer: at once where it draws sharper, and never above after', () => {
    const p = createPacer({ levels: qualityLevels(2, true), level: 0, width: 1512, height: 862 });
    p.limit(1);
    expect(p.level).toBe(1);
    let now = 0;
    for (let i = 0; i < 6000; i++) {
      now += 1000 / 120;
      if (!p.beat(now)) continue;
      if (i % 6 === 0) p.card(2);
      const to = p.drawn(2, false, true, true);
      if (to !== null) expect(to).toBeGreaterThanOrEqual(1);
    }
    expect(p.level).toBe(1);
    p.limit(0);
    for (let i = 0; i < 6000 && p.level > 0; i++) {
      now += 1000 / 120;
      if (!p.beat(now)) continue;
      if (i % 6 === 0) p.card(2);
      p.drawn(2, false, true, true);
    }
    expect(p.level).toBe(0);
  });
});
