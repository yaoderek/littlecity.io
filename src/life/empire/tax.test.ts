// The tax collector (tax.system.ts) on a grown market town with its crowd: below Town rank, nobody;
// from Town rank, a resident walks to the fullest purses and their coins go to the treasury; during a
// raid he goes indoors.

import { describe, expect, test } from 'vitest';
import { attachEmpire } from '@/empire/stage';
import { createSignals } from '@/life/signals';
import scene from '../../../scenarios/empire/requests.scenario';
import { scenarioTown } from '../people/testing';
import { recordingStage } from '../testing/stage';
import { createLivingTown } from '../town/index';
import tax, { taxCollectorOf } from './tax.system';
import { fakeEmpire } from './testing/fake';
import { earnersOf } from './testing/scenario';

function run(rank: 2 | 3) {
  const town = scenarioTown(scene);
  const rec = recordingStage(town);
  const signals = createSignals(town.world.seed);
  signals.hold('day');
  const living = createLivingTown({ seed: town.world.seed, stage: rec.stage });
  living.sync(town.shape, town.dressing, signals.time);
  const earners = earnersOf(town);
  const e = fakeEmpire({ rank, earners, purses: Object.fromEntries(earners.map((x) => [x.key, 40])) });
  attachEmpire(rec.stage, e);
  const ctx = { stage: rec.stage, signals, seed: town.world.seed };
  const st = tax.create(ctx);
  tax.sync!(st, { shape: town.shape, dressing: town.dressing }, null, ctx);
  const step = (seconds: number): void => {
    for (let i = 0; i < seconds * 30; i++) {
      const dt = signals.advance(1 / 30);
      living.step(dt, signals.time);
      e.advance(dt);
      tax.update(st, dt, signals, ctx);
    }
  };
  return { e, st, step, town };
}

describe('the tax collector', () => {
  test('below Town rank there is none', () => {
    const { e, st, step } = run(2);
    step(40);
    expect(taxCollectorOf(st)).toBeNull();
    expect(e.calls.some((c) => c[0] === 'collect')).toBe(false);
  });

  test('from Town rank, in a town with a town hall, he collects purses in turn', () => {
    const { e, step, town } = run(3);
    const hall = [...town.shape.roles.values()].some((r) => r.role === 'town-hall');
    expect(hall).toBe(true);
    step(120);
    const collected = e.calls.filter((c) => c[0] === 'collect');
    expect(collected.length).toBeGreaterThanOrEqual(2);
    expect(e.coins).toBeGreaterThanOrEqual(80);
  });
});
