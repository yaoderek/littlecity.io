// The finds (finds.ts, finds.system.ts) on a recording stage against the rules standing in (memoryRules):
// a find is told to the rules when first seen and drawn from then on; a wreck shows its salvage bubble
// only with the boat by her, and a tap rows the crates across and pays once, leaving her picked clean; a
// ruin is left unmended by the town until the player mends it, its bubble only once lit; a relit beacon's
// fire catches; the good timber's firs stand over its trees and the first felled pays. Nothing in Free build.

import { describe, expect, test } from 'vitest';
import { key, keyX, keyZ } from '@/core/grid';
import type { Block } from '@/core/world';
import { createSignals } from '@/life/signals';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { flatTerrain, TownBuilder } from '@/scenario';
import { packRuin } from '@/world/damage';
import { emptyWorld } from '@/world/world';
import { mischiefOf } from '../../mischief/director';
import { recordingStage } from '../../testing/stage';
import gold, { goldOn } from '../gold.system';
import { tapAt } from '../taps';
import { actionsOf, findsFromPlan, marksOf, memoryRules, onFinds, useFinds, type Find, type FindsHost } from './finds';
import finds, { CATCH, findsOn, goodTimber, lampSize, tapBubble } from './finds.system';

const WRECK: Find = { id: 'wreck@2,20', kind: 'wreck', x: 2, z: 20, landmass: 1 };
const RUIN: Find = { id: 'ruin@20,20', kind: 'ruin', x: 20, z: 20, landmass: 1 };
const BEACON: Find = { id: 'beacon@30,10', kind: 'beacon', x: 30, z: 10, landmass: 1 };
const TIMBER: Find = { id: 'timber', kind: 'timber', x: 12, z: 34, landmass: 0 };
const SHOAL: Find = { id: 'shoal-1', kind: 'shoal', x: 2, z: 30, landmass: 1 };
const BOTTLE: Find = { id: 'fragment', kind: 'fragment', x: 2, z: 5, landmass: 1 };

function town() {
  const terrain = flatTerrain(3);
  const b = new TownBuilder(emptyWorld(3), terrain);
  // The old empire's buildings by the ruin find, and the good timber's stand.
  b.put('marble', 20, 20).put('marble', 21, 20).put('house', 19, 22);
  for (const [x, z] of [[12, 34], [13, 34], [12, 35], [11, 33]] as const) b.put('tree', x, z);
  const blocks = new Map<number, Block>(b.world.blocks);
  for (const [c, blk] of blocks) if (Math.hypot(keyX(c) - 20, keyZ(c) - 20) < 4) blocks.set(c, { ...blk, ruin: packRuin({ stage: 2, cause: 'blast' }) });
  const world = { ...b.world, blocks };
  const shape = resolveShape(world, terrain);
  return { shape, dressing: resolveDressing(shape) };
}

function run(o: { mist?: (x: number, z: number) => number; boat?: { x: number; z: number } | null; host?: boolean } = {}) {
  const t = town();
  const rec = recordingStage(t);
  const signals = createSignals(1);
  signals.hold('day');
  const ctx = { stage: rec.stage, signals, seed: 1 };
  const list = [WRECK, RUIN, BEACON, TIMBER, SHOAL, BOTTLE];
  const calls: string[] = [];
  const rules = memoryRules({ finds: () => list });
  const spy: typeof rules = {
    ...rules,
    found: (id) => (calls.push(`found ${id}`), rules.found(id)),
    salvage: (id) => (calls.push(`salvage ${id}`), rules.salvage(id)),
    mend: (id) => (calls.push(`mend ${id}`), rules.mend(id)),
  };
  const state = { mist: o.mist ?? (() => 2), boat: o.boat ?? null };
  const host: FindsHost = { finds: list, rules: spy, mist: (x, z) => state.mist(x, z), boat: () => state.boat };
  const g = gold.create(ctx);
  const st = finds.create(ctx);
  finds.sync!(st, t, null, ctx);
  if (o.host !== false) useFinds(rec.stage, host);
  let shape = t;
  const step = (seconds: number): void => {
    for (let i = 0; i < Math.round(seconds * 20); i++) {
      const dt = signals.advance(1 / 20);
      finds.update(st, dt, signals, ctx);
      gold.update(g, dt, signals, ctx);
    }
  };
  const resync = (next: ReturnType<typeof town>): void => {
    rec.setTown(next.shape, next.dressing);
    finds.sync!(st, next, shape, ctx);
    shape = next;
  };
  return { rec, step, calls, state, rules, resync, t, signals, view: () => findsOn(rec.stage)!, coins: () => goldOn(rec.stage)! };
}

