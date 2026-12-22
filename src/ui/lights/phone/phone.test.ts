// (Look 04) The phone's words and hands without a page: every step of the guide's has a line of at most five words in
// every language, a drawn sheet goes or springs back, and what is said counts as short. Owner: Look.
import { describe, expect, test } from 'vitest';
import { LANGS } from '@/i18n';
import { STEPS } from '../guide/steps';
import hints from './phone-hint.lines';
import { SHORT } from './hint';
import { lets } from './sheets';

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
