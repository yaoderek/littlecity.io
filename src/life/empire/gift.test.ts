// The landing and the gift ship (gift.system.ts): the settlers' cog waits at the pier until the region
// is settled; then the crates come ashore, open, giftLanded(0) is called once, and the ship sails off
// leaving nothing drawn. A rank reached brings a ship in from the edge of the map. Free build: nothing.

import { describe, expect, test } from 'vitest';
import { attachEmpire } from '@/empire/stage';
import { createSignals } from '@/life/signals';
import { resolveScenario } from '@/scenario';
import landing from '../../../scenarios/empire/landing.scenario';
import { recordingStage } from '../testing/stage';
import gift, { giftOn } from './gift.system';
import { findBerth } from './harbour';
import { fakeEmpire } from './testing/fake';

function run(e: ReturnType<typeof fakeEmpire> | null) {
  const town = resolveScenario(landing);
  const rec = recordingStage(town);
  const signals = createSignals(1);
  const ctx = { stage: rec.stage, signals, seed: 1 };
  const st = gift.create(ctx);
  gift.sync!(st, { shape: town.shape, dressing: town.dressing }, null, ctx);
  if (e) attachEmpire(rec.stage, e);
  const step = (seconds: number): void => {
    for (let i = 0; i < seconds * 30; i++) {
      const dt = signals.advance(1 / 30);
      e?.advance(dt);
      gift.update(st, dt, signals, ctx);
    }
  };
  return { rec, st, step, town };
}

describe('the gift ship', () => {
  test('the pier of the landing town has a berth alongside, and a way in from the edge', () => {
    const berth = findBerth(resolveScenario(landing).shape);
    expect(berth?.alongside).toBe(true);
    expect(berth!.way.length).toBeGreaterThan(1);
  });

  test('Free build: nothing comes', () => {
    const { rec, step } = run(null);
    step(2);
    expect(rec.spawned.length).toBe(0);
  });

  test('the settlers’ cog waits for the flag, then lands its crates, opens them and sails away', () => {
    const e = fakeEmpire({ rank: 0, giftDue: 0, settled: false });
    const { rec, step } = run(e);
    step(5);
    expect(giftOn(rec.stage)?.phase).toBe('wait');
    expect(e.calls.some((c) => c[0] === 'giftLanded')).toBe(false);
    e.setSettled(true);
    let landedAt = -1;
    for (let s = 0; s < 240 && giftOn(rec.stage) !== null; s++) {
      step(1);
      if (landedAt < 0 && e.calls.some((c) => c[0] === 'giftLanded')) landedAt = s;
    }
    expect(e.calls.filter((c) => c[0] === 'giftLanded')).toEqual([['giftLanded', 0]]);
    expect(giftOn(rec.stage)).toBeNull();
    // Everything it drew has been let go (the ship, the sailors, the crates, the cards are pooled and hidden).
    const live = rec.spawned.filter((r) => !r.released && r.visible && r.matrix[13]! > -30);
    expect(live.length).toBe(0);
  });

  test('a rank reached brings a ship in from beyond the edge of the map', () => {
    const e = fakeEmpire({ rank: 0 });
    const { rec, step } = run(e);
    e.setRank(1, 1);
    step(0.2);
    expect(giftOn(rec.stage)?.phase).toBe('sail');
    for (let s = 0; s < 300 && giftOn(rec.stage); s++) step(1);
    expect(e.calls.filter((c) => c[0] === 'giftLanded')).toEqual([['giftLanded', 1]]);
  });
});
