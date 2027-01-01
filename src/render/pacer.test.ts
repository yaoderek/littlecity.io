import { describe, expect, it } from 'vitest';
import { createPacer, drawCost, refreshOf, roomFor, type Pacer } from './pacer';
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
    const then = play(p, { seconds: 20, refresh: 6.94, card: card(12.5), work: () => 4, from: 10_000 });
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
    expect(run(3).changes).toEqual([]);
    run(30);
    expect(p.level).toBe(0);
    // A fight and a calm by turns, ten seconds each, for four minutes: a handful of changes, not one at each.
    let changes = 0;
    for (let k = 0; k < 24; k++) {
      ms = k % 2 ? 4 : 9;
      changes += run(10).changes.length;
    }
    expect(changes).toBeLessThanOrEqual(8);
  });

  it('a fight that wanted every second refresh is over: back to every one, though a card with time takes it', () => {
    const { p, card } = at(2, 1512, 862);
    let ms = 17, now = 0;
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
    expect(run(0, 60)[0]).toBeLessThan(15);
    const later = run(20, 60)[0]!;
    expect(later).toBeGreaterThanOrEqual(20);
    expect(later).toBeLessThanOrEqual(22);
    const never = run(Infinity, 60)[0]!;
    expect(never).toBeGreaterThan(28);
    expect(never).toBeLessThan(36);
    const { p, card } = at(2, 1512, 862);
    play(p, { seconds: 10, refresh: 8.33, card: card(3), work: () => 3 });
    expect([p.every, p.level]).toEqual([1, 0]);
    let now = 10_000, first: number | null = null;
    for (let i = 0; i < 1200 && first === null; i++) {
      // (Every third frame a refresh late for the card.)
      now += i % 3 ? 8.33 : 16.67;
      if (p.beat(now)) first = p.drawn(3, false, true, false);
      if (i % 6 === 0) p.card(card(9)());
    }
    expect(first).toBeGreaterThan(0);
    expect(now).toBeLessThan(14_000);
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
  const told = (p: Pacer, o: { seconds: number; from: number; off: (i: number) => number; card: number; late?: (n: number) => boolean; miss?: () => number }): { gaps: number[]; changes: number[] } => {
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
      skip = o.late?.(n++) ? (o.miss?.() ?? 2) : 0;
    }
    return { gaps, changes };
  };
  /** A number from -1 to 1 that looks like chance and is the same every run. */
  const chance = (i: number): number => ((Math.sin(i * 12.9898) * 43758.5453) % 1);

  it('reads the screen by many refreshes, however unevenly the browser tells them', () => {
    const { p } = at(1, 2560, 1440, 1);
    told(p, { seconds: 4, from: 0, off: (i) => 1.6 * chance(i), card: 12, late: (n) => p.every === 1 && n % 2 === 0 });
    expect(p.every).toBe(2);
    const over = (n: number): boolean => p.every === 1 && n % 2 === 0;
    told(p, { seconds: 10, from: 5e5, off: (i) => 1.6 * chance(i), card: 12, late: over });
    expect(p.refresh).toBeCloseTo(8.33, 1);
    expect(p.every).toBe(2);
    // One early and one late by turns (5 and 11.6 ms), for as long as it likes: the same screen, the same pace.
    const { gaps } = told(p, { seconds: 20, from: 5.1e5, off: (i) => (i % 2 ? 1.65 : -1.65), card: 12, late: over });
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
      told(p, { seconds: 4, from: from + 8000, off: () => 0, card: 12, late: (n) => p.every === 1 && n % 2 === 0 });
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

  // (Recorded on a 120 Hz laptop on its battery, the page and the card each at half their speed.)
  it('reads the screen from frames that come after one, two and three refreshes', () => {
    const mixed = (i: number): number => [16.6, 8.4, 25, 16.5, 9.5, 16.4, 16.9, 8.2, 24.3, 16.5][i % 10]! + 0.8 * chance(i);
    expect(refreshOf(Array.from({ length: 60 }, (_, i) => mixed(i)))).toBeCloseTo(8.33, 0);
    // Every screen by its own, told as unevenly as a browser does; and what is no screen's is none.
    for (const hz of [60, 72, 75, 90, 100, 120, 144, 165, 240]) expect(1000 / refreshOf(Array.from({ length: 60 }, (_, i) => 1000 / hz + (hz > 150 ? 0.4 : 1.2) * chance(i))) / hz).toBeCloseTo(1, 1);
    expect(refreshOf(Array.from({ length: 60 }, (_, i) => 5 + 30 * Math.abs(chance(i))))).toBe(0);
  });

  it('is on, and even, for a page and a card that miss refreshes from the first frame on', () => {
    const { p } = at(2, 1512, 862);
    let last = 0, now = 0, uneven = 0;
    // The card's clock says 25 ms for what it draws in 7 (it counts the wait for the frame before).
    for (let i = 0; now < 30_000; i++) {
      now += [8.3, 8.3, 16.7, 8.4, 25, 16.6][i % 6]! * (p.every > 1 ? 0 : 1) + (p.every > 1 ? 1000 / 120 : 0);
      if (!p.beat(now)) continue;
      p.drawn(9, false, now > 5000);
      p.card(p.every > 1 ? 17 : 25);
      if (now > 6000 && Math.abs(now - last - 16.7) > 4) uneven++;
      last = now;
    }
    expect(p.on).toBe(true);
    expect(p.every).toBe(2);
    expect(uneven).toBe(0);
  });

  it('never forty a second for what the clock says of a page that is late for itself', () => {
    const { p, levels } = at(2, 1512, 862);
    told(p, { seconds: 20, from: 0, off: () => 0, card: 25, late: (n) => n % 12 === 0 });
    expect(p.every).toBe(2);
    expect(levels[p.level]!.halfInk).toBe(false);
  });

  it('one fight too much for the card does not keep a 144 Hz screen slow after it: a card that turned its clock down has time to turn it up', () => {
    const { p, levels } = at(1, 2560, 1279, 1), refresh = 1000 / 144;
    let t = 0, free = 0, clock = 1, last = 0, n = 0, from = 0, slowest = 0;
    const fps: number[] = [];
    while (t < 300_000) {
      t = Math.max(t + refresh, Math.ceil(free / refresh - 1e-6) * refresh);
      if (!p.beat(t)) continue;
      const gap = t - last, real = ((11 * drawCost(levels[p.level]!, 2560, 1279)) / drawCost(levels[1]!, 2560, 1279)) * (t > 60_000 && t < 90_000 ? 2.5 : 1);
      last = t;
      p.drawn(8, false, t > 3000);
      p.card(real * clock);
      free = t + real * clock;
      // (It aims to be at work six tenths of the time.)
      const want = Math.min(4, Math.max(1, (0.6 * gap) / real));
      clock += (want - clock) * Math.min(1, gap / 1500);
      slowest = Math.max(slowest, p.every * refresh);
      n++;
      if (t - from >= 60_000) {
        fps.push((1000 * n) / (t - from));
        n = 0;
        from = t;
      }
    }
    expect(slowest).toBeLessThan(22.5);
    expect(fps[3]).toBeGreaterThan(70);
  });

  it('a faster pace that plainly fails is left again within a second, and not tried again for a minute', () => {
    const { p } = at(2, 1512, 862);
    const spans: number[] = [];
    let now = 0, was = 1, from = 0;
    // A card that takes 12 ms whatever is drawn (once the start is over): every second refresh is even, every one is not.
    for (let done = 0; now < 60_000; ) {
      now += 8.33;
      if (now < done || !p.beat(now)) continue;
      done = now + (p.every > 1 || now < 3000 ? 0 : 12);
      p.drawn(4, false, now > 3000);
      p.card(p.every > 1 ? 12 : 20);
      if (p.every === 1 && was > 1) from = now;
      if (p.every > 1 && was === 1 && from > 0) spans.push(now - from);
      was = p.every;
    }
    expect(spans).toHaveLength(1);
    expect(spans[0]!).toBeLessThan(1000);
    expect(p.level).toBe(0);
  });

  /**
   * A browser that saves the battery (Chrome's, from a fifth of the charge down) gives the page 30 a second, evenly, whatever is
   * drawn. Seen 2026-12-23: every frame counted as late for the card, and in two seconds a fight was at its softest.
   */
  it('a browser that hands out thirty a second to save the battery: the picture stays sharp, and it is known for what it is', () => {
    for (const [dpr, w, h, ms] of [[2, 1512, 862, 9], [1, 2560, 1440, 11]] as const) {
      const { p, card } = at(dpr, w, h);
      play(p, { seconds: 14.6, refresh: 8.33, card: card(ms), work: () => 7 });
      const sharp = p.level;
      expect(p.on).toBe(true);
      // (From the middle of what is judged together.)
      play(p, { seconds: 0.4, refresh: 8.33, card: card(ms), work: () => 7, from: 14_600 });
      const held = play(p, { seconds: 6, refresh: 1000 / 30, card: card(ms), work: (n) => (n % 9 ? 13 : 22), from: 15_000 });
      expect(held.changes).toEqual([]);
      expect(p.level).toBe(sharp);
      // (The governor's from here on: at a refresh of 33 ms.)
      expect(p.on).toBe(false);
      expect(p.refresh).toBeCloseTo(33.3, 0);
      // The charger is in again.
      play(p, { seconds: 6, refresh: 8.33, card: card(ms), work: () => 8, from: 21_000 });
      expect(p.on).toBe(true);
      expect(p.every).toBeLessThanOrEqual(2);
    }
  });

  it('a card a little too slow at sixty a second, one frame in four late, is no cap either: a step is given', () => {
    const { p } = at(2, 1512, 862);
    told(p, { seconds: 8, from: 0, off: () => 0, card: 17, late: () => p.every < 2 });
    expect([p.every, p.level]).toEqual([2, 0]);
    // (A refresh late whenever it is, and the card's clock well under those 25 ms.)
    told(p, { seconds: 6, from: 8000, off: () => 0, card: 17, late: (n) => p.level === 0 && n % 4 === 0 });
    expect(p.level).toBeGreaterThan(0);
  });

  /**
   * A Mac with a hundred jobs waiting, its battery low: three frames in ten late at any level and any pace. Seen 2026-12-23: a
   * fight at 28 a second and at the softest there is, for as long as it was watched, where 59 sharp ones were to be had.
   */
  it('late whatever is drawn: what is given for nothing is taken back, and not given again and again', () => {
    const { p, levels } = at(2, 1512, 862);
    let now = 0, poor = 0, was = 0, goes = 0;
    const run = (seconds: number, late: number): void => {
      for (const end = now + seconds * 1000; now < end; now += 500) {
        told(p, { seconds: 0.5, from: now, off: () => 0, card: 28, late: (n) => chance(now + n) > 1 - 2 * late, miss: () => p.every });
        const less = p.every > 2 || levels[p.level]!.halfInk || levels[p.level]!.rough === true;
        if (less) poor += 0.5;
        if (Number(less) > was) goes++;
        was = Number(less);
      }
    };
    run(120, 0.3);
    expect(p.trying).toBe(false);
    expect(poor).toBeLessThan(20);
    expect(goes).toBeLessThanOrEqual(3);
    // (Quieter, but never quite: one frame in thirty.)
    run(60, 0.03);
    expect(p.every).toBe(2);
    expect(levels[p.level]).toMatchObject({ halfInk: false });
    expect(levels[p.level]!.rough).toBeUndefined();
  });

  it('thirty a second because the card is that slow is not taken for a cap', () => {
    const { p, card } = at(2, 1512, 862);
    play(p, { seconds: 10, refresh: 8.33, card: card(9), work: () => 5 });
    const was = p.level, pace = p.every;
    // The same even 33 ms, with a card that needs 30 of them at the level now.
    const slow = play(p, { seconds: 4, refresh: 8.33, card: card(38), work: () => 5, from: 10_000 });
    expect(p.on).toBe(true);
    expect(p.level > was || p.every > pace).toBe(true);
    expect(slow.late).toBeLessThan(0.6);
  });

  it('a card that needs it draws less than sharp, and stays there; once it has time again it is back in one step', () => {
    const { p, levels, card } = at(1, 3440, 1440);
    let ms = 60, now = 0;
    const run = (seconds: number) => {
      const r = play(p, { seconds, refresh: 6.94, card: () => card(ms)(), work: () => 4, from: now });
      now += seconds * 1000;
      return r;
    };
    run(10);
    const low = p.level;
    expect(levels[low]!.halfInk || levels[low]!.rough || p.every > 2).toBe(true);
    expect(p.trying).toBe(false);
    // (A minute: nothing given back that would only be taken again more than once or twice.)
    expect(run(60).changes.length).toBeLessThanOrEqual(4);
    ms = 8;
    run(60);
    expect(p.every).toBeLessThanOrEqual(2);
    expect(levels[p.level]!.halfInk || levels[p.level]!.rough === true).toBe(false);
  });

  /** As the laptop's own 120 Hz window was measured: this share of the frames a refresh late at every refresh, by level; and the card's clock says 14 ms of them all. */
  const window120 = (dpr: number, share: (level: number) => number, seconds: number) => {
    const { p, levels } = at(dpr, dpr > 1 ? 1512 : 2560, dpr > 1 ? 862 : 1440);
    const log: { t: number; every: number; level: number }[] = [];
    let owed = 0;
    for (let i = 1; (i * 1000) / 120 < seconds * 1000; i++) {
      const now = (i * 1000) / 120;
      if (owed >= 1) {
        owed--;
        continue;
      }
      if (!p.beat(now)) continue;
      p.drawn(4.5, false, now > 2000, false);
      p.card(14);
      if (p.every === 1) owed += share(p.level);
      const l = log.at(-1);
      if (now > 2500 && (!l || l.every !== p.every || l.level !== p.level)) log.push({ t: now / 1000, every: p.every, level: p.level });
    }
    return { p, levels, log };
  };

  it('a faster pace the card cannot keep at its sharpest is kept a little less sharp, and found within ten seconds', () => {
    const { p, levels, log } = window120(2, (l) => [0.62, 0.22, 0.03][l] ?? 0, 60);
    expect(p.every).toBe(1);
    expect(levels[p.level]).toMatchObject({ pixelRatio: 1.5, halfInk: false });
    expect(log.at(-1)!.t).toBeLessThan(10);
    // Tried at the sharpest, and a little less sharp: no more changes than that.
    expect(log.map((q) => `${q.every}:${q.level}`)).toEqual(['2:0', '1:0', '1:2']);
  });

  it('never so little on a plain screen that its lines are jagged; and where no level holds, it is as it was', () => {
    const { p, levels, log } = window120(1, (l) => [0.5, 0.4, 0.3][l] ?? 0, 300);
    expect(Math.min(...log.filter((q) => q.every === 1).map((q) => levels[q.level]!.superSample))).toBeGreaterThanOrEqual(1.25);
    expect([p.every, p.level]).toEqual([2, 0]);
    // (Not at it all the time either: five minutes, a handful of tries.)
    expect(log.filter((q) => q.every === 1).length).toBeLessThanOrEqual(6);
  });
});

describe('room for a fight (Platform 39)', () => {
  const levels = qualityLevels(1, true), room = (from: number, to: number, card: number): boolean => roomFor(levels, from, to, 1, card, 1000 / 60, 2560, 1440);
  it('is not there above the level a big screen starts at on a card that sails it in 7.8 ms, and is on one twice as fast', () => {
    expect(room(1, 0, 7.8)).toBe(false);
    expect(room(1, 0, 3.9)).toBe(true);
  });
  it('is there to go back to that level, and never above it where the card does not tell', () => {
    expect(room(2, 1, 7.4)).toBe(true);
    expect(room(2, 1, 0)).toBe(true);
    expect(room(1, 0, 0)).toBe(false);
  });
});
