// The landing and the gift ship (gift.system.ts): bounds the opening of the game depends on (design 6.4;
// the orchestrator's limits after the first real play). The settlers' crew are on the pier with the first
// crates when the Flag goes up: the first crate opens within 15 s of town time, the last within 40, its
// stock given crate by crate (Blocks first). A rank's ship is in sight at once, alongside within 30 s,
// first crate open within 45, last within 75: alongside a pier and by rowing boat off a beach.
// Free build: nothing.

import { describe, expect, test } from 'vitest';
import { attachEmpire } from '@/empire/stage';
import { createSignals } from '@/life/signals';
import { resolveScenario } from '@/scenario';
import type { Scenario } from '@/scenario';
import landing from '../../../scenarios/empire/landing.scenario';
import beach from '../../../scenarios/empire/landing-beach.scenario';
import { createLivingTown } from '../town/index';
import { recordingStage } from '../testing/stage';
import gift, { giftOn } from './gift.system';
import { findBerth } from './harbour';
import { fakeEmpire } from './testing/fake';

function run(sc: Scenario, e: ReturnType<typeof fakeEmpire> | null) {
  const town = resolveScenario(sc);
  const rec = recordingStage(town);
  const signals = createSignals(1);
  signals.hold('day');
  const living = createLivingTown({ seed: town.world.seed, stage: rec.stage });
  living.sync(town.shape, town.dressing, signals.time);
  const ctx = { stage: rec.stage, signals, seed: 1 };
  const st = gift.create(ctx);
  gift.sync!(st, { shape: town.shape, dressing: town.dressing }, null, ctx);
  if (e) attachEmpire(rec.stage, e);
  let t = 0;
  const step = (seconds: number): void => {
    for (let i = 0; i < seconds * 30; i++) {
      const dt = signals.advance(1 / 30);
      t += dt;
      living.step(dt, signals.time);
      e?.advance(dt);
      gift.update(st, dt, signals, ctx);
    }
  };
  return { rec, st, step, town, now: () => t };
}

/** Steps until `done` (a second at a time, at most `most`); the town seconds it took. */
function until(r: ReturnType<typeof run>, done: () => boolean, most: number): number {
  const t0 = r.now();
  while (!done() && r.now() - t0 < most) r.step(0.5);
  return r.now() - t0;
}

describe('the gift ship', () => {
  test('the pier of the landing town has a berth alongside, and a way in from the edge', () => {
    const berth = findBerth(resolveScenario(landing).shape);
    expect(berth?.alongside).toBe(true);
    expect(berth!.way.length).toBeGreaterThan(1);
  });

  test('Free build: nothing comes', () => {
    const { rec, step } = run(landing, null);
    step(2);
    expect(rec.spawned.length).toBe(0);
  });

  for (const [name, sc] of [['at the pier', landing], ['off a beach', beach]] as const) {
    test(`the settlers' crates ${name}: the first opens within 15 s of the Flag, the last within 40, Blocks first, crate by crate`, () => {
      const e = fakeEmpire({ rank: 0, giftDue: 0, settled: false });
      const r = run(sc, e);
      r.step(5);
      expect(giftOn(r.rec.stage)?.phase).toBe('wait');
      expect(e.calls.some((c) => c[0] === 'giftCrate')).toBe(false);
      e.setSettled(true);
      const first = until(r, () => e.calls.some((c) => c[0] === 'giftCrate'), 60);
      expect(first).toBeLessThanOrEqual(15);
      expect(e.calls.find((c) => c[0] === 'giftCrate')![2]).toBe('blocks');
      const last = first + until(r, () => giftOn(r.rec.stage)?.crates.every((w) => w === 'opening' || w === 'open') ?? true, 120);
      expect(last).toBeLessThanOrEqual(40);
      // Every crate of Landing's gift gave its stock once.
      const stocks = e.calls.filter((c) => c[0] === 'giftCrate').map((c) => c[2]);
      r.step(10);
      expect(new Set(stocks).size).toBe(stocks.length);
      for (let s = 0; s < 240 && giftOn(r.rec.stage) !== null; s++) r.step(1);
      expect(e.calls.filter((c) => c[0] === 'giftLanded')).toEqual([['giftLanded', 0]]);
      expect(giftOn(r.rec.stage)).toBeNull();
      // The ship and its boat have gone (sailed out over the edge and let go).
      const ship = r.rec.spawned.filter((x) => x.spec && ['cog', 'ship-sail', 'ship-flag', 'rower'].includes((x.spec as { actor?: string }).actor ?? '') && !x.released);
      expect(ship.length).toBe(0);
    });

    test(`a rank's ship ${name}: in sight at once, alongside within 30 s, first crate within 45, last within 75`, () => {
      const e = fakeEmpire({ rank: 0 });
      const r = run(sc, e);
      e.setRank(1, 1);
      r.step(0.5);
      const g = () => giftOn(r.rec.stage)!;
      expect(g().phase).toBe('sail');
      expect(g().inSight).toBe(true);
      until(r, () => g().berthAt !== null, 60);
      expect(g().berthAt!).toBeLessThanOrEqual(30);
      until(r, () => g().firstOpen !== null, 90);
      expect(g().firstOpen!).toBeLessThanOrEqual(45);
      until(r, () => g().lastOpen !== null, 120);
      expect(g().lastOpen!).toBeLessThanOrEqual(75);
      for (let s = 0; s < 300 && giftOn(r.rec.stage); s++) r.step(1);
      expect(e.calls.filter((c) => c[0] === 'giftLanded')).toEqual([['giftLanded', 1]]);
    });
  }
});
