// Discovery (discovery.system.ts): stars over the new building, its name for three seconds, its blocks
// and gold flying to the counts; several at once play one after the other; nothing in Free build.

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { createSignals } from '@/life/signals';
import { takeCelebrations } from '../feedback/celebrate';
import { recordingStage } from '../testing/stage';
import discovery, { discoveryOn, labelsOn, NAME_FOR } from './discovery.system';
import { useEmpire } from './empire';
import gold, { goldOn } from './gold.system';
import { fakeEmpire, type FakeEmpire } from './testing/fake';

function run(e: FakeEmpire | null) {
  const rec = recordingStage();
  const signals = createSignals(1);
  const ctx = { stage: rec.stage, signals, seed: 1 };
  const g = gold.create(ctx);
  const st = discovery.create(ctx);
  if (e) useEmpire(rec.stage, e);
  const step = (seconds: number): void => {
    for (let i = 0; i < Math.round(seconds * 20); i++) {
      const dt = signals.advance(1 / 20);
      discovery.update(st, dt, signals, ctx);
      gold.update(g, dt, signals, ctx);
    }
  };
  return { rec, step, on: () => discoveryOn(rec.stage)!, coins: () => goldOn(rec.stage)! };
}

describe('discovery', () => {
  test('Free build: nothing', () => {
    const { rec, step } = run(null);
    step(1);
    expect(rec.spawned.length).toBe(0);
    expect(labelsOn(rec.stage)).toEqual([]);
  });

  test('stars over it, its name for three seconds, its blocks and gold flying to the counts', () => {
    const e = fakeEmpire();
    const { rec, step, on, coins } = run(e);
    step(0.1);
    e.emit('discovered', { entry: 'windmill', at: key(10, 1, 10), gold: 120, blocks: 6 });
    step(0.1);
    expect(takeCelebrations(rec.stage).length).toBe(1);
    step(0.4);
    expect(on().stars).toBeGreaterThanOrEqual(3);
    expect(labelsOn(rec.stage).map((l) => l.entry)).toEqual(['windmill']);
    step(1);
    // Six block cards, then coins and the stars going up after them.
    expect(coins().launched).toBeGreaterThanOrEqual(6 + 4 + 3);
    step(NAME_FOR);
    expect(labelsOn(rec.stage)).toEqual([]);
    step(4);
    expect(coins().flying).toBe(0);
    expect(on().stars).toBe(0);
  });

  test('several at once: one after the other', () => {
    const e = fakeEmpire();
    const { step, on } = run(e);
    step(0.1);
    for (const entry of ['a', 'b', 'c']) e.emit('discovered', { entry, at: key(10, 1, 10), gold: 10, blocks: 2 });
    step(0.1);
    expect(on().played).toBe(1);
    expect(on().queue).toBe(2);
    step(10);
    expect(on().played).toBe(3);
  });
});
