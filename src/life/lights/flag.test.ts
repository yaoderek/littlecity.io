// The flag going up (flag.system.ts): a Flag placed stands as a bare pole with its banner at the foot;
// the banner runs up; at the top the Flag itself takes its place (the lift let go, the stand-ins gone);
// a Flag already standing when the empire is first seen gets no ceremony; nothing in Free build.

import { describe, expect, test } from 'vitest';
import { resolveShape } from '@/resolve/index';
import { flatTerrain, TownBuilder } from '@/scenario';
import { emptyWorld } from '@/world/world';
import { createSignals } from '@/life/signals';
import { recordingStage } from '../testing/stage';
import { useEmpire } from './empire';
import flag, { flagOn, GATHER_MOST, RAISE } from './flag.system';
import { fakeEmpire } from './testing/fake';

function town(withFlag: boolean) {
  const terrain = flatTerrain(3);
  const b = new TownBuilder(emptyWorld(3), terrain);
  b.house(22, 10);
  if (withFlag) b.put('flag', 20, 14);
  return { shape: resolveShape(b.world, terrain), dressing: null };
}

function run(empire: boolean, first = town(false)) {
  const rec = recordingStage();
  const signals = createSignals(1);
  const ctx = { stage: rec.stage, signals, seed: 3 };
  const st = flag.create(ctx);
  flag.sync!(st, first, null, ctx);
  if (empire) useEmpire(rec.stage, fakeEmpire({ chapter: 2 }));
  const step = (seconds: number): void => {
    for (let i = 0; i < Math.round(seconds * 20); i++) flag.update(st, signals.advance(1 / 20), signals, ctx);
  };
  const place = (): void => flag.sync!(st, town(true), first, ctx);
  return { rec, step, place, on: () => flagOn(rec.stage)! };
}

describe('the flag going up', () => {
  test('Free build: nothing', () => {
    const { rec, step, place } = run(false);
    step(0.2);
    place();
    step(1);
    expect(rec.spawned.length).toBe(0);
    expect(rec.lifted.size).toBe(0);
  });

  test('a Flag placed: a bare pole, the banner run up, and the Flag itself at the top', () => {
    const { rec, step, place, on } = run(true);
    step(0.2);
    place();
    step(0.1);
    expect(on().phase).toBe('gather');
    // The placed Flag is held out of sight; the pole and the furled banner stand in.
    expect(rec.lifted.size).toBe(1);
    const lifted = rec.of(`structure:${[...rec.lifted.keys()][0]}`);
    expect(lifted.visible).toBe(false);
    const stand = rec.spawned.filter((r) => !r.released);
    expect(stand.length).toBe(2);
    const banner = stand[1]!;
    const low = banner.matrix[13]!;
    // Nobody to wait for here (no board): it goes up after a moment; with people, once they are there (at most GATHER_MOST).
    step(1.2);
    expect(on().phase).toBe('raise');
    expect(GATHER_MOST).toBeGreaterThan(1);
    step(RAISE / 2);
    expect(banner.matrix[13]!).toBeGreaterThan(low + 0.3);
    step(RAISE / 2 + 0.2);
    expect(on().phase).toBe('cheer');
    expect(rec.lifted.size).toBe(0);
    expect(lifted.visible).toBe(true);
    expect(rec.spawned.slice(0, 2).every((r) => r.released)).toBe(true);
    step(6);
    expect(on().phase).toBe(null);
    expect(on().raised).toBe(1);
  });

  test('a Flag standing when the empire is first seen is already up', () => {
    const { rec, step, on } = run(true, town(true));
    step(2);
    expect(on().phase).toBe(null);
    expect(rec.spawned.length).toBe(0);
  });
});
