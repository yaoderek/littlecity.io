// Gold rising (gold.system.ts): a coin rises from the building on each `earned` and reaches the count;
// never more than one sets off a second; a building's waiting coins merge; a return's shower is capped;
// nothing in Free build.

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { createSignals } from '@/life/signals';
import { recordingStage } from '../testing/stage';
import { useEmpire } from './empire';
import gold, { FLY, goldOn, RISE, riseTo } from './gold.system';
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
