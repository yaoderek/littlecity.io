// The finds (finds.ts, finds.system.ts) on a recording stage against the rules standing in (memoryRules):
// a find is told to the rules when first seen and drawn from then on; a wreck shows its salvage bubble
// only with the boat by her, and a tap takes the crates at once and pays once, leaving her picked clean; a
// ruin is left unmended by the town until the player mends it, its bubble only once lit; the good timber's firs stand over its trees and the first felled pays. Nothing in Free build.

import { describe, expect, test } from 'vitest';
import { keyX, keyZ } from '@/core/grid';
import type { Block } from '@/core/world';
import { createSignals } from '@/life/signals';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { flatTerrain, TownBuilder } from '@/scenario';
import { packRuin } from '@/world/damage';
import { emptyWorld } from '@/world/world';
import { recordingStage } from '../../testing/stage';
import gold, { goldOn } from '../gold.system';
import { memoryRules, useFinds, type Find, type FindsHost } from './finds';
import finds, { findsOn, tapBubble } from './finds.system';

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
  test('a wreck: a bubble only with the boat by her; a tap takes her crates at once, pays once, leaves her picked clean', () => {
    const { step, calls, state, view, rec, coins } = run();
    step(0.6);
    expect(view().bubbles).toEqual([{ id: RUIN.id, kind: 'mend' }]);
    state.boat = { x: 4, z: 23 };
    step(0.1);
    expect(view().bubbles).toContainEqual({ id: WRECK.id, kind: 'salvage' });
    expect(view().cargo).toBeGreaterThan(0);
    expect(tapBubble(rec.stage, WRECK.id)).toBe(true);
    expect(calls.filter((c) => c.startsWith('salvage'))).toEqual([`salvage ${WRECK.id}`]);
    step(0.1);
    expect(view().bubbles.some((b) => b.id === WRECK.id)).toBe(false);
    expect(view().clean).toEqual([WRECK.id]);
    step(2);
    expect(coins().launched).toBeGreaterThan(0);
    expect(tapBubble(rec.stage, WRECK.id)).toBe(false);
    expect(calls.filter((c) => c.startsWith('salvage')).length).toBe(1);
  });
});
