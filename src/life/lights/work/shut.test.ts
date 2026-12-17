// Nothing is ever shut (shut.ts, shut.system.ts; Home 12, 12b): a producer with no worker would read shut, but
// the rules never leave one so; the crowd is handed only the carried legs' veto in Empire, nothing in Free build;
// no job is vetoed and no mill stands still.

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { findProducers } from '@/empire/lights/gold';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { flatTerrain, TownBuilder } from '@/scenario';
import { emptyWorld } from '@/world/world';
import { createEmpire } from '@/empire/lights-api';
import { createSignals } from '@/life/signals';
import { createCrowd } from '../../people/crowd';
import { setCrowd } from '../../doors/table';
import { recordingStage } from '../../testing/stage';
import { useEmpire, type Producer } from '../empire';
import { fakeEmpire } from '../testing/fake';
import { millStill, shutHooksOf } from './hooks';
import { planShut, vetoesOf } from './shut';
import shut from './shut.system';

function town() {
  const terrain = flatTerrain(3);
  const b = new TownBuilder(emptyWorld(3), terrain);
  b.plaza(18, 18, 22, 22);
  b.put('stall', 20, 20);
  b.path(10, 24, 30, 24);
  for (const x of [12, 16]) b.house(x, 25);
  b.put('windmill', 26, 26);
  const shape = resolveShape(b.world, terrain);
  return { shape, dressing: resolveDressing(shape) };
}

/** The town's real producers (the rules' own reading), each with the worker given. */
function producersOf(t: ReturnType<typeof town>, worker: (kind: string) => number | null): Producer[] {
  return findProducers(t.shape, t.dressing, null).map((f) => {
    const w = worker(f.kind);
    return { key: f.key, kind: f.kind, at: f.at, rate: w === null ? 0 : f.base, staffed: w !== null, worker: w };
  });
}

function run(producers: Producer[] | null) {
  const t = town();
  const rec = recordingStage();
  const signals = createSignals(1);
  const ctx = { stage: rec.stage, signals, seed: 1 };
  const crowd = createCrowd();
  setCrowd(rec.stage, crowd);
  const st = shut.create(ctx);
  const e = producers ? fakeEmpire({ producers }) : null;
  if (e) useEmpire(rec.stage, e);
  const step = (seconds: number): void => {
    for (let i = 0; i < Math.round(seconds * 20); i++) shut.update(st, signals.advance(1 / 20), signals, ctx);
  };
  return { t, rec, e, crowd, step };
}

/** A producer's building and its cells, from its key's anchor (`kind@anchor`). */
const placeCells = (shape: { structureAt: Map<number, number>; structures: Map<number, { id: number; cells: readonly number[] }> }, p: { key: string }) => {
  const s = shape.structures.get(shape.structureAt.get(Number(p.key.slice(p.key.lastIndexOf('@') + 1)))!)!;
  return { structure: s.id, cells: [...s.cells] };
};

describe('shut means shut', () => {
  test('the carried legs are never offered; with no shut place, work and errands go by', () => {
    const t = town();
    const stall = producersOf(t, () => null).find((p) => p.kind === 'stall')!;
    const v = vetoesOf([]);
    const far = key(2, 1, 2);
    expect(planShut(v, 'bread', [{ cell: far, door: null, tag: 'bread:deliver' }])).toBe(true);
    expect(planShut(v, 'vend', [{ cell: far, door: null }, { cell: stall.at, door: null }])).toBe(false);
    // (A place's cells, should one ever be vetoed: its cells and the cells beside them.)
    const cells = placeCells(t.shape, stall);
    const one = vetoesOf([{ structure: cells.structure, cells: cells.cells, at: stall.at }]);
    expect(planShut(one, 'vend', [{ cell: stall.at, door: null }])).toBe(true);
    expect(planShut(one, 'picnic', [{ cell: stall.at, door: null }])).toBe(false);
  });

  test('Free build: nothing drawn, no seams set', () => {
    const { rec, crowd, step } = run(null);
    step(1);
    expect(rec.spawned.length).toBe(0);
    expect(shutHooksOf(crowd)).toBeNull();
    expect(millStill(rec.stage, 1)).toBe(false);
  });

  test('Empire, even with places a fake leaves without a worker: nothing drawn, no mill still, no job vetoed; only the carried legs', () => {
    const t0 = town();
    const { rec, crowd, step } = run(producersOf(t0, () => null));
    step(0.6);
    expect(rec.spawned.length).toBe(0);
    const mill = producersOf(t0, () => null).find((p) => p.kind === 'windmill')!;
    const millAt = placeCells(t0.shape, mill).structure!;
    expect(millStill(rec.stage, millAt)).toBe(false);
    const h = shutHooksOf(crowd)!;
    expect(h.job(millAt, mill.at)).toBe(false);
    expect(h.plan('bread', [{ cell: mill.at, door: { structure: millAt } }])).toBe(false);
    expect(h.plan('apples', [{ cell: mill.at, door: null, tag: 'apples:deliver' }])).toBe(true);
  });

  test("Home 12: the rules' own producers, with nobody living in the town, are none of them shut: nothing drawn, the mill turning", () => {
    const terrain = flatTerrain(3);
    const empty = new TownBuilder(emptyWorld(3), terrain);
    const b = new TownBuilder(emptyWorld(3), terrain);
    b.plaza(18, 18, 22, 22);
    b.put('stall', 20, 20);
    b.path(10, 24, 30, 24);
    for (const x of [12, 16]) b.house(x, 25);
    b.put('windmill', 26, 26);
    const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
    const e = createEmpire(1, { ...base, chapter: 2, content: { '@home': { once: ['gold', 'buying'], sold: true } } }, 0);
    const s0 = resolveShape(empty.world, terrain);
    e.see(empty.world, s0, resolveDressing(s0), null);
    const shape = resolveShape(b.world, terrain);
    e.see(b.world, shape, resolveDressing(shape), null);
    e.tick(1000, 1);
    expect(e.people).toBe(0);
    const list = e.producers().filter((p) => p.kind !== 'route');
    expect(list.length).toBeGreaterThanOrEqual(2);
    for (const p of list) expect(p.staffed, p.key).toBe(true);
    const { rec, crowd, step } = run(list);
    step(0.6);
    expect(rec.spawned.length).toBe(0);
    const mill = list.find((p) => p.kind === 'windmill')!;
    const millAt = shape.structureAt.get(Number(mill.key.slice(mill.key.lastIndexOf('@') + 1)));
    if (millAt !== undefined) expect(millStill(rec.stage, millAt)).toBe(false);
    expect(shutHooksOf(crowd)!.job(millAt ?? -1, mill.at)).toBe(false);
  });
});
