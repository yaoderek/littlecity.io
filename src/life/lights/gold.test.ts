// Gold rising (gold.system.ts): a coin rises from the building on each `earned` and reaches the count;
// never more than one sets off a second; a building's waiting coins merge; a return's shower is capped;
// nothing in Free build.

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { createSignals } from '@/life/signals';
import { recordingStage } from '../testing/stage';
import { useEmpire } from './empire';
import gold, { blockCardsNow, COIN_SIZE, coinFrom, coinTaken, expectBlockCards, firstSale, FLY, goldOn, onBlockCards, onStarsLanded, RISE, riseTo, steady, TOKEN } from './gold.system';
import { fakeEmpire, type FakeEmpire } from './testing/fake';

function run(e: FakeEmpire | null) {
  const rec = recordingStage();
  const signals = createSignals(1);
  const ctx = { stage: rec.stage, signals, seed: 1 };
  const st = gold.create(ctx);
  if (e) useEmpire(rec.stage, e);
  const step = (seconds: number): void => {
    for (let i = 0; i < Math.round(seconds * 30); i++) gold.update(st, signals.advance(1 / 30), signals, ctx);
  };
  return { rec, step, on: () => goldOn(rec.stage)! };
}

describe('gold rising', () => {
  test('Free build: nothing', () => {
    const { rec, step } = run(null);
    step(1);
    expect(rec.spawned.length).toBe(0);
  });

  test('a coin rises from the building that earned and reaches the count', () => {
    const e = fakeEmpire();
    const { step, on, rec } = run(e);
    step(0.1);
    e.emit('earned', { at: key(10, 1, 10), gold: 5 });
    step(0.2);
    expect(on().flying).toBe(1);
    // It rises from the building: above its door, going up.
    const coin = rec.spawned.find((r) => r.visible && !r.released && r.matrix[13]! > 1)!;
    expect(Math.abs(coin.matrix[12]! - 10.5)).toBeLessThan(1);
    step(RISE + FLY);
    expect(on().arrived).toBe(1);
    expect(on().flying).toBe(0);
  });

  test('never a storm: one sets off a second at most, and a building\'s waiting coins merge into one', () => {
    const e = fakeEmpire();
    const { step, on } = run(e);
    step(0.1);
    for (let i = 0; i < 6; i++) e.emit('earned', { at: key(10 + i, 1, 10), gold: 5 });
    for (let i = 0; i < 6; i++) e.emit('earned', { at: key(10, 1, 10), gold: 5 });
    expect(on().waiting).toBe(6);
    step(2.05);
    expect(on().launched).toBeLessThanOrEqual(3);
    step(10);
    // Six buildings, six coins: the second building's extra coins went up as one.
    expect(on().launched).toBe(6);
  });

  test('back from time away: one shower, capped', () => {
    const e = fakeEmpire();
    const { step, on } = run(e);
    step(0.1);
    e.emit('away', { hours: 3, gold: 9000, by: Array.from({ length: 40 }, (_, i) => ({ at: key(5 + i, 1, 10), gold: 200 })) });
    expect(on().launched).toBeLessThanOrEqual(30);
    expect(on().launched).toBeGreaterThanOrEqual(20);
    step(8);
    expect(on().flying).toBe(0);
  });

  test('a prize flies to the counts outside the queue', () => {
    const e = fakeEmpire();
    const { step, on, rec } = run(e);
    step(0.1);
    riseTo(rec.stage, 10, 2, 10, 4, { big: 1.5 });
    riseTo(rec.stage, 10, 2, 10, 3, { card: 'blocks' });
    expect(on().flying).toBe(7);
    step(4);
    expect(on().arrived).toBe(7);
  });
});

