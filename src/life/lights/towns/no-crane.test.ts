// (Neighbours 03c) In the Empire a survivor town's quay stands bare: the dressing the Empire is handed still
// has the plan's container cranes (the world is the same world as ever), but none is drawn, no crane or yard
// is run, and no cargo ship calls. The same dressing run without the Empire (the Free build) keeps them.
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { createDistrictResolver } from '@/resolve/districts';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { EMPIRE_SIZE, generateEmpireWorld } from '@/world/big/empire-world';
import { createLife } from '../../runtime';
import { createSignals } from '../../signals';
import { recordingStage } from '../../testing/stage';
import harbourSystem from '../../ships/harbour.system';
import { harbourOf } from '../../ships/visit';
import portSystem, { portLifeOf } from '../../port/port.system';
import { useEmpire, type TownEmpire } from '../empire';

afterAll(() => setMapSize(48));

const towns = new Map<number, { shape: ShapePlan; dressing: DressingPlan }>();
const townOf = (seed: number): { shape: ShapePlan; dressing: DressingPlan } => {
  if (!towns.has(seed)) {
    const { world, terrain } = generateEmpireWorld(seed);
    setMapSize(EMPIRE_SIZE);
    const r = createDistrictResolver(terrain);
    r.update(world);
    towns.set(seed, r.poll()!);
  }
  return towns.get(seed)!;
};

/** The town's drawn port: the crane frames left showing, the cranes and yards run, the cargo ships calling. */
const run = (seed: number, empire: boolean) => {
  const town = townOf(seed);
  const rec = recordingStage(town);
  if (empire) useEmpire(rec.stage, {} as TownEmpire);
  const life = createLife(rec.stage, createSignals(seed), { behaviours: [], systems: [harbourSystem, portSystem] });
  life.sync(town);
  const frames = town.dressing.actors.filter((a) => a.type === 'port-crane');
  const port = portLifeOf(rec.stage);
  const out = {
    frames: frames.length,
    shown: frames.filter((a) => rec.of(a.id)?.visible !== false).length,
    cranes: port?.cranes.size ?? 0,
    ports: port?.ports.size ?? 0,
    freighters: (harbourOf(rec.stage)?.ships ?? []).filter((s) => s.kind === 'freighter').length,
  };
  life.dispose();
  return out;
};

describe('a survivor town in the Empire', () => {
  test.each([7, 12])('seed %i: no container crane drawn or run, no yard, no cargo ship', (seed) => {
    const got = run(seed, true);
    expect(got.shown).toBe(0);
    expect(got.cranes).toBe(0);
    expect(got.ports).toBe(0);
    expect(got.freighters).toBe(0);
  }, 120_000);

  test('the same dressing outside the Empire still has its cranes (the plan is unchanged)', () => {
    const free = [7, 12].map((seed) => run(seed, false));
    expect(free.reduce((n, f) => n + f.frames, 0)).toBeGreaterThan(0);
    expect(free.reduce((n, f) => n + f.shown, 0)).toBeGreaterThan(0);
    expect(free.reduce((n, f) => n + f.cranes, 0)).toBeGreaterThan(0);
  }, 120_000);
});
