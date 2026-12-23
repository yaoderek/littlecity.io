// The page's boxes, asked for less often (./boxes.ts): the answer is the element's own, no older than it says.
import { afterEach, expect, test, vi } from 'vitest';
import { canvasBox, holds, shows, sizeOf, standing, stillBox, under } from './boxes';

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

test('the one element of a selector: kept while it is in the page, looked for again when it is gone, ten times a second while there is none', () => {
  let there: { isConnected: boolean } | null = null, asked = 0;
  vi.stubGlobal('document', { querySelector: () => (asked++, there) });
  for (let k = 0; k < 5; k++, now += 16) expect(standing('.lc-a-tray')).toBeNull();
  expect(asked).toBe(1);
  there = { isConnected: true };
  now += 100;
  for (let k = 0; k < 60; k++, now += 16) expect(standing('.lc-a-tray')).toBe(there);
  expect(asked).toBe(2);
  const another = { isConnected: true };
  there.isConnected = false;
  there = another;
  expect(standing('.lc-a-tray')).toBe(another);
  vi.unstubAllGlobals();
});

test('what lies under the pointer: asked once for all who want to know, again when it moves, ten times a second while it does not', () => {
  let asked = 0;
  vi.stubGlobal('document', { elementFromPoint: (x: number) => (asked++, x) });
  for (let k = 0; k < 3; k++) expect(under(5, 5)).toBe(5);
  expect(asked).toBe(1);
  expect(under(6, 5)).toBe(6);
  expect(asked).toBe(2);
  now += 120;
  under(6, 5);
  expect(asked).toBe(3);
  vi.unstubAllGlobals();
});

test("a finger's screen: the query's list is made once, and says what holds now", () => {
  const list = { matches: false };
  const made = vi.fn(() => list);
  vi.stubGlobal('matchMedia', made);
  expect(holds('(pointer: coarse)')).toBe(false);
  list.matches = true;
  expect(holds('(pointer: coarse)')).toBe(true);
  expect(made).toHaveBeenCalledTimes(1);
  vi.unstubAllGlobals();
  expect(holds('(pointer: coarse)')).toBe(false);
});

test('an element’s size: asked for once, then told by the browser, and what stands by it hears in time', () => {
  let asked = 0, w = 40, tell: (list: { target: unknown }[]) => void = () => {};
  const watched = new Set<unknown>();
  vi.stubGlobal('ResizeObserver', class {
    constructor(fn: typeof tell) {
      tell = fn;
    }
    observe = (el: unknown): void => void watched.add(el);
    unobserve = (el: unknown): void => void watched.delete(el);
  });
  const el = { get offsetWidth() { return asked++, w; }, get offsetHeight() { return w / 2; }, isConnected: true };
  const it = el as unknown as HTMLElement;
  let placed = 0;
  for (let k = 0; k < 60; k++) expect(sizeOf(it, () => placed++).w).toBe(40);
  expect(asked).toBe(1);
  w = 60;
  tell([{ target: el }]);
  expect(placed).toBe(1);
  expect(sizeOf(it)).toMatchObject({ w: 60, h: 30 });
  // Hidden: told so; shown again, it is asked for there and then.
  w = 0;
  tell([{ target: el }]);
  expect(placed).toBe(1);
  w = 80;
  expect(sizeOf(it).w).toBe(80);
  // Gone from the page: let go of.
  el.isConnected = false;
  tell([{ target: el }]);
  expect(watched.size).toBe(0);
  vi.unstubAllGlobals();
});

test('whether an element shows: every frame while it may be fading, ten times a second after, at once when it changes', () => {
  let asked = 0, opacity = 0, hidden = false;
  vi.stubGlobal('getComputedStyle', () => (asked++, { opacity: String(opacity) }));
  const el = { className: 'a', closest: () => (hidden ? {} : null), getClientRects: () => [1] };
  const it = el as unknown as HTMLElement;
  expect(shows(it)).toBe(false);
  opacity = 0.5;
  now += 16;
  expect(shows(it)).toBe(true);
  for (let k = 0; k < 60; k++, now += 16) shows(it);
  const before = asked;
  for (let k = 0; k < 60; k++, now += 16) expect(shows(it)).toBe(true);
  expect(asked - before).toBeLessThan(12);
  // Its class changes: seen in the same frame.
  opacity = 0;
  el.className = 'b';
  expect(shows(it)).toBe(false);
  // Hidden: no style asked for; shown again: asked for at once.
  hidden = true;
  const then = asked;
  expect(shows(it)).toBe(false);
  expect(asked).toBe(then);
  hidden = false;
  opacity = 1;
  expect(shows(it)).toBe(true);
  vi.unstubAllGlobals();
});
