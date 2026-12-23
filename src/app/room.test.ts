import { afterEach, describe, expect, it, vi } from 'vitest';
import { followsAnother, lookNow, makeRoom } from './room';

afterEach(() => vi.unstubAllGlobals());

/** An engine that looks when asked for its ninth memory, which takes it a while; one with `room` for fewer throws. */
function engine(vendor: string, room = Infinity): { asked: () => number } {
  let n = 0, now = 0;
  vi.stubGlobal('navigator', { vendor });
  vi.stubGlobal('performance', { now: () => now });
  vi.stubGlobal('WebAssembly', {
    Memory: class {
      constructor() {
        if (++n > room) throw new RangeError('Out of memory');
        if (n >= 9) now += 40;
      }
    },
  });
  return { asked: () => n };
}

describe('(Platform 33) room made for a big world', () => {
  it('Safari is asked until it has looked, and no more', () => {
    const e = engine('Apple Computer, Inc.');
    lookNow();
    expect(e.asked()).toBe(9);
    lookNow();
    expect(e.asked()).toBe(10);
  });

  it('one with no room for as many has looked too', () => {
    const e = engine('Apple Computer, Inc.', 3);
    lookNow();
    expect(e.asked()).toBe(4);
  });

  it('others are left alone, and one without programs', async () => {
    const e = engine('Google Inc.');
    lookNow();
    await makeRoom();
    expect(e.asked()).toBe(0);
    engine('Apple Computer, Inc.');
    vi.stubGlobal('WebAssembly', undefined);
    expect(() => lookNow()).not.toThrow();
  });

  it('looks a few times after another page, not for long', async () => {
    let now = 0, looks = 0;
    vi.stubGlobal('performance', { now: () => now });
    await makeRoom(() => void looks++, 6, 0);
    expect(looks).toBe(6);
    looks = 0;
    await makeRoom(() => (looks++, void (now += 200)), 6, 0);
    expect(looks).toBe(3);
  });

  it('only after another page of the game in the same tab', () => {
    const page = (type: string, referrer: string): boolean => {
      vi.stubGlobal('performance', { getEntriesByType: () => [{ type }] });
      vi.stubGlobal('document', { referrer });
      vi.stubGlobal('location', { origin: 'https://town.test' });
      return followsAnother();
    };
    expect(page('navigate', '')).toBe(false);
    expect(page('navigate', 'https://elsewhere.test/a')).toBe(false);
    expect(page('navigate', 'https://town.test/?x')).toBe(true);
    expect(page('reload', '')).toBe(true);
  });
});