describe('the finds', () => {
  test('Free build: nothing drawn, no tap taken', () => {
    const { rec, step } = run({ host: false });
    step(1);
    expect(rec.spawned.length).toBe(0);
    expect(tapAt(rec.stage, { origin: [2.5, 30, 20.5], dir: [0, -1, 0] })).toBe(false);
  });

  test('a find is told to the rules when first seen, and drawn from then on; unseen ones are not', () => {
    const seen = new Set(['2,20']);
    const { step, calls, view } = run({ mist: (x, z) => (seen.has(`${x},${z}`) ? 1 : 0) });
    step(0.6);
    expect(calls).toEqual(['found wreck@2,20']);
    expect(view().drawn).toEqual(['wreck@2,20']);
    step(1);
    expect(calls).toEqual(['found wreck@2,20']);
  });

  test('a wreck: a bubble only with the boat by her; a tap rows the crates across, pays once, leaves her picked clean', () => {
    const { step, calls, state, view, rec, coins } = run();
    step(0.6);
    expect(view().bubbles).toEqual([{ id: RUIN.id, kind: 'mend' }]);
    state.boat = { x: 4, z: 23 };
    step(0.1);
    expect(view().bubbles).toContainEqual({ id: WRECK.id, kind: 'salvage' });
    expect(tapBubble(rec.stage, WRECK.id)).toBe(true);
    step(0.1);
    expect(view().bubbles.some((b) => b.id === WRECK.id)).toBe(false);
    expect(view().rows).toEqual([{ id: WRECK.id, leg: 0, loaded: false }]);
    step(12);
    expect(view().clean).toEqual([WRECK.id]);
    expect(calls.filter((c) => c.startsWith('salvage'))).toEqual([`salvage ${WRECK.id}`]);
    expect(coins().launched).toBeGreaterThan(1);
    step(12);
    expect(view().rows).toEqual([]);
    expect(calls.filter((c) => c.startsWith('salvage')).length).toBe(1);
    expect(view().bubbles.some((b) => b.id === WRECK.id)).toBe(false);
  });

  test('a ruin: the town leaves it unmended; its bubble once lit; a tap mends it and the crows fly off', () => {
    let lit = false;
    const { step, calls, view, rec } = run({ mist: (x, z) => (x === 20 && z === 20 ? (lit ? 2 : 1) : 0) });
    step(0.6);
    const keep = view().keep;
    expect(keep.length).toBeGreaterThan(0);
    expect(keep.every((sid) => mischiefOf(rec.stage).keep(sid))).toBe(true);
    expect(view().bubbles).toEqual([]);
    lit = true;
    step(0.6);
    expect(view().bubbles).toEqual([{ id: RUIN.id, kind: 'mend' }]);
    const birds = view().sitters;
    expect(birds).toBeGreaterThan(0);
    expect(tapBubble(rec.stage, RUIN.id)).toBe(true);
    expect(calls).toContain(`mend ${RUIN.id}`);
    step(0.6);
    expect(view().keep).toEqual([]);
    expect(keep.some((sid) => mischiefOf(rec.stage).keep(sid))).toBe(false);
    expect(view().sitters).toBe(0);
    expect(view().bubbles).toEqual([]);
  });

  test('a relit beacon: nothing, a spark, the fire growing to a flare and settling; at the flare the gulls go up and the bell is asked for', () => {
    const { step, rules, view, rec } = run();
    step(0.6);
    expect(view().lit).toEqual([{ id: BEACON.id, t: -1, warm: false }]);
    const gulls = view().sitters;
    const told: string[] = [];
    onFinds(rec.stage, (e) => told.push(e.type));
    rules.relight(BEACON.id);
    step(1);
    expect(view().lit[0]!.warm).toBe(false);
    expect(told).toEqual([]);
    step(CATCH.peak);
    expect(view().lit[0]!.warm).toBe(true);
    expect(told).toEqual(['lit']);
    expect(view().sitters).toBeLessThan(gulls);
  });

  test("the lamp's size: nothing at first, a spark, a flare half again its size, then settled", () => {
    expect(lampSize(-1).fire).toBe(0);
    expect(lampSize(0.2)).toEqual({ fire: 0, spark: 0 });
    expect(lampSize(0.6).spark).toBeGreaterThan(0);
    expect(lampSize(CATCH.peak).fire).toBeCloseTo(CATCH.flare);
    expect(lampSize(1.2).fire).toBeLessThan(lampSize(2).fire);
    expect(lampSize(5).fire).toBe(1);
  });

  test("a wreck's crates are lifted down one by one, never all at once", () => {
    const { step, state, view, rec } = run();
    step(0.6);
    state.boat = { x: 4, z: 23 };
    step(0.1);
    expect(view().cargo).toBe(3);
    tapBubble(rec.stage, WRECK.id);
    let was = 3;
    for (let i = 0; i < 400 && view().cargo > 0; i++) {
      step(0.05);
      // (They stay hers until all are down, then ride in the boat.)
      expect(view().cargo === was || view().cargo === 0).toBe(true);
      was = view().cargo;
    }
    expect(view().clean).toEqual([WRECK.id]);
  });

  test('a shoal and a bottle are drawn; the bottle is picked up from the boat', () => {
    const { step, state, view, rec, calls } = run();
    step(0.6);
    expect(view().drawn).toEqual(expect.arrayContaining([SHOAL.id, BOTTLE.id]));
    expect(view().bubbles.some((b) => b.id === BOTTLE.id)).toBe(false);
    state.boat = { x: 5, z: 6 };
    step(0.1);
    expect(view().bubbles).toContainEqual({ id: BOTTLE.id, kind: 'salvage' });
    expect(tapBubble(rec.stage, BOTTLE.id)).toBe(true);
    expect(calls).toContain(`salvage ${BOTTLE.id}`);
  });

  test('the good timber: a fir over each of its trees; the jobs know them; the first one felled pays', () => {
    const { step, calls, view, resync, coins } = run();
    step(0.6);
    expect(view().firs).toBe(4);
    expect(goodTimber().size).toBe(4);
    expect(goodTimber().has(key(12, 1, 34))).toBe(true);
    // A tree felled.
    const t = town();
    const blocks = new Map(t.shape.world.blocks);
    blocks.delete(key(12, 1, 34));
    const shape = resolveShape({ ...t.shape.world, blocks }, t.shape.terrain);
    const launched = coins().launched;
    resync({ shape, dressing: resolveDressing(shape) });
    step(0.6);
    expect(view().firs).toBe(3);
    expect(calls).toContain('salvage timber');
    expect(coins().launched).toBeGreaterThan(launched);
  });

  test('tapping a find tells the interface to open its card', () => {
    const { step, rec } = run();
    step(0.6);
    const told: string[] = [];
    onFinds(rec.stage, (e) => told.push(`${e.type} ${e.find.id}`));
    expect(tapAt(rec.stage, { origin: [30.5, 40, 10.5], dir: [0, -1, 0] })).toBe(true);
    expect(told).toEqual([`tapped ${BEACON.id}`]);
  });
});

