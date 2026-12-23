// (Platform 33) hyp and hyp3 are Math.hypot for two numbers and for three, to the last bit, whatever they are.
import { expect, test } from 'vitest';
import { hyp, hyp3 } from './hyp';
import { rand } from './rand';

const at = (k: number, w: string): number => {
  const how = rand(k, w, 'how'), v = rand(k, w, 'v') - 0.5;
  return how < 0.03 ? 0 : how < 0.5 ? v * 2000 : how < 0.8 ? v : v * 10 ** (rand(k, w, 'e') * 60 - 30);
};

test('hyp(a, b) is Math.hypot(a, b)', () => {
  let bad = 0;
  for (let k = 0; k < 60_000; k++) {
    const a = at(k, 'a'), b = at(k, 'b');
    if (!Object.is(hyp(a, b), Math.hypot(a, b))) bad++;
  }
  expect(bad).toBe(0);
  for (const [a, b] of [[0, 0], [-0, 0], [NaN, 0], [0, NaN], [NaN, 1], [1, NaN], [Infinity, 1], [1, -Infinity], [-Infinity, Infinity], [3, 4]] as const) expect(hyp(a, b)).toBe(Math.hypot(a, b));
});

test('hyp3(a, b, c) is Math.hypot(a, b, c)', () => {
  let bad = 0;
  for (let k = 0; k < 60_000; k++) {
    const a = at(k, 'a'), b = at(k, 'b'), c = at(k, 'c');
    if (!Object.is(hyp3(a, b, c), Math.hypot(a, b, c))) bad++;
  }
  expect(bad).toBe(0);
  for (const [a, b, c] of [[0, 0, 0], [-0, 0, -0], [NaN, 0, 1], [0, NaN, 0], [1, 2, NaN], [NaN, Infinity, 1], [Infinity, 1, 2], [1, -Infinity, 0], [2, 3, 6]] as const) expect(hyp3(a, b, c)).toBe(Math.hypot(a, b, c));
});
