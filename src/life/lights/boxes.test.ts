// The page's boxes, asked for less often (./boxes.ts): the answer is the element's own, no older than it says.
import { afterEach, expect, test, vi } from 'vitest';
import { canvasBox, stillBox } from './boxes';

const rect = (left: number): DOMRect => ({ left, top: 0, width: 10, height: 10, right: left + 10, bottom: 10, x: left, y: 0 }) as DOMRect;
function thing(): { el: Element; at: number; asked: number } {
  const t = { at: 0, asked: 0, el: null as unknown as Element };
  t.el = { getBoundingClientRect: () => (t.asked++, rect(t.at)) } as unknown as Element;
  return t;
}
let now = 1000;
vi.spyOn(performance, 'now').mockImplementation(() => now);
afterEach(() => (now += 10_000));

test('the canvas is asked for once a second', () => {
  const c = thing();
  for (let k = 0; k < 61; k++, now += 16) canvasBox(c.el);
  expect(c.asked).toBe(1);
  now += 100;
  canvasBox(c.el);
  expect(c.asked).toBe(2);
});

test('a button is asked for every frame while it moves, and ten times a second once it lies still', () => {
  const b = thing();
  for (let k = 0; k < 20; k++, now += 16) {
    b.at = k;
    expect(stillBox(b.el).left).toBe(k);
  }
  expect(b.asked).toBe(20);
  for (let k = 0; k < 63; k++, now += 16) expect(stillBox(b.el).left).toBe(19);
  expect(b.asked).toBeLessThan(33);
  // It moves again: seen within a tenth of a second, and followed from there.
  b.at = 50;
  now += 101;
  expect(stillBox(b.el).left).toBe(50);
  now += 16;
  b.at = 60;
  expect(stillBox(b.el).left).toBe(60);
});
