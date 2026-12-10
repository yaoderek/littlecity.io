// A happy and an unhappy town (mood.system.ts): the crowd strolls and lingers when happy, hurries and does
// not linger when unhappy; bunting unrolls across the main street when happy and rolls back up after;
// shutters swing shut when unhappy and open again; the give at each edge; nothing in Free build.

import { describe, expect, test } from 'vitest';
import { resolveShape } from '@/resolve/index';
import { flatTerrain, TownBuilder } from '@/scenario';
import { emptyWorld } from '@/world/world';
import { createSignals } from '@/life/signals';
import { recordingStage } from '../testing/stage';
import { useEmpire } from './empire';
import mood, { buntingAcross, moodOf, moodOn } from './mood.system';
import { fakeEmpire, type FakeEmpire } from './testing/fake';

function town() {
  const terrain = flatTerrain(3);
  const b = new TownBuilder(emptyWorld(3), terrain);
  // A street running east to west with houses on both sides.
  b.path(16, 20, 26, 20);
  for (const x of [17, 19, 21, 23, 25]) b.house(x, 19).house(x, 21);
  return { shape: resolveShape(b.world, terrain), dressing: null };
}

function run(e: FakeEmpire | null) {
  const t = town();
  const rec = recordingStage();
  const signals = createSignals(1);
  const ctx = { stage: rec.stage, signals, seed: 1 };
  const st = mood.create(ctx);
  mood.sync!(st, t, null, ctx);
  if (e) useEmpire(rec.stage, e);
  const step = (seconds: number): void => {
    for (let i = 0; i < Math.round(seconds * 20); i++) mood.update(st, signals.advance(1 / 20), signals, ctx);
  };
  return { rec, step, shape: t.shape, on: () => moodOn(rec.stage)! };
}

describe('a happy and an unhappy town', () => {
  test('the mood has a little give at each edge', () => {
    expect(moodOf(71, 'plain')).toBe('happy');
    expect(moodOf(68, 'happy')).toBe('happy');
    expect(moodOf(65, 'happy')).toBe('plain');
    expect(moodOf(34, 'plain')).toBe('unhappy');
    expect(moodOf(38, 'unhappy')).toBe('unhappy');
    expect(moodOf(40, 'unhappy')).toBe('plain');
  });

  test('bunting goes across the street between houses facing each other', () => {
    const { shape } = run(null);
    const strings = buntingAcross(shape, 6);
    expect(strings.length).toBeGreaterThanOrEqual(2);
    for (const b of strings) {
      expect(Math.abs(b.ax - b.bx) < 0.01 || Math.abs(b.az - b.bz) < 0.01).toBe(true);
      expect(Math.hypot(b.bx - b.ax, b.bz - b.az)).toBeLessThanOrEqual(2.01);
    }
  });

  test('Free build: nothing drawn', () => {
    const { rec, step } = run(null);
    step(1);
    expect(rec.spawned.length).toBe(0);
  });

  test('happy: bunting unrolls; then plain: it rolls back up and is gone', () => {
    const e = fakeEmpire({ happiness: 80 });
    const { rec, step, on } = run(e);
    step(0.2);
    expect(on().mood).toBe('happy');
    step(2.5);
    expect(on().unroll).toBe(1);
    expect(rec.spawned.filter((r) => r.visible && !r.released).length).toBe(on().strings);
    e.happiness = 50;
    step(2.5);
    expect(on().unroll).toBe(0);
    expect(rec.spawned.filter((r) => r.visible && !r.released).length).toBe(0);
  });

  test('unhappy: the shutters swing shut, and open again after', () => {
    const e = fakeEmpire({ happiness: 20 });
    const { step, on } = run(e);
    step(0.1);
    expect(on().mood).toBe('unhappy');
    expect(on().shutters).toBeGreaterThan(0);
    step(10);
    expect(on().shut).toBe(on().shutters);
    e.happiness = 50;
    step(10);
    expect(on().shut).toBe(0);
  });
});
