import { describe, expect, it } from 'vitest';
import { createPacer, drawCost, type Pacer } from './pacer';
import { qualityLevels } from './quality';

/**
 * A screen of `refresh` ms, a card that takes `card()` ms and a page that works `work` ms. As a browser has it: the page is
 * given a refresh when it is done with the frame before and the card has begun on it. `late`: frames begun later after the
 * last than the pace has it.
 */
function play(p: Pacer, o: { seconds: number; refresh: number; card: () => number; work: (n: number) => number; from?: number }): { late: number; changes: number[] } {
  /** (The clock counts the wait for the frame before too, and a card with time takes it.) */
  const clock = (card: number, full: boolean): number => (full ? card * 1.9 : Math.max(card, Math.min(card * 1.9, 0.6 * p.every * o.refresh)));
  const from = o.from ?? 0, changes: number[] = [];
  let pageFree = 0, cardFree = 0, began = 0, last = 0, n = 0, late = 0, prev = 0;
  for (let i = 1; i * o.refresh < o.seconds * 1000; i++) {
    const now = from + i * o.refresh;
    if (now < pageFree || now < began) continue;
    if (!p.beat(now)) continue;
    const to = p.drawn(prev, false, true);
    if (to !== null) changes.push(to);
    prev = o.work(n);
    const card = o.card();
    pageFree = now + prev;
    if (n % 6 === 0) p.card(clock(card, cardFree > pageFree));
    began = Math.max(pageFree, cardFree);
    cardFree = began + card;
    if (n++ && i - last > p.every) late++;
    last = i;
  }
  return { late: late / n, changes };
}
const at = (dpr: number, w: number, h: number, level = 0) => {
  const levels = qualityLevels(dpr, true);
  const p = createPacer({ levels, level, width: w, height: h });
  /** A card that takes `ms` at the sharpest level. */
  const card = (ms: number) => () => (ms * drawCost(levels[p.level]!, w, h)) / drawCost(levels[0]!, w, h);
  return { p, levels, card };
};

