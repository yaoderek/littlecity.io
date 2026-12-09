// Requests in the town (requests.system.ts) on a grown market town with its living crowd: each open
// request gets a resident standing where it makes sense; a tap on them is handed to the interface; a
// request done makes them cheer, its reward flies, and requestSeen is called once.

import { describe, expect, test } from 'vitest';
import type { OpenRequest } from '@/empire/api';
import { HOME } from '@/empire/api';
import { attachEmpire } from '@/empire/stage';
import { createSignals } from '@/life/signals';
import scene from '../../../scenarios/empire/requests.scenario';
import { scenarioTown } from '../people/testing';
import { recordingStage } from '../testing/stage';
import { createLivingTown } from '../town/index';
import { flightsOf } from './flights';
import { key } from '@/core/grid';
import requests, { askersOn, lookApart } from './requests.system';
import { onTownTap, tapAt } from './taps';
import { fakeEmpire } from './testing/fake';
import { earnersOf } from './testing/scenario';

const asks: OpenRequest[] = [
  { n: 1, region: HOME, want: { type: 'build', entry: 'chapel' }, reward: { coins: 40, stock: { blocks: 6 } }, done: false },
  { n: 2, region: HOME, want: { type: 'job', job: 'fishing', count: 3, done: 0 }, reward: { coins: 30 }, done: false },
  { n: 3, region: HOME, want: { type: 'collect', from: 'stall', coins: 50, done: 20 }, reward: { coins: 60, stock: { garden: 4 } }, done: false },
];

function run() {
  const town = scenarioTown(scene);
  const rec = recordingStage(town);
  const signals = createSignals(town.world.seed);
  signals.hold('day');
  const living = createLivingTown({ seed: town.world.seed, stage: rec.stage });
  living.sync(town.shape, town.dressing, signals.time);
  const e = fakeEmpire({ earners: earnersOf(town), requests: asks });
  attachEmpire(rec.stage, e);
  const ctx = { stage: rec.stage, signals, seed: town.world.seed };
  const st = requests.create(ctx);
  requests.sync!(st, { shape: town.shape, dressing: town.dressing }, null, ctx);
  const step = (seconds: number): void => {
    for (let i = 0; i < seconds * 30; i++) {
      const dt = signals.advance(1 / 30);
      living.step(dt, signals.time);
      e.advance(dt);
      requests.update(st, dt, signals, ctx);
      flightsOf(rec.stage).update(dt, signals.time.seconds);
    }
  };
  return { rec, e, step, living };
}

describe('requests in the town', () => {
  test('each open request has a resident standing for it, who can be tapped; done: a cheer, the reward, seen once', () => {
    const { rec, e, step, living } = run();
    step(40);
    const now = askersOn(rec.stage);
    expect(now.map((a) => a.n).sort()).toEqual([1, 2, 3]);
    expect(now.every((a) => a.resident)).toBe(true);
    // Each is standing there (lingering), with a bubble.
    const lingering = living.crowd.people.filter((p) => p.goal?.errand?.tag === 'empire:request' && p.mode === 'linger');
    expect(lingering.length).toBe(3);
    const heard: number[] = [];
    onTownTap(rec.stage, 'request', (r) => heard.push(r.n));
    const p = lingering[0]!;
    expect(tapAt(rec.stage, { origin: [p.x, p.y + 10, p.z], dir: [0, -1, 0] })).toBe(true);
    expect(heard.length).toBe(1);
    // Done.
    e.setRequests(e.requests().map((r) => (r.n === 3 ? { ...r, done: true } : r)));
    step(0.5);
    expect(flightsOf(rec.stage).live).toBeGreaterThan(0);
    step(4);
    expect(e.calls.filter((c) => c[0] === 'requestSeen')).toEqual([['requestSeen', 3]]);
    expect(askersOn(rec.stage).map((a) => a.n).sort()).toEqual([1, 2]);
  });
});

describe('askers stand clear of each other as the town is seen', () => {
  test('two cells on the line of sight are near; the same distance across the screen is not', () => {
    // (25,25) and (27,27) lie one behind the other from the town's view: their bubbles were one over the other.
    expect(lookApart(key(25, 1, 25), key(27, 1, 27))).toBeLessThan(2.5);
    expect(lookApart(key(25, 1, 25), key(27, 1, 23))).toBeGreaterThan(2.5);
  });
});