describe('what a find offers', () => {
  const found = { found: true, done: false };
  test('a wreck: salvage with the boat by her, else sail there', () => {
    expect(actionsOf(WRECK, found, 1, { x: 3, z: 21 }, 0, true)).toEqual([{ kind: 'salvage' }]);
    expect(actionsOf(WRECK, found, 1, { x: 30, z: 21 }, 0, true)).toEqual([{ kind: 'sail' }]);
    expect(actionsOf(WRECK, { found: true, done: true }, 1, { x: 3, z: 21 }, 0, true)).toEqual([]);
  });
  test('a beacon: relight with its price; a ruin: mend once lit', () => {
    expect(actionsOf(BEACON, found, 1, null, 900, true)).toEqual([{ kind: 'relight', price: 900 }]);
    expect(actionsOf(RUIN, found, 1, null, 0, true)).toEqual([]);
    expect(actionsOf(RUIN, found, 2, null, 0, true)).toEqual([{ kind: 'mend' }]);
  });
  test('marks: one per found find, a lit beacon its own', () => {
    const list = [WRECK, BEACON, TIMBER];
    const rules = memoryRules({ finds: () => list });
    rules.found(WRECK.id);
    rules.relight(BEACON.id);
    expect(marksOf({ finds: list, rules }).map((m) => m.kind)).toEqual(['wreck', 'beacon-lit']);
  });
  test('the plan: its finds, or read from the holdings with stable ids', () => {
    const plan = { landing: { land: 0 }, lands: [{ id: 0, holds: [{ kind: 'good-timber', x: 1, z: 2 }, { kind: 'ruined-hut', x: 3, z: 4 }, { kind: 'fire', x: 0, z: 0 }] }, { id: 1, holds: [{ kind: 'dead-beacon', x: 9, z: 9 }] }] };
    expect(findsFromPlan(plan).map((f) => `${f.id}:${f.kind}`)).toEqual(['timber:timber', 'hut:ruin', 'beacon@9,9:beacon']);
    expect(findsFromPlan({ ...plan, finds: [WRECK] })).toEqual([WRECK]);
  });
});
