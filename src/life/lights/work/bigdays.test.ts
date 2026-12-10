// Big days pay (bigdays.system.ts): the rules' `bigDay` starts the town's scene once, and the market or the
// show is on for its `lasts`; the clock is given to the town's chains only in Empire; a wedding chain
// started by it, once.

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { createSignals } from '@/life/signals';
import { setCrowd } from '../../doors/table';
import { createCrowd } from '../../people/crowd';
import { recordingStage } from '../../testing/stage';
import { useEmpire } from '../empire';
import { fakeEmpire } from '../testing/fake';
import bigdays, { bigDaysOn, dayClock } from './bigdays.system';
import { bigDaysOf } from './hooks';

function run(empire: boolean) {
  const rec = recordingStage();
  const signals = createSignals(1);
  const ctx = { stage: rec.stage, signals, seed: 1 };
  const crowd = createCrowd();
  setCrowd(rec.stage, crowd);
  const st = bigdays.create(ctx);
  const e = empire ? fakeEmpire() : null;
  if (e) useEmpire(rec.stage, e);
  const step = (seconds: number): void => {
    for (let i = 0; i < Math.round(seconds * 20); i++) bigdays.update(st, signals.advance(1 / 20), signals, ctx);
  };
  return { e, crowd, step, on: () => bigDaysOn(rec.stage)! };
}

describe('big days', () => {
  test('Free build: no clock for the chains (each keeps its own)', () => {
    const { crowd, step } = run(false);
    step(1);
    expect(bigDaysOf(crowd)).toBeNull();
  });

  test('a market day is on for its `lasts`, and its scene is started once', () => {
    const { e, crowd, step, on } = run(true);
    step(0.1);
    const clock = bigDaysOf(crowd)!;
    expect(clock.on('market')).toBe(false);
    e!.emit('bigDay', { kind: 'market', at: key(10, 1, 10), lasts: 200 });
    step(0.1);
    expect(clock.on('market')).toBe(true);
    expect(clock.left('market')).toBeGreaterThan(190);
    expect(clock.take('market')).toBe(true);
    expect(clock.take('market')).toBe(false);
    expect(on().started).toBe(1);
    step(199);
    expect(clock.on('market')).toBe(true);
    step(2);
    expect(clock.on('market')).toBe(false);
  });

  test('a wedding is taken once; a show not heard is not on; the rules\' own list counts too', () => {
    const days: { kind: 'wedding' | 'show'; left: number; taken: boolean }[] = [{ kind: 'wedding', left: 60, taken: false }];
    let n = 0;
    const clock = dayClock(days, () => [{ kind: 'show', left: 30 }], () => void n++);
    expect(clock.take('wedding')).toBe(true);
    expect(clock.take('wedding')).toBe(false);
    expect(clock.on('show')).toBe(true);
    expect(clock.left('show')).toBe(30);
    expect(clock.take('show')).toBe(false);
    expect(clock.on('supper')).toBe(false);
    expect(n).toBe(1);
  });
});