describe('steady income raises no coin (Derek, 2026-12-09)', () => {
  test('a producer\'s steady pay: no coin; one-time pay elsewhere: a coin; the rules\' `why` decides when given', () => {
    const stall = key(10, 1, 10);
    const e = fakeEmpire({ producers: [{ key: 'stall@1', kind: 'stall', at: stall, rate: 0.3, staffed: true }] });
    const { step, on } = run(e);
    step(0.1);
    e.emit('earned', { at: stall, gold: 5 });
    step(1.2);
    expect(on().launched).toBe(0);
    e.emit('earned', { at: stall, gold: 5, why: 'rate' } as never);
    step(1.2);
    expect(on().launched).toBe(0);
    e.emit('earned', { at: stall, gold: 30, why: 'gather' } as never);
    step(1.2);
    expect(on().launched).toBe(1);
    e.emit('earned', { at: key(30, 1, 30), gold: 8 });
    step(1.2);
    expect(on().launched).toBe(2);
    expect(steady({ at: 5 }, () => [{ at: 5 }])).toBe(true);
    expect(steady({ at: 5, why: 'deal' }, () => [{ at: 5 }])).toBe(false);
    expect(COIN_SIZE).toBeCloseTo(1 / 1.4);
  });

  test('(Home 10) a paying click: one coin from where the click was, at once; the pay counted there later (or just now) raises no second', () => {
    const e = fakeEmpire();
    const { step, on, rec } = run(e);
    step(0.1);
    const stall = key(10, 1, 10);
    // The click, then the pay some seconds later (a tapped crop, carried in).
    coinFrom(rec.stage, 30.5, 3, 30.5, stall);
    step(0.1);
    expect(on()).toMatchObject({ launched: 1, flying: 1, waiting: 0 });
    const coin = rec.spawned.find((r) => r.visible && !r.released && r.params[3] === TOKEN)!;
    expect(Math.abs(coin.matrix[12]! - 30.5)).toBeLessThan(1);
    step(4);
    e.emit('earned', { at: stall, gold: 30, why: 'gather' } as never);
    step(1.2);
    expect(on().launched).toBe(1);
    // The next one-time pay there is its own.
    e.emit('earned', { at: stall, gold: 30, why: 'gather' } as never);
    step(1.2);
    expect(on().launched).toBe(2);
    // The pay first, the click's coin in the same moment (salvage landed): the cell's own coin never sets off.
    const wreck = key(50, 0, 50);
    e.emit('earned', { at: wreck, gold: 40, why: 'salvage' } as never);
    coinFrom(rec.stage, 20.5, 1, 20.5, wreck);
    step(1.2);
    expect(on().launched).toBe(3);
    // Told beforehand with no coin of its own yet (the spar's barrel, opened later).
    coinTaken(rec.stage, stall);
    e.emit('earned', { at: stall, gold: 40, why: 'spar' } as never);
    step(1.2);
    expect(on().launched).toBe(3);
    coinFrom(rec.stage, 12, 1, 12);
    expect(on().launched).toBe(4);
    // Steady income is never taken for a click's pay.
    coinTaken(rec.stage, stall);
    e.emit('earned', { at: stall, gold: 1, why: 'rate' } as never);
    e.emit('earned', { at: stall, gold: 9, why: 'deal' } as never);
    step(1.2);
    expect(on().launched).toBe(4);
  });

  test('(Home 10b) a tap paid at the tap: one coin; what the town gathers by itself (why auto): none, and it takes no click\'s place', () => {
    const e = fakeEmpire();
    const { step, on, rec } = run(e);
    step(0.1);
    const crop = key(12, 1, 12);
    // The rules pay a tapped crop at its cell as it is tapped; the click's coin follows in the same moment.
    e.emit('earned', { at: crop, gold: 30, why: 'gather' } as never);
    coinFrom(rec.stage, 12.5, 2, 12.5, crop);
    step(1.2);
    expect(on()).toMatchObject({ launched: 1, waiting: 0 });
    // A barn's or a taught gatherer's load: no coin, ever, and nothing queued.
    const barn = key(14, 1, 12);
    for (let i = 0; i < 5; i++) {
      e.emit('earned', { at: barn, gold: 12, why: 'auto' } as never);
      step(1.2);
    }
    expect(on()).toMatchObject({ launched: 1, waiting: 0 });
    // A click told beforehand is not used up by a quiet pay at the same cell.
    coinTaken(rec.stage, crop);
    e.emit('earned', { at: crop, gold: 12, why: 'auto' } as never);
    e.emit('earned', { at: crop, gold: 30, why: 'gather' } as never);
    step(1.2);
    expect(on().launched).toBe(1);
  });

  test('(Home 06a) the first sale: one coin from the Stall, once; never again for steady pay', () => {
    const stall = key(10, 1, 10);
    const e = fakeEmpire({ producers: [{ key: 'stall@1', kind: 'stall', at: stall, rate: 0.3, staffed: true }] });
    let bought = false;
    Object.assign(e, { gold: 1, chapter: 2, knows: (idea: string) => idea === 'buying' && bought });
    const { step, on } = run(e);
    step(0.1);
    e.emit('earned', { at: stall, gold: 1, why: 'rate' } as never);
    step(1.2);
    expect(on().launched).toBe(1);
    Object.assign(e, { gold: 2 });
    e.emit('earned', { at: stall, gold: 1, why: 'rate' } as never);
    step(1.2);
    expect(on().launched).toBe(1);
    // What counts as the first sale: no gold before this pay, nothing ever bought with gold, the Stall's chapter.
    expect(firstSale({ gold: 1, chapter: 2, knows: () => false }, 1)).toBe(true);
    expect(firstSale({ gold: 40, chapter: 2, knows: () => false }, 1)).toBe(false);
    expect(firstSale({ gold: 1, chapter: 2, knows: () => true }, 1)).toBe(false);
    // (Fighting 26) A Stall that earns has ended chapter 2, so her first sale is in chapter 3; from chapter 4 a town has sold.
    expect(firstSale({ gold: 1, chapter: 3, knows: () => false }, 1)).toBe(true);
    expect(firstSale({ gold: 1, chapter: 4, knows: () => false }, 1)).toBe(false);
    expect(firstSale({ gold: 1 }, 1)).toBe(false);
    bought = true;
  });

  test('blocks: each card says when it lands at the Blocks count, and what is still flying or still to come', () => {
    const e = fakeEmpire();
    const { step, rec } = run(e);
    step(0.1);
    const heard: { landed: number; flying: number; expected: number }[] = [];
    const off = onBlockCards(rec.stage, (p) => heard.push({ ...p }));
    expectBlockCards(rec.stage, 'trader', 2);
    riseTo(rec.stage, 5, 1, 5, 3, { card: 'blocks' });
    riseTo(rec.stage, 5, 1, 5, 2);
    expect(blockCardsNow(rec.stage)).toEqual({ flying: 3, expected: 2 });
    step(0.5);
    expect(heard).toEqual([]);
    step(RISE + FLY + 0.5);
    // Three cards landed (the coins are not the Blocks count's), in one frame or several, and nothing more is flying.
    expect(heard.reduce((n, h) => n + h.landed, 0)).toBe(3);
    expect(heard[heard.length - 1]).toMatchObject({ flying: 0, expected: 2 });
    expectBlockCards(rec.stage, 'trader', 0);
    expect(blockCardsNow(rec.stage)).toEqual({ flying: 0, expected: 0 });
    off();
  });

  test("a discovery's stars land at the almanac's button, never at the gold or the Blocks count", () => {
    const e = fakeEmpire();
    const { step, rec } = run(e);
    step(0.1);
    let stars = 0;
    let cards = 0;
    const offs = [onStarsLanded(rec.stage, (n) => (stars += n)), onBlockCards(rec.stage, (p) => (cards += p.landed))];
    riseTo(rec.stage, 5, 1, 5, 4, { star: true });
    step(RISE + FLY + 0.6);
    expect(stars).toBe(4);
    expect(cards).toBe(0);
    for (const off of offs) off();
  });
});
