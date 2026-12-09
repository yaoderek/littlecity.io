// The shipyard in Little Empire (design 8.2): the slip stays empty until a keel is laid; the empty slip
// can be tapped (the interface hears 'slip'); the build follows the keel's progress (jumping ahead after
// time away); after the launch the empire is told where the ship lies, and the yard does not sail it off.

import { afterEach, describe, expect, test } from 'vitest';
import { resetStyles, setStyle } from '@/core/style';
import { keyX, keyZ } from '@/core/grid';
import { attachEmpire } from '@/empire/stage';
import yardTown from '../../../scenarios/life/L75.shipyard.scenario';
import { onTownTap, tapAt } from '../empire/taps';
import { fakeEmpire, type FakeEmpire } from '../empire/testing/fake';
import { clock, scenarioTown } from '../people/testing';
import { recordingStage } from '../testing/stage';
import { buildSteps } from '@/parts/actors/ships/build-stages';
import type { ShipyardChain } from './chains/shipyard';
import { createLivingTown } from './index';

const town = scenarioTown(yardTown);
afterEach(() => resetStyles());

function setUp(keel: { kind: 'cog' | 'galleon'; progress: number } | null) {
  setStyle('shipyard', 'gather', 20);
  const rec = recordingStage(town);
  const c = clock(town.world.seed, 'day');
  const t = createLivingTown({ seed: town.world.seed, stage: rec.stage });
  t.sync(town.shape, town.dressing, c.time);
  const yard = t.board.chains.find((x) => x.id === 'shipyard') as ShipyardChain;
  const slip = yard.yards[0]!.geo.slip;
  // A shipyard earner on the slip.
  const at = slip[0]!;
  const key = `shipyard@${at}`;
  const e: FakeEmpire = fakeEmpire({ earners: [{ key, kind: 'shipyard', anchor: at, at, rate: 0, staffed: true, damaged: false }], keels: keel ? { [key]: keel } : {} });
  attachEmpire(rec.stage, e);
  const step = (seconds: number, each?: () => void): void => {
    for (let i = 0; i < seconds * 20; i++) {
      t.step(c.tick(1 / 20), c.time);
      each?.();
    }
  };
  return { rec, t, yard, e, key, step };
}

describe('the shipyard in Empire', () => {
  test('no keel: the slip stays empty, and tapping it asks for the price tag', () => {
    const { rec, yard, key, step } = setUp(null);
    step(60);
    expect(yard.yards[0]!.phase).toBe('idle');
    expect(yard.yards[0]!.step).toBe(-1);
    const heard: string[] = [];
    onTownTap(rec.stage, 'slip', ({ yard: k }) => heard.push(k));
    const g = yard.yards[0]!.geo;
    const mid = g.slip[Math.floor(g.slip.length / 2)]!;
    expect(tapAt(rec.stage, { origin: [keyX(mid) + 0.5, 30, keyZ(mid) + 0.5], dir: [0, -1, 0] })).toBe(true);
    expect(heard).toEqual([key]);
  });

  test('a keel laid: the build follows its progress, the launch tells the empire where the ship lies', () => {
    const { yard, e, key, step } = setUp({ kind: 'cog', progress: 0 });
    step(3);
    expect(yard.yards[0]!.phase).toBe('keel');
    // Half way (time away): planking already.
    e.setKeel(key, { kind: 'cog', progress: 0.6 });
    step(1);
    expect(['planks', 'paint']).toContain(yard.yards[0]!.phase);
    const half = yard.yards[0]!.step;
    expect(half).toBeGreaterThan(1);
    expect(half).toBeLessThan(buildSteps(yard.yards[0]!.kind).length - 1);
    // Finished: ready, then the launch.
    e.setKeel(key, { kind: 'cog', progress: 1 });
    let launched = false;
    step(240, () => {
      launched ||= e.calls.some((c) => c[0] === 'launched');
    });
    expect(launched).toBe(true);
    const call = e.calls.find((c) => c[0] === 'launched')!;
    expect(call[1]).toBe(key);
    const at = call[2] as { sx: number; sz: number };
    expect(Number.isFinite(at.sx) && Number.isFinite(at.sz)).toBe(true);
    // Not sailed off: it lies off the slip, drawn by the yard, until the sea draws the empire's ship.
    expect(yard.fleet.length).toBe(1);
    expect(yard.fleet[0]!.phase).toBe('moored');
    step(20);
    expect(yard.fleet.length).toBe(1);
    const g = globalThis as { __lc?: unknown };
    g.__lc = { view: { sea: {} } };
    try {
      step(1);
      expect(yard.fleet.length).toBe(0);
    } finally {
      delete g.__lc;
    }
    // And the slip lies empty again until the next keel.
    expect(yard.yards[0]!.phase === 'idle' || yard.yards[0]!.phase === 'launched').toBe(true);
  });
});
