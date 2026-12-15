// The working yards at work (yards.system.ts), headless: sawyers and quarrymen at work where staffed, nobody
// where shut, the stock up by a cut and down by a spend, the pair walking out when hands are given, a log
// carried in from the wood; nothing at all in Free build. On an Empire's map (wider than the island: no Flag need
// stand, src/rules/roles/work-yard.lib.ts inEmpire), Free build's on its 48 island.

import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { MAP_DEFAULT, setMapSize } from '@/core/grid';
import { findProducers } from '@/empire/lights/gold';
import { createSignals } from '@/life/signals';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { TerrainBuilder, TownBuilder } from '@/scenario';
import { withMapSize } from '@/townmaker/oneworld';
import { emptyWorld } from '@/world/world';
import { recordingStage } from '../../testing/stage';
import { useEmpire, type Producer } from '../empire';
import { fakeEmpire } from '../testing/fake';
import yards, { yardsOn } from './yards.system';

/** An Empire's world is a map wider than the island; 64 keeps every key as on 48. */
const EMPIRE_MAP = 64;
beforeEach(() => setMapSize(EMPIRE_MAP));
afterEach(() => setMapSize(MAP_DEFAULT));

function town() {
  const t = new TerrainBuilder(4);
  t.flat(1);
  t.rect(4, 4, 44, 19, 3);
  const ground = t.build();
  const b = new TownBuilder(emptyWorld(4), ground);
  b.house(10, 30, { floors: 1, w: 2, d: 2 }).path(12, 30, 13, 30).put('tree', 14, 28).put('tree', 15, 30).put('tree', 13, 32);
  b.house(24, 21, { floors: 1, w: 2, d: 1 }).path(26, 20, 26, 21);
  const shape = resolveShape(b.world, ground);
  return { shape, dressing: resolveDressing(shape) };
}

function run(staffed: boolean) {
  const t = town();
  const producers: Producer[] = findProducers(t.shape, t.dressing, null)
    .filter((f) => f.kind === 'sawpit' || f.kind === 'quarry')
    .map((f) => ({ key: f.key, kind: f.kind, at: f.at, rate: 0, staffed, worker: staffed ? f.at : null }));
  const rec = recordingStage(t);
  const signals = createSignals(1);
  const ctx = { stage: rec.stage, signals, seed: 1 };
  const st = yards.create(ctx);
  yards.sync!(st, t, null, ctx);
  const e = fakeEmpire({ producers, blocks: 10 });
  useEmpire(rec.stage, e);
  const step = (seconds: number): void => {
    for (let i = 0; i < Math.round(seconds * 20); i++) yards.update(st, signals.advance(1 / 20), signals, ctx);
  };
  return { e, step, producers, on: () => yardsOn(rec.stage)!, rec };
}

describe('the working yards at work', () => {
  test('staffed as the town opens: the sawyer pair and the quarrymen at work, two of each stacked', () => {
    const r = run(true);
    r.step(1);
    const on = r.on();
    expect(on.yards.map((y) => y.kind).sort()).toEqual(['quarry', 'sawpit']);
    for (const y of on.yards) {
      expect(y.stock).toBe(2);
      expect(y.crew.every((h) => h.phase === 'work')).toBe(true);
    }
    expect(on.yards.find((y) => y.kind === 'sawpit')!.crew.map((h) => h.role)).toEqual(['top', 'pit']);
    expect(on.yards.find((y) => y.kind === 'quarry')!.crew.map((h) => h.role)).toEqual(['pick', 'split']);
  });

  test('a cut puts a plank on the stack, a block spent takes one off', () => {
    const r = run(true);
    r.step(1);
    const saw = r.producers.find((p) => p.kind === 'sawpit')!;
    r.e.emit('blocks', { at: saw.at, n: 1, why: 'sawpit' });
    r.step(0.2);
    expect(r.on().yards.find((y) => y.kind === 'sawpit')!.stock).toBe(3);
    r.e.blocks = 9;
    r.step(0.2);
    expect(r.on().yards.find((y) => y.kind === 'sawpit')!.stock).toBe(2);
  });

  test('shut: nobody there; hands given, the pair walk out of the door and set to work', () => {
    const r = run(false);
    r.step(1);
    for (const y of r.on().yards) expect(y.crew.every((h) => h.phase === 'in')).toBe(true);
    for (const p of r.e.list.producers) {
      p.staffed = true;
      p.worker = p.at;
    }
    r.step(1);
    expect(r.on().yards.flatMap((y) => y.crew).some((h) => h.phase === 'out')).toBe(true);
    r.step(30);
    for (const y of r.on().yards) expect(y.crew.every((h) => h.phase === 'work'), JSON.stringify(y.crew)).toBe(true);
    // Shut again: they go home.
    for (const p of r.e.list.producers) {
      p.staffed = false;
      p.worker = null;
    }
    r.step(30);
    for (const y of r.on().yards) expect(y.crew.every((h) => h.phase === 'in'), JSON.stringify(y.crew)).toBe(true);
  });

  test('a log fetched from the wood while the pit is worked, and taken onto the trestles at a cut', () => {
    const r = run(true);
    const saw = () => r.on().yards.find((y) => y.kind === 'sawpit')!;
    r.step(1);
    expect(saw().logs).toBe(1);
    const seen = new Set<string>();
    for (let i = 0; i < 90; i++) {
      r.step(1);
      seen.add(saw().carrier!);
    }
    expect([...seen]).toEqual(expect.arrayContaining(['out', 'trim', 'back', 'home']));
    expect(saw().logs).toBe(2);
    r.e.emit('blocks', { at: r.producers.find((p) => p.kind === 'sawpit')!.at, n: 1, why: 'sawpit' });
    r.step(0.1);
    expect(saw().logs).toBe(1);
  });

  test('Free build: no yards, nothing drawn', () => {
    withMapSize(MAP_DEFAULT, () => {
      const r = run(true);
      r.step(2);
      expect(r.on().yards).toEqual([]);
      expect(r.rec.spawned.length).toBe(0);
    });
  });
});
