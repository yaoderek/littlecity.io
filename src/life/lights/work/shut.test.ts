// Shut means shut (shut.ts, shut.system.ts): who is drawn shut; nobody is sent to work or trade there; a
// worker given walks from her door and the place opens as she arrives; a mill stands still; nothing in Free
// build. (Home 12) The rules never leave a place shut now: every place works, whatever the people, so in the
// game no board stands and no mill is still. The drawing is kept, and tested here on fakes, because
// src/ui/lights/wanted.ts reads `wantedOn` and the carried legs' veto (`planShut`, CARRIED_LEGS) still works.

import { describe, expect, test } from 'vitest';
import { key, keyX, keyZ } from '@/core/grid';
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
import { isShut, planShut, shutPlaces, vetoesOf } from './shut';
import shut, { shutOn, wantedOn } from './shut.system';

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
  shut.sync!(st, t, null, ctx);
  const e = producers ? fakeEmpire({ producers }) : null;
  if (e) useEmpire(rec.stage, e);
  const step = (seconds: number): void => {
    for (let i = 0; i < Math.round(seconds * 20); i++) shut.update(st, signals.advance(1 / 20), signals, ctx);
  };
  return { t, rec, e, crowd, step, on: () => shutOn(rec.stage)! };
}

describe('shut means shut', () => {
  test('a producer with no worker is shut; a route or a rock fisher never is; a fake without `worker` reads staffed', () => {
    const base = { key: 'stall@1', kind: 'stall' as const, at: 1, rate: 0 };
    expect(isShut({ ...base, staffed: false, worker: null })).toBe(true);
    expect(isShut({ ...base, staffed: true, worker: 5 })).toBe(false);
    expect(isShut({ ...base, staffed: false })).toBe(true);
    expect(isShut({ ...base, kind: 'route', staffed: true, worker: null })).toBe(false);
    expect(isShut({ ...base, kind: 'fisher', staffed: false, worker: null })).toBe(false);
  });

  test('the shut places: the stall with its board before the counter, the mill with its board by the door', () => {
    const t = town();
    const list = producersOf(t, () => null);
    const places = shutPlaces(t.shape, list);
    const stall = places.find((p) => p.kind === 'stall')!;
    const mill = places.find((p) => p.kind === 'windmill')!;
    expect(stall).toBeTruthy();
    expect(mill).toBeTruthy();
    expect(stall.structure).not.toBeNull();
    expect(stall.out).not.toBeNull();
    // The board stands within a cell of where the gold rises.
    for (const p of [stall, mill]) expect(Math.hypot(p.board.x - (keyX(p.at) + 0.5), p.board.z - (keyZ(p.at) + 0.5))).toBeLessThan(0.8);
  });

  test('nobody is sent to work or trade at a shut place; other errands go by', () => {
    const t = town();
    const places = shutPlaces(t.shape, producersOf(t, () => null));
    const v = vetoesOf(places);
    const stall = places.find((p) => p.kind === 'stall')!;
    const mill = places.find((p) => p.kind === 'windmill')!;
    const far = key(2, 1, 2);
    expect(planShut(v, 'vend', [{ cell: far, door: null }, { cell: stall.at, door: null }])).toBe(true);
    expect(planShut(v, 'bread', [{ cell: far, door: { structure: mill.structure! } }])).toBe(true);
    // Anyone going in at a shut mill's door; but a picnic passing the stall is not work.
    expect(planShut(v, 'picnic', [{ cell: far, door: { structure: mill.structure! } }])).toBe(true);
    expect(planShut(v, 'picnic', [{ cell: stall.at, door: null }])).toBe(false);
    expect(planShut(v, 'vend', [{ cell: far, door: null }])).toBe(false);
  });

  test('Free build: nothing drawn, no seams set', () => {
    const { rec, crowd, step } = run(null);
    step(1);
    expect(rec.spawned.length).toBe(0);
    expect(shutHooksOf(crowd)).toBeNull();
    expect(millStill(rec.stage, 1)).toBe(false);
  });

  test('shut from the start: boards up, the mill still, the crowd told; a staffed town shows nothing shut', () => {
    const t0 = town();
    const { rec, crowd, step, on } = run(producersOf(t0, () => null));
    step(0.6);
    expect(on().shut.length).toBeGreaterThanOrEqual(2);
    expect(wantedOn(rec.stage).length).toBe(on().shut.length);
    const mill = shutPlaces(t0.shape, producersOf(t0, () => null)).find((p) => p.kind === 'windmill')!;
    expect(millStill(rec.stage, mill.structure!)).toBe(true);
    expect(shutHooksOf(crowd)!.job(mill.structure!, mill.at)).toBe(true);

    const open = run(producersOf(town(), () => key(12, 1, 24)));
    open.step(0.6);
    expect(open.on().shut).toEqual([]);
    expect(wantedOn(open.rec.stage)).toEqual([]);
  });

  test('a worker given: she walks from her door, and the place opens as she arrives, not before', () => {
    const t0 = town();
    const door = key(12, 1, 24);
    const { e, step, on, rec } = run(producersOf(t0, () => null));
    step(0.6);
    const stallKey = on().shut.find((k) => k.startsWith('stall'))!;
    e!.list.producers = e!.list.producers.map((p) => (p.key === stallKey ? { ...p, staffed: true, worker: door } : p));
    step(0.6);
    expect(on().walking).toBe(1);
    // Still shut while she walks over (the board stays up, nobody else works there).
    expect(on().shut).toContain(stallKey);
    step(30);
    expect(on().walked).toBe(1);
    expect(on().shut).not.toContain(stallKey);
    expect(wantedOn(rec.stage).some((w) => w.key === stallKey)).toBe(false);
    step(10);
    expect(on().walking).toBe(0);
  });

  test('a place that loses its worker while watched shuts again', () => {
    const t0 = town();
    const { e, step, on } = run(producersOf(t0, () => key(12, 1, 24)));
    step(0.6);
    expect(on().shut).toEqual([]);
    e!.list.producers = e!.list.producers.map((p) => (p.kind === 'stall' ? { ...p, staffed: false, worker: null } : p));
    step(0.6);
    expect(on().shut.some((k) => k.startsWith('stall'))).toBe(true);
  });

  test("Home 12: the rules' own producers, with nobody living in the town, are none of them shut: no board, the mill turning", () => {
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
    for (const p of list) expect(isShut(p), p.key).toBe(false);
    expect(shutPlaces(shape, list)).toEqual([]);
    const { rec, crowd, step, on } = run(list);
    step(0.6);
    expect(on().shut).toEqual([]);
    expect(wantedOn(rec.stage)).toEqual([]);
    const mill = list.find((p) => p.kind === 'windmill')!;
    const millAt = shape.structureAt.get(Number(mill.key.slice(mill.key.lastIndexOf('@') + 1)));
    if (millAt !== undefined) expect(millStill(rec.stage, millAt)).toBe(false);
    expect(shutHooksOf(crowd)!.job(millAt ?? -1, mill.at)).toBe(false);
  });
});
