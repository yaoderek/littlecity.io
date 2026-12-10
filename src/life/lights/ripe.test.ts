// Ripe bubbles and gathering (ripe.system.ts): a bubble over each ripe grower; a tap gathers it through
// `gather(key, 'tap')`; the goods go stop by stop with `carried(id, stop)` for each; the pay rises at the
// end; a long wait gets a first coin when the work begins; a miss is not taken; nothing in Free build.
// (No board here: the goods are taken along at a walk's pace; the people's part is the town's chains.)

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { createSignals } from '@/life/signals';
import { recordingStage } from '../testing/stage';
import { useEmpire } from './empire';
import gold, { goldOn } from './gold.system';
import ripe, { ripeOn } from './ripe.system';
import { tapAt } from './taps';
import { fakeEmpire, type FakeEmpire } from './testing/fake';

function run(e: FakeEmpire | null) {
  const rec = recordingStage();
  const signals = createSignals(1);
  const ctx = { stage: rec.stage, signals, seed: 1 };
  const g = gold.create(ctx);
  const st = ripe.create(ctx);
  if (e) useEmpire(rec.stage, e);
  const step = (seconds: number): void => {
    for (let i = 0; i < Math.round(seconds * 20); i++) {
      const dt = signals.advance(1 / 20);
      ripe.update(st, dt, signals, ctx);
      gold.update(g, dt, signals, ctx);
    }
  };
  return { rec, step, on: () => ripeOn(rec.stage)!, coins: () => goldOn(rec.stage)! };
}

const down = (x: number, z: number) => ({ origin: [x + 0.5, 30, z + 0.5] as const, dir: [0, -1, 0] as const });

describe('ripe bubbles and gathering', () => {
  test('Free build: nothing drawn, a tap not taken', () => {
    const { rec, step } = run(null);
    step(1);
    expect(rec.spawned.length).toBe(0);
    expect(tapAt(rec.stage, down(10, 10))).toBe(false);
  });

  test('a bubble over each ripe grower; a tap gathers it, the goods go stop by stop, the pay rises at the end', () => {
    const stops = [key(14, 1, 10), key(18, 1, 10)];
    const e = fakeEmpire({ ripe: [{ key: 'wheat-field@1', at: key(10, 1, 10), kind: 'wheat-field', golden: false }, { key: 'orchard@2', at: key(30, 1, 30), kind: 'orchard', golden: true }], stops: () => stops });
    const { rec, step, on, coins } = run(e);
    step(0.6);
    expect(new Set(on().bubbles)).toEqual(new Set(['wheat-field@1', 'orchard@2']));
    expect(tapAt(rec.stage, down(10, 10))).toBe(true);
    expect(e.calls[0]).toEqual(['gather', 'wheat-field@1', 'tap']);
    step(0.6);
    expect(on().bubbles).toEqual(['orchard@2']);
    expect(on().playing).toBe(1);
    step(30);
    expect(e.calls.filter((c) => c[0] === 'carried').map((c) => c[2])).toEqual([0, 1]);
    expect(on().paid).toBe(1);
    expect(coins().launched).toBeGreaterThanOrEqual(1);
  });

  test('over ten seconds before the pay: a first coin as the work begins; a short one has none', () => {
    const far = [key(40, 1, 10)];
    const e = fakeEmpire({ ripe: [{ key: 'pier@1', at: key(10, 1, 10), kind: 'pier', golden: false }], stops: () => far });
    const { rec, step, on } = run(e);
    step(0.6);
    tapAt(rec.stage, down(10, 10));
    step(1);
    expect(on().firsts).toBe(1);
    const e2 = fakeEmpire({ ripe: [{ key: 'pier@1', at: key(10, 1, 10), kind: 'pier', golden: false }], stops: () => [key(11, 1, 10)] });
    const r2 = run(e2);
    r2.step(0.6);
    tapAt(r2.rec.stage, down(10, 10));
    r2.step(10);
    expect(r2.on().firsts).toBe(0);
    expect(r2.on().paid).toBe(1);
  });

  test('a tap that misses every bubble is not taken', () => {
    const e = fakeEmpire({ ripe: [{ key: 'pier@1', at: key(10, 1, 10), kind: 'pier', golden: false }] });
    const { rec, step } = run(e);
    step(0.6);
    expect(tapAt(rec.stage, down(25, 25))).toBe(false);
    expect(e.calls.length).toBe(0);
  });
});
