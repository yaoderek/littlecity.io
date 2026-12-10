// The base game's shipyard under Empire's orders (./hooks.ts; src/life/town/chains/shipyard.ts, the marked seam):
// nothing is laid down until the player pays; the hull follows the rules' progress (also opened after time
// away, quietly at the right stage); launched on the rules' word, with a small crowd; handed over afloat.

import { describe, expect, test } from 'vitest';
import { buildSteps } from '@/parts/actors/ships/build-stages';
import { recordingStage } from '@/life/testing/stage';
import yardTown from '../../../../scenarios/life/L75.shipyard.scenario';
import { clock, scenarioTown } from '@/life/people/testing';
import { anchorOf, phaseAtProgress, type ShipyardChain, type YardPhase } from '@/life/town/chains/shipyard';
import { createLivingTown } from '@/life/town/index';
import { setYardHooks, type Afloat, type YardOrder } from './hooks';

const town = scenarioTown(yardTown);

interface Run {
  yard: ShipyardChain;
  phases: YardPhase[];
  handed: Afloat[];
  puffs: number;
  firstStep: number;
  backwards: number;
}

/** Steps the town `seconds` at 20 a second with the order `order(t)` on its one yard. */
function run(seconds: number, order: (t: number, anchor: number) => Omit<YardOrder, 'look' | 'ship' | 'hull' | 'scale'> & Partial<YardOrder> | null, take = true): Run {
  const rec = recordingStage(town);
  const c = clock(town.world.seed, 'day');
  const t = createLivingTown({ seed: town.world.seed, stage: rec.stage });
  const handed: Afloat[] = [];
  let now = 0;
  let slid = false;
  setYardHooks(rec.stage, {
    order(anchor) {
      const o = order(now, anchor);
      if (!o || slid) return null;
      return { ship: 7, hull: 'cog', scale: 1, look: 3, ...o };
    },
    sliding: () => void (slid = true),
    afloat(a) {
      if (take) handed.push(a);
      return take;
    },
  });
  t.sync(town.shape, town.dressing, c.time);
  const yard = t.board.chains.find((x) => x.id === 'shipyard') as ShipyardChain;
  const phases: YardPhase[] = [];
  let firstStep = -2;
  let last = -1;
  let backwards = 0;
  for (let i = 0; i < seconds * 20; i++) {
    now = i / 20;
    t.step(c.tick(1 / 20), c.time);
    const y = yard.yards[0];
    if (!y) continue;
    if (phases[phases.length - 1] !== y.phase) phases.push(y.phase);
    if (firstStep === -2 && y.step >= 0) firstStep = y.step;
    if (y.step >= 0 && y.step < last && y.phase !== 'idle') backwards++;
    if (y.step >= 0) last = y.step;
  }
  const puffs = rec.spawned.filter((x) => x.spec && 'actor' in x.spec && x.spec.actor === 'puff').length;
  setYardHooks(rec.stage, null);
  return { yard, phases, handed, puffs, firstStep, backwards };
}

describe('the shipyard in Empire', () => {
  test('builds nothing by itself', () => {
    const r = run(120, () => null);
    expect(r.yard.yards.length).toBe(1);
    expect(r.phases).toEqual(['idle']);
    expect(r.yard.launched).toBe(0);
  });

  test('a paid-for cog grows with the rules’ progress, is launched on their word and handed over afloat', () => {
    // 60 s of building, then the rules launch her.
    const r = run(110, (t) => ({ progress: Math.min(1, t / 60), launch: t >= 60 }));
    expect(r.phases.slice(0, 8)).toEqual(['keel', 'frames', 'planks', 'paint', 'ready', 'gather', 'launched', 'idle']);
    expect(r.backwards).toBe(0);
    expect(r.yard.launched).toBe(1);
    expect(r.handed.length).toBe(1);
    expect(r.handed[0]!.ship).toBe(7);
    expect(r.handed[0]!.body).not.toBeNull();
    expect(r.handed[0]!.yard).toBe(anchorOf(r.yard.yards[0]!.geo));
    // Hers now: the yard keeps nothing of her.
    expect(r.yard.fleet.length).toBe(0);
  });

  test('opened after time away: the hull is at the rules’ stage at once, with no flurry of puffs', () => {
    const r = run(4, () => ({ progress: 0.7, launch: false }));
    const want = phaseAtProgress(0.7);
    expect(want.phase).toBe('planks');
    expect(r.phases[r.phases.length - 1]).toBe('planks');
    const steps = buildSteps('cog');
    expect(steps[r.firstStep]!.name === 'planks' || steps[r.firstStep]!.name === 'ribs').toBe(true);
    expect(r.puffs).toBeLessThan(4);
  });

  test('a skiff is a small cog on the slip and afloat', () => {
    const r = run(60, (t) => ({ progress: Math.min(1, t / 20), launch: t >= 20, scale: 0.72 }));
    const scale = Math.hypot(r.handed[0]!.m[0]!, r.handed[0]!.m[1]!, r.handed[0]!.m[2]!);
    expect(r.handed.length).toBe(1);
    expect(scale).toBeCloseTo(0.72, 2);
  });

  test('phaseAtProgress walks keel, frames, planks, paint by their seconds', () => {
    expect(phaseAtProgress(0).phase).toBe('keel');
    expect(phaseAtProgress(0.2).phase).toBe('frames');
    expect(phaseAtProgress(0.5).phase).toBe('planks');
    expect(phaseAtProgress(0.95).phase).toBe('paint');
    expect(phaseAtProgress(1)).toEqual({ phase: 'paint', t: 45 });
  });
});