describe('an even beat on a fast screen', () => {
  it('leaves a 60 Hz screen, and a card that tells nothing, to the governor', () => {
    const { p, card } = at(1, 2560, 1440);
    play(p, { seconds: 5, refresh: 16.67, card: card(14), work: () => 5 });
    expect(p.on).toBe(false);
    expect(p.every).toBe(1);
    const q = at(2, 1512, 862).p;
    let t = 0;
    for (let i = 0; i < 900; i++) if (q.beat((t += 8.33))) expect(q.drawn(3, false, true)).toBeNull();
    expect(q.on).toBe(false);
  });

  it('a card a little too slow for 120 a second: a sharp step down, then every refresh, evenly', () => {
    const { p, levels, card } = at(2, 1512, 862);
    play(p, { seconds: 10, refresh: 8.33, card: card(9), work: () => 4 });
    expect(p.on).toBe(true);
    expect(p.every).toBe(1);
    expect(levels[p.level]!.halfInk).toBe(false);
    expect(levels[p.level]!.pixelRatio).toBeGreaterThanOrEqual(1.5);
    const then = play(p, { seconds: 20, refresh: 8.33, card: card(9), work: () => 4, from: 1e6 });
    expect(then.late).toBe(0);
    expect(then.changes).toEqual([]);
  });

  it('too much for every refresh at any sharp level: every second one, at the sharpest that fits, and no half-resolution ink', () => {
    const { p, levels, card } = at(1, 3440, 1440, 1);
    play(p, { seconds: 10, refresh: 6.94, card: card(12.5), work: () => 4 });
    expect(p.every).toBe(2);
    expect(levels[p.level]).toMatchObject({ superSample: 1.5, halfInk: false });
    const then = play(p, { seconds: 20, refresh: 6.94, card: card(12.5), work: () => 4, from: 1e6 });
    expect(then.late).toBe(0);
  });

  it("the page's own work too long for a refresh one frame in five: an even half, and the sharpness is not touched for it", () => {
    const { p } = at(2, 1512, 862);
    play(p, { seconds: 10, refresh: 8.33, card: () => 4, work: (n) => (n % 5 ? 4 : 11) });
    expect(p.level).toBe(0);
    expect(p.every).toBe(2);
    expect(play(p, { seconds: 10, refresh: 8.33, card: () => 4, work: (n) => (n % 5 ? 4 : 11), from: 1e6 }).late).toBe(0);
  });

  it('takes the ground back once there is room, not at once, and does not go to and fro', () => {
    const { p, card } = at(2, 1512, 862);
    let ms = 9, now = 0;
    const run = (seconds: number) => {
      const r = play(p, { seconds, refresh: 8.33, card: () => card(ms)(), work: () => 4, from: now });
      now += seconds * 1000;
      return r;
    };
    run(10);
    expect(p.level).toBeGreaterThan(0);
    ms = 4;
    expect(run(8).changes).toEqual([]);
    run(25);
    expect(p.level).toBe(0);
    // A fight and a calm by turns, ten seconds each, for four minutes: a handful of changes, not one at each.
    let changes = 0;
    for (let k = 0; k < 24; k++) {
      ms = k % 2 ? 4 : 9;
      changes += run(10).changes.length;
    }
    expect(changes).toBeLessThanOrEqual(7);
  });

  it('a fight that wanted every second refresh is over: back to every one, though a card with time takes it', () => {
    const { p, card } = at(2, 1512, 862);
    let ms = 13, now = 0;
    const run = (seconds: number) => {
      play(p, { seconds, refresh: 8.33, card: () => card(ms)(), work: () => 4, from: now });
      now += seconds * 1000;
    };
    run(12);
    expect(p.every).toBe(2);
    ms = 5;
    run(60);
    expect(p.every).toBe(1);
  });

  it('a sharper level waits for a calm moment, but not for ever; a step down does not wait', () => {
    const run = (calmFrom: number, seconds: number): number[] => {
      const { p, card } = at(1, 2560, 1440, 1);
      const changes: number[] = [];
      let now = 0;
      for (let i = 0; now < seconds * 1000; i++) {
        now += 8.33;
        if (!p.beat(now)) continue;
        if (p.drawn(3, false, true, now >= calmFrom * 1000) !== null) changes.push(Math.round(now / 1000));
        if (i % 6 === 0) p.card(card(6)());
      }
      return changes;
    };
    expect(run(0, 60)[0]).toBeLessThan(10);
    const later = run(20, 60)[0]!;
    expect(later).toBeGreaterThanOrEqual(20);
    expect(later).toBeLessThanOrEqual(22);
    const never = run(Infinity, 60)[0]!;
    expect(never).toBeGreaterThan(28);
    expect(never).toBeLessThan(36);
    const { p, card } = at(2, 1512, 862);
    let now = 0, first: number | null = null;
    for (let i = 0; i < 1200 && first === null; i++) {
      // (Every third frame a refresh late for the card.)
      now += i % 3 ? 8.33 : 16.67;
      if (p.beat(now)) first = p.drawn(3, false, true, false);
      if (i % 6 === 0) p.card(card(9)());
    }
    expect(first).toBeGreaterThan(0);
    expect(now).toBeLessThan(4000);
  });

  it('late for something neither the card nor the page tells of: it draws less until it is not', () => {
    const { p } = at(2, 1512, 862);
    // Every fourth frame is shown a refresh late whatever is drawn, until less than half a refresh is.
    let now = 0, n = 0;
    const cost = () => (5.6 * drawCost(qualityLevels(2, true)[p.level]!, 1512, 862)) / drawCost(qualityLevels(2, true)[0]!, 1512, 862);
    for (let i = 0; i < 6000; i++) {
      now += 8.33 * (n % 4 === 0 && cost() > 5 ? 2 : 1);
      if (!p.beat(now)) continue;
      p.drawn(4, false, true);
      if (n++ % 6 === 0) p.card(cost());
    }
    expect(p.level).toBeGreaterThan(0);
    expect(cost()).toBeLessThanOrEqual(5);
  });

  it('a window moved to a slower screen, and back', () => {
    const { p, card } = at(1, 2560, 1440, 1);
    play(p, { seconds: 6, refresh: 6.94, card: card(12), work: () => 4 });
    expect(p.on).toBe(true);
    play(p, { seconds: 12, refresh: 16.67, card: card(12), work: () => 4, from: 1e6 });
    expect(p.on).toBe(false);
    expect(p.every).toBe(1);
    play(p, { seconds: 6, refresh: 6.94, card: card(12), work: () => 4, from: 2e6 });
    expect(p.on).toBe(true);
  });

  /** Refreshes of a 120 Hz screen as a browser tells them, `off(i)` ms from when they were; a frame drawn at `p`'s pace is `late(n)` or not. */
  const told = (p: Pacer, o: { seconds: number; from: number; off: (i: number) => number; card: number; late?: (n: number) => boolean }): { gaps: number[]; changes: number[] } => {
    const gaps: number[] = [], changes: number[] = [];
    let last = NaN, skip = 0, n = 0;
    for (let i = 1; (i * 1000) / 120 < o.seconds * 1000; i++) {
      if (skip-- > 0) continue;
      const now = o.from + (i * 1000) / 120 + o.off(i);
      if (!p.beat(now)) continue;
      const to = p.drawn(5, false, true);
      if (to !== null) changes.push(to);
      if (last === last) gaps.push(now - last);
      last = now;
      p.card(o.card);
      skip = o.late?.(n++) ? 2 : 0;
    }
    return { gaps, changes };
  };
  /** A number from -1 to 1 that looks like chance and is the same every run. */
  const chance = (i: number): number => ((Math.sin(i * 12.9898) * 43758.5453) % 1);

  it('reads the screen by many refreshes, however unevenly the browser tells them', () => {
    const { p } = at(1, 2560, 1440, 1);
    told(p, { seconds: 4, from: 0, off: (i) => 1.6 * chance(i), card: 12, late: (n) => p.every === 1 && n % 2 === 0 });
    expect(p.every).toBe(2);
    told(p, { seconds: 10, from: 5e5, off: (i) => 1.6 * chance(i), card: 12 });
    expect(p.refresh).toBeCloseTo(8.33, 1);
    expect(p.every).toBe(2);
    // One early and one late by turns (5 and 11.6 ms), for as long as it likes: the same screen, the same pace.
    const { gaps } = told(p, { seconds: 20, from: 1e6, off: (i) => (i % 2 ? 1.65 : -1.65), card: 12 });
    expect(p.refresh).toBeCloseTo(8.33, 1);
    expect(p.every).toBe(2);
    expect(gaps.filter((g) => g > 20)).toEqual([]);
  });

  it('a first reading that was wrong is soon put right', () => {
    const { p } = at(1, 2560, 1440, 1);
    let now = 0;
    for (let i = 0; i < 62; i++) p.beat((now += i % 2 ? 5 : 11.6));
    told(p, { seconds: 3, from: now, off: (i) => 1.6 * chance(i), card: 12 });
    expect(p.refresh).toBeCloseTo(8.33, 1);
  });

  it('a few late frames while the card has time to spare: the sharpness stays', () => {
    const { p } = at(1, 2560, 1440, 1);
    told(p, { seconds: 4, from: 0, off: () => 0, card: 12, late: (n) => p.every === 1 && n % 2 === 0 });
    expect([p.every, p.level]).toEqual([2, 1]);
    const few = told(p, { seconds: 12, from: 1e6, off: () => 0, card: 11.5, late: (n) => n % 20 === 0 });
    expect(few.gaps.filter((g) => g > 20).length).toBeGreaterThan(20);
    expect(few.changes).toEqual([]);
    // The same few, and the card's clock full: it is the card's, one sharp step down.
    const full = told(p, { seconds: 6, from: 2e6, off: () => 0, card: 17, late: (n) => n % 20 === 0 });
    expect(full.changes.length).toBeGreaterThan(0);
    expect(qualityLevels(1, true)[p.level]!.halfInk).toBe(false);
  });

  it('a lull between two busy stretches: the pace stays; a long quiet: every refresh', () => {
    const { p } = at(1, 2560, 1440, 1);
    told(p, { seconds: 4, from: 0, off: () => 0, card: 12, late: (n) => p.every === 1 && n % 2 === 0 });
    expect(p.every).toBe(2);
    let from = 1e6;
    for (let k = 0; k < 6; k++) {
      told(p, { seconds: 8, from, off: () => 0, card: 5 });
      told(p, { seconds: 4, from: from + 8000, off: () => 0, card: 12 });
      from += 12_000;
      expect(p.every).toBe(2);
    }
    told(p, { seconds: 40, from, off: () => 0, card: 5 });
    expect(p.every).toBe(1);
  });

  it('from a 144 Hz screen to a 120 Hz one', () => {
    const { p, card } = at(1, 2560, 1440, 1);
    play(p, { seconds: 6, refresh: 6.94, card: card(12), work: () => 4 });
    expect(p.refresh).toBeCloseTo(6.94, 1);
    play(p, { seconds: 12, refresh: 8.33, card: card(12), work: () => 4, from: 1e6 });
    expect(p.refresh).toBeCloseTo(8.33, 1);
  });
});
