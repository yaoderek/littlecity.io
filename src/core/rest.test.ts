import { afterEach, describe, expect, it, vi } from 'vitest';
import { Looks, Rest } from './rest';

afterEach(() => vi.unstubAllGlobals());

/** A browser that looks after so many asks. */
function browser(takes: number): { ask: () => null; asks: () => number } {
  let n = 0;
  vi.stubGlobal('WeakRef', class { constructor(private readonly o: object) {} deref(): object | undefined { return n % (takes + 1) === takes ? undefined : this.o; } });
  return { ask: () => (n++, null), asks: () => n };
}

describe('(Platform 33) a burst of work and the rest after it', () => {
  it('asks after a pause, once a second, until the browser has looked', () => {
    const b = browser(3), r = new Rest(3000, b.ask);
    expect(r.rest(0)).toBe(false);
    r.worked(1000);
    expect(r.rest(2000)).toBe(true);
    r.worked(2500);
    expect(r.rest(5400)).toBe(true);
    expect(b.asks()).toBe(0);
    for (let t = 5500; t < 20000; t += 100) r.rest(t);
    expect(b.asks()).toBe(3);
    expect(r.rest(20000)).toBe(false);
  });

  it('gives up on a browser that never looks, and asks once where it cannot be told', () => {
    const b = browser(1e9), r = new Rest(100, b.ask);
    r.worked(0);
    for (let t = 0; t < 60000; t += 100) r.rest(t);
    expect(b.asks()).toBe(6);
    vi.stubGlobal('WeakRef', undefined);
    let n = 0;
    const old = new Rest(100, () => (n++, null));
    old.worked(0);
    for (let t = 0; t < 60000; t += 100) old.rest(t);
    expect(n).toBe(1);
  });

  it('asks again in play only after much work, and not within a minute', () => {
    const b = browser(1), r = new Rest(100, b.ask);
    r.worked(0);
    for (let t = 0; t < 3000; t += 100) r.rest(t);
    expect(b.asks()).toBe(1);
    for (let i = 0; i < 59; i++) r.worked(4000 + i);
    for (let t = 5000; t < 90000; t += 100) expect(r.rest(t)).toBe(false);
    r.worked(90000);
    for (let t = 90100; t < 95000; t += 100) r.rest(t);
    expect(b.asks()).toBe(3);
    for (let i = 0; i < 100; i++) r.worked(96000 + i);
    for (let t = 97000; t < 130000; t += 100) r.rest(t);
    expect(b.asks()).toBe(3);
  });

  it('holds what it took until the browser has looked, then gives it back', () => {
    const b = browser(2), took: ArrayBuffer[] = [];
    const r = new Rest(100, () => { b.ask(); took.push(new ArrayBuffer(8)); return took.at(-1)!; });
    r.worked(0);
    r.rest(200);
    r.rest(1700);
    expect(took.map((x) => x.byteLength)).toEqual([8, 8]);
    r.rest(3200);
    expect(took.map((x) => x.byteLength)).toEqual([0, 0]);
  });

  it('does not mind a browser with no room', () => {
    vi.stubGlobal('ArrayBuffer', class { constructor() { throw new RangeError('no room'); } });
    const r = new Rest(100);
    r.worked(0);
    expect(() => r.rest(200)).not.toThrow();
  });
});

describe("(Platform 35) a phone's Safari, looked after frame by frame", () => {
  it('asks only once it has not looked for so long, and stops as soon as it has', () => {
    const b = browser(20), l = new Looks(500, b.ask);
    for (let t = 0; t < 500; t += 16) l.frame(t);
    expect(b.asks()).toBe(0);
    for (let t = 512; t < 512 + 16 * 5; t += 16) l.frame(t);
    expect(b.asks()).toBe(20);
    // (It looked: nothing more is asked for as long again.)
    for (let t = 592; t < 1080; t += 16) l.frame(t);
    expect(b.asks()).toBe(20);
  });
});
