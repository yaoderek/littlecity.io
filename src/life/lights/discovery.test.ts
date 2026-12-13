// Discovery (discovery.system.ts): a pencil line round the new building, its name for four seconds, its
// blocks (and gold, once there is gold) flying to the counts; several at once play one after the other; nothing in Free build.

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { createSignals } from '@/life/signals';
import { takeCelebrations } from '../feedback/celebrate';
import { recordingStage } from '../testing/stage';
import discovery, { discoveryOn, labelsOn, lineAt, LINE_RUN, NAME_FOR } from './discovery.system';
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

  test('a pencil line round it, its name for four seconds, its blocks and gold flying to the counts; no stars', () => {
    const e = fakeEmpire();
    const { rec, step, on, coins } = run(e);
    step(0.1);
    e.emit('discovered', { entry: 'windmill', at: key(10, 1, 10), gold: 120, blocks: 6 });
    step(0.1);
    // No pop, no burst: the building is as it was built.
    expect(takeCelebrations(rec.stage).length).toBe(0);
    step(0.4);
    expect(on().strokes).toBeGreaterThanOrEqual(1);
    expect(labelsOn(rec.stage).map((l) => l.entry)).toEqual(['windmill']);
    step(1);
    // The line has run right round: four sides.
    expect(on().strokes).toBe(4);
    // Six block cards, then its gold: one coin, the same as every paying click's (Home 10); never a star.
    expect(coins().launched).toBe(6 + 1);
    step(NAME_FOR);
    expect(labelsOn(rec.stage)).toEqual([]);
    step(4);
    expect(coins().flying).toBe(0);
    expect(on().strokes).toBe(0);
  });

  test('before gold: block cards only, no coins', () => {
    const e = fakeEmpire();
    const { step, coins } = run(e);
    step(0.1);
    e.emit('discovered', { entry: 'first-shape.beside', at: key(10, 1, 10), gold: 0, blocks: 3 });
    step(2);
    expect(coins().launched).toBe(3);
  });

  test('the line runs once round and fades with the name', () => {
    expect(lineAt(0).drawn).toBe(0);
    expect(lineAt(LINE_RUN).drawn).toBe(1);
    expect(lineAt(2).strength).toBeCloseTo(0.9);
    expect(lineAt(0.3 + NAME_FOR).strength).toBe(0);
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
