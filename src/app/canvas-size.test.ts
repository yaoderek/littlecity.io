import { afterEach, describe, expect, it, vi } from 'vitest';
import { keepSize } from './canvas-size';

/** A page of one element whose size is `size`, and how often it was laid out to say so. */
function page(): { el: HTMLElement; size: { w: number; h: number }; asked: () => number; tell: (what: string) => void } {
  const size = { w: 1440, h: 900 }, on = new Map<string, (() => void)[]>();
  let asked = 0, seen: (() => void) | null = null;
  class Element {
    get clientWidth(): number {
      asked++;
      return size.w;
    }
    get clientHeight(): number {
      return size.h;
    }
  }
  vi.stubGlobal('Element', Element);
  vi.stubGlobal('window', { addEventListener: (k: string, f: () => void) => void on.set(k, [...(on.get(k) ?? []), f]) });
  vi.stubGlobal('ResizeObserver', class {
    constructor(f: () => void) {
      seen = f;
    }
    observe(): void {}
  });
  return { el: new Element() as unknown as HTMLElement, size, asked: () => asked, tell: (what) => (what === 'box' ? seen?.() : on.get(what)?.forEach((f) => f())) };
}
afterEach(() => vi.unstubAllGlobals());

describe("the canvas's size, kept (Platform 33)", () => {
  it('is asked of the page once, however often it is read', () => {
    const p = page();
    keepSize(p.el);
    for (let i = 0; i < 50; i++) expect([p.el.clientWidth, p.el.clientHeight]).toEqual([1440, 900]);
    expect(p.asked()).toBe(1);
  });

  it('is right again when the window changes, and when the page gives it another box', () => {
    const p = page();
    keepSize(p.el);
    Object.assign(p.size, { w: 800, h: 600 });
    p.tell('resize');
    expect([p.el.clientWidth, p.el.clientHeight]).toEqual([800, 600]);
    Object.assign(p.size, { w: 700, h: 500 });
    p.tell('box');
    expect([p.el.clientWidth, p.el.clientHeight]).toEqual([700, 500]);
  });
});
