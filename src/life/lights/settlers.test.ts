// Settlers arriving (settlers.system.ts): a skiff comes in from far out over open water to the landing's
// shore, its people step off and walk in at the homes' doors, and it sails back out; no more than the cap
// at sea at once; nothing in Free build.

import { describe, expect, test } from 'vitest';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { flatTerrain, TownBuilder } from '@/scenario';
import { emptyWorld } from '@/world/world';
import { createSignals } from '@/life/signals';
import { recordingStage } from '../testing/stage';
import { setLanding, useEmpire } from './empire';
import { isLand } from './paths';
import settlers, { FAR, settlersOn } from './settlers.system';
import { fakeEmpire, type FakeEmpire } from './testing/fake';

const LANDING = { fire: { x: 20, z: 10 }, cove: { x: 20, z: 3 } };

function town() {
  const terrain = flatTerrain(3);
  const b = new TownBuilder(emptyWorld(3), terrain);
  b.house(22, 10).house(26, 12).path(22, 11, 26, 11);
  const shape = resolveShape(b.world, terrain);
  return { shape, dressing: resolveDressing(shape) };
}

function run(e: FakeEmpire | null) {
  const t = town();
  const rec = recordingStage(t);
  const signals = createSignals(1);
  const ctx = { stage: rec.stage, signals, seed: 1 };
  setLanding(rec.stage, LANDING);
  const st = settlers.create(ctx);
  settlers.sync!(st, t, null, ctx);
  if (e) useEmpire(rec.stage, e);
  const step = (seconds: number): void => {
    for (let i = 0; i < seconds * 20; i++) settlers.update(st, signals.advance(1 / 20), signals, ctx);
  };
  return { rec, step, shape: t.shape, on: () => settlersOn(rec.stage)! };
}

describe('settlers arriving', () => {
  test('Free build: nothing', () => {
    const { rec, step } = run(null);
    step(1);
    expect(rec.spawned.length).toBe(0);
  });

  test('a skiff sails in over open water, its people step off and go in at the homes, and it sails back out', () => {
    const e = fakeEmpire({ chapter: 2, people: 4, homes: 8 });
    const { step, on, shape } = run(e);
    step(0.1);
    const lf = on().landfall!;
    expect(lf).not.toBeNull();
    // The berth is on the water, the shore point on land, and the way in is open water all along.
    expect(isLand(shape, lf.berth.x, lf.berth.z)).toBe(false);
    expect(isLand(shape, lf.shore.x, lf.shore.z)).toBe(true);
    for (let s = 1; s < FAR; s++) {
      const u = s / FAR;
      expect(isLand(shape, lf.berth.x + (lf.far.x - lf.berth.x) * u, lf.berth.z + (lf.far.z - lf.berth.z) * u)).toBe(false);
    }
    e.emit('settlers', { n: 4 });
    step(0.5);
    const k = on().skiffs[0]!;
    expect(k.phase).toBe('in');
    expect(Math.hypot(k.x - lf.berth.x, k.z - lf.berth.z)).toBeGreaterThan(FAR - 2);
    expect(k.people.length).toBe(4);
    for (let i = 0; i < 120 && on().skiffs[0]!.phase === 'in'; i++) step(0.5);
    expect(on().skiffs[0]!.phase).toBe('off');
    step(20);
    expect(on().skiffs[0]!.people.every((p) => p.at !== 'aboard')).toBe(true);
    for (let i = 0; i < 200 && on().housed < 4; i++) step(0.5);
    expect(on().housed).toBe(4);
    for (let i = 0; i < 200 && on().skiffs.length; i++) step(0.5);
    expect(on().skiffs.length).toBe(0);
  });

  test('never more than two skiffs at sea: the rest wait their turn', () => {
    const e = fakeEmpire({ chapter: 2 });
    const { step, on } = run(e);
    step(0.1);
    for (let i = 0; i < 4; i++) e.emit('settlers', { n: 2 });
    step(0.5);
    expect(on().skiffs.length).toBe(2);
    expect(on().queue).toBe(2);
  });
});
