// (Platform 35) The start's turns on a phone: a turn always comes round again, whatever ends in the middle of another.
import { expect, it } from 'vitest';
import { Turns } from './rest';

it('gives the turn to a few at a time, and always gives it again', () => {
  const t = new Turns(1500, () => null, 2);
  let now = 0;
  const run = (ms: number): void => {
    for (const end = now + ms; now < end; now += 16) t.frame(now);
  };
  expect([t.take(now), t.take(now), t.take(now)]).toEqual([true, true, false]);
  t.done(now);
  run(300);
  expect(t.take(now)).toBe(false);
  // Another is done while the browser is being asked to look.
  run(400);
  t.done(now);
  run(3000);
  expect(t.take(now)).toBe(true);
  // One never heard of again.
  run(8000);
  expect(t.take(now)).toBe(true);
});
