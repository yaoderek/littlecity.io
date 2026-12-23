// (Platform 33) hyp is Math.hypot for two numbers, to the last bit, whatever they are.
import { expect, test } from 'vitest';
import { hyp } from './hyp';
import { rand } from './rand';

test('hyp(a, b) is Math.hypot(a, b)', () => {
  const at = (k: number, w: string): number => {
    const how = rand(k, w, 'how'), v = rand(k, w, 'v') - 0.5;
    return how < 0.03 ? 0 : how < 0.5 ? v * 2000 : how < 0.8 ? v : v * 10 ** (rand(k, w, 'e') * 60 - 30);
  };
  let bad = 0;
  for (let k = 0; k < 60_000; k++) {
    const a = at(k, 'a'), b = at(k, 'b');
    if (!Object.is(hyp(a, b), Math.hypot(a, b))) bad++;
  }
  expect(bad).toBe(0);
  for (const [a, b] of [[0, 0], [-0, 0], [NaN, 0], [0, NaN], [NaN, 1], [1, NaN], [Infinity, 1], [1, -Infinity], [-Infinity, Infinity], [3, 4]] as const) expect(hyp(a, b)).toBe(Math.hypot(a, b));
});
