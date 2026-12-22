// (Look 04) A tag's sum, which stands beside a coin when the tag is a picture under a finger. Owner: Look.
import { expect, test } from 'vitest';
import { sumIn } from './tag';

test('the first sum in a tag\'s words, however a language writes its thousands; none, nothing', () => {
  expect(sumIn('Mend 150 · 40 short')).toBe('150');
  expect(sumIn('Relight: 1,200 gold')).toBe('1,200');
  expect(sumIn('1.200 Gold')).toBe('1.200');
  expect(sumIn('1\u202f200 or')).toBe('1\u202f200');
  expect(sumIn('Moor')).toBe('');
});
