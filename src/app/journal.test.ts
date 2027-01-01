// The steps of an empire's play: none lost without being counted, none over the length an event may have.
import { expect, test } from 'vitest';
import { Journal } from './journal';

test('the same step again is counted, and a part goes at one and three minutes', () => {
  const j = new Journal();
  for (const at of [40, 41, 42]) j.note('house', at);
  j.note('click almanac-open', 70.4);
  expect(j.due(59)).toBe(false);
  expect(j.due(71)).toBe(true);
  expect(j.take(71)).toEqual({ part: 1, from: 0, to: 71, steps: '0:40 house x3 · 1:10 click almanac-open', more: 0 });
  expect(j.take(72)).toBeNull();
  j.note('leaves', 100);
  expect([j.due(179), j.due(180)]).toEqual([false, true]);
});

test('a flood of steps stays short, and says how many it left out', () => {
  const j = new Journal();
  for (let i = 0; i < 1000; i++) j.note(`click ${i} ${'x'.repeat(60)}`, i);
  const p = j.take(1000)!;
  expect(p.steps.length).toBeLessThanOrEqual(4000);
  expect(p.steps.split(' · ').length + p.more).toBe(1000);
});
