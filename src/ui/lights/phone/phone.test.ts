// (Look 04) The phone's words and hands without a page: every step of the guide's has a line of at most five words in
// every language, a drawn sheet goes or springs back, and what is said counts as short. Owner: Look.
import { describe, expect, test } from 'vitest';
import { LANGS } from '@/i18n';
import { STEPS } from '../guide/steps';
import { edgeAt } from './away';
import hints from './phone-hint.lines';
import { SHORT } from './hint';
import { lets } from './sheets';
import { rowTo } from './tray-row';

/** Languages written without spaces: their lines are held to a length instead. */
const TIGHT = new Set(['zh', 'ja']);

describe('one short line', () => {
  test('every step of the guide has its own line for a phone', () => {
    expect(STEPS.map((s) => s.id).filter((id) => !SHORT[id])).toEqual([]);
  });

  test.each(LANGS)('at most five words, in %s', (l) => {
    const long = Object.entries(hints.byLang[l]).filter(([, v]) => {
      const s = typeof v === 'string' ? v : Object.values(v as object).join('/');
      // (A town's name and a number are not counted, nor a mark standing alone.)
      const words = s.replace(/\{\w+\}/g, ' ').split(/\s+/).filter((w) => /\p{L}/u.test(w));
      return TIGHT.has(l) ? [...s].length > 18 : words.length > 5;
    });
    expect(long).toEqual([]);
  });
});

describe('a sheet drawn down', () => {
  test('far, or fast, it goes; a little and slowly, it springs back', () => {
    expect(lets(140, 0)).toBe('close');
    expect(lets(40, 0.9)).toBe('close');
    expect(lets(40, 0.1)).toBe('back');
    expect(lets(10, 2)).toBe('back');
    expect(lets(-30, -1)).toBe('back');
  });
});

describe('the piece pointed at is in the tray', () => {
  test('one in sight leaves the row alone; one past either end is brought to its middle', () => {
    expect(rowTo(0, 200, 100, 50)).toBeNull();
    expect(rowTo(0, 200, 180, 50)).toBe(105);
    expect(rowTo(120, 200, 0, 50)).toBe(0);
    expect(rowTo(120, 200, 100, 50)).toBe(25);
  });
});

describe('the way to a place past the edge', () => {
  const room = { left: 30, right: 30, top: 100, bottom: 200 };
  test('it stands at the edge nearest the place, within its room, and points at it', () => {
    const left = edgeAt(-400, 300, 390, 800, room);
    expect(left.x).toBeCloseTo(30);
    expect(Math.abs(Math.abs(left.turn) - 180)).toBeLessThan(10);
    const down = edgeAt(195, 2000, 390, 800, room);
    expect(down.y).toBeCloseTo(600);
    expect(down.turn).toBeCloseTo(90);
  });
});
