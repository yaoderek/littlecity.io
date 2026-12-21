// (Neighbours 09) The first shoal's Missions row is listed only with a net aboard: without one, "Buy a fishing net" is.
import { expect, test } from 'vitest';
import { addLines } from '@/i18n';
import lines from './fishing.lines';
import { fishingTodos } from './fishing.show';

addLines(lines.byLang);

test('Fish here: only with a net aboard, a shoal seen and nothing caught yet', () => {
  const first = { x: 10.6, z: 20.2 };
  expect(fishingTodos(first, 0, false)).toEqual([]);
  expect(fishingTodos(first, 0, true)).toEqual([expect.objectContaining({ id: 'fishing-first', at: { x: 10, z: 20 } })]);
  expect(fishingTodos(first, 1, true)).toEqual([]);
  expect(fishingTodos(null, 0, true)).toEqual([]);
});
