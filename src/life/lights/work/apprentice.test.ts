// Show them once (apprentice.ts, apprentice.system.ts): the woodcutter's round (out in time to be chopping
// when her tree comes down, the Blocks card flying from it, the timber carried to the pile by the fire,
// home again); the rock fisher carrying her catch to the stall; the gatherer picking a plump bubble near
// home and not a plain or a far one; nothing in Free build.

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { flatTerrain, TownBuilder } from '@/scenario';
import { emptyWorld } from '@/world/world';
import { createSignals } from '@/life/signals';
import { recordingStage } from '../../testing/stage';
import { setLanding, useEmpire, type Producer, type Ripe } from '../empire';
import gold, { goldOn } from '../gold.system';
import ripe from '../ripe.system';
import { fakeEmpire } from '../testing/fake';
import { bubbleNear, fisherStall, nearestTree, ROUND, setOffAfter } from './apprentice';
import apprentices, { apprenticesOn } from './apprentice.system';

function town() {
  const terrain = flatTerrain(3);
  const b = new TownBuilder(emptyWorld(3), terrain);
  b.path(10, 20, 30, 20);
  b.house(14, 21);
  for (const [x, z] of [[20, 26], [24, 27], [8, 30]] as const) b.put('tree', x, z);
  const shape = resolveShape(b.world, terrain);
  return { shape, dressing: resolveDressing(shape) };
}

const HOME = key(14, 1, 20);

function run(e: ReturnType<typeof fakeEmpire> | null) {
  const t = town();
  const rec = recordingStage();
  const signals = createSignals(1);
  const ctx = { stage: rec.stage, signals, seed: 1 };
  setLanding(rec.stage, { fire: { x: 16, z: 14 }, cove: { x: 16, z: 8 }, rock: { x: 22, z: 10, heading: Math.PI } });
  const g = gold.create(ctx);
  const r = ripe.create(ctx);
  const st = apprentices.create(ctx);
  ripe.sync!(r, t, null, ctx);
  apprentices.sync!(st, t, null, ctx);
  if (e) useEmpire(rec.stage, e);
  const step = (seconds: number): void => {
    for (let i = 0; i < Math.round(seconds * 20); i++) {
      const dt = signals.advance(1 / 20);
      ripe.update(r, dt, signals, ctx);
      apprentices.update(st, dt, signals, ctx);
      gold.update(g, dt, signals, ctx);
    }
  };
  return { t, rec, step, on: () => apprenticesOn(rec.stage)!, coins: () => goldOn(rec.stage)! };
}

describe('show them once', () => {
  test('the woodcutter\'s tree: the nearest standing one to her home, not a stump', () => {
    const { shape } = town();
    expect(nearestTree(shape, HOME, [])).toBe(key(20, 1, 26));
    expect(nearestTree(shape, HOME, [key(20, 1, 26)])).toBe(key(8, 1, 30));
    expect(nearestTree(shape, HOME, [], 3)).toBeNull();
    expect(setOffAfter(20)).toBeLessThan(ROUND);
    expect(setOffAfter(500)).toBe(0);
  });

  test('the gatherer goes for the nearest bubble within reach of her home', () => {
    const at = (x: number, size: 0 | 1 | 2 | 3): Ripe => ({ key: `orchard@${x}`, at: key(x, 1, 20), kind: 'orchard', golden: false, size });
    expect(bubbleNear([at(40, 3)], HOME)).toBeNull();
    expect(bubbleNear([at(22, 1), at(18, 0)], HOME)!.key).toBe('orchard@18');
    expect(bubbleNear([at(22, 1), at(18, 0)], HOME, 1)!.key).toBe('orchard@22');
  });

  test('the rock fisher sells at the stall her link feeds, else the nearest within 40 steps', () => {
    const stall = (x: number): Producer => ({ key: `stall@${x}`, kind: 'stall', at: key(x, 1, 10), rate: 0.3, staffed: true, worker: HOME });
    const fisher: Producer = { key: 'fisher@1', kind: 'fisher', at: key(22, 1, 10), rate: 0, staffed: true, worker: HOME };
    const rock = key(22, 1, 10);
    expect(fisherStall([stall(30), stall(60)], [], rock)).toBe(key(30, 1, 10));
    expect(fisherStall([stall(90)], [], rock)).toBeNull();
    const link = { from: fisher.key, to: 'stall@60', fromAt: fisher.at, toAt: key(60, 1, 10), good: 'fish' as const, steps: 38, share: 0.1, rate: 0.01 };
    expect(fisherStall([fisher, stall(30), stall(60)], [link], rock)).toBe(key(60, 1, 10));
  });

  test('Free build: nobody', () => {
    const { rec, step } = run(null);
    step(1);
    expect(rec.spawned.length).toBe(0);
  });

  test('the woodcutter\'s round: out in time, chopping, the card flies as the tree falls, the timber to the pile, home', () => {
    const e = fakeEmpire();
    const { step, on, coins } = run(e);
    step(0.1);
    e.emit('taught', { trade: 'woodcutter', home: HOME });
    step(1);
    expect(on().hands[0]!.phase).toBe('in');
    expect(on().hands[0]!.shown).toBe(false);
    // She sets off before the next tree is due and is chopping when it comes down.
    step(ROUND - 3);
    expect(on().hands[0]!.phase).toBe('chop');
    expect(Math.hypot(on().hands[0]!.x - 20.5, on().hands[0]!.z - 26.5)).toBeLessThan(1);
    const before = coins().launched;
    e.emit('blocks', { at: key(20, 1, 26), n: 1, why: 'woodcutter' });
    step(0.1);
    expect(coins().launched).toBe(before + 1);
    // The tree comes down and lies a moment; then she shoulders the timber.
    expect(on().hands[0]!.phase).toBe('fell');
    expect(on().falls).toBe(1);
    step(4);
    expect(on().hands[0]!.phase).toBe('carry');
    step(40);
    expect(on().carried).toBe(1);
    expect(on().logs).toBe(1);
    expect(on().hands[0]!.phase).toBe('in');
  });

  test('the gatherer walks to a ripening bubble and stands by it; the rules gather it (never the town), and she carries it home', () => {
    const e = fakeEmpire({ ripe: [{ key: 'orchard@1', at: key(18, 1, 22), kind: 'orchard', golden: false, size: 0 }] });
    const { step, on } = run(e);
    step(0.1);
    e.emit('taught', { trade: 'gatherer', home: HOME });
    step(20);
    expect(on().hands[0]!.phase).toBe('pick');
    expect(e.calls.some((c) => c[0] === 'gather')).toBe(false);
    // Plump: the rules gather it by themselves.
    e.list.ripe = [];
    step(1);
    expect(on().picked).toBe(1);
    expect(on().hands[0]!.phase).toBe('back');
    step(20);
    expect(on().hands[0]!.phase).toBe('in');
    expect(e.calls.some((c) => c[0] === 'gather')).toBe(false);
  });

  test('the rock fisher fishes, then carries her catch to the stall and back', () => {
    const e = fakeEmpire({ producers: [{ key: 'stall@1', kind: 'stall', at: key(26, 1, 14), rate: 0.3, staffed: true, worker: HOME }] });
    const { step, on } = run(e);
    step(0.1);
    e.emit('taught', { trade: 'fisher', home: HOME });
    step(30);
    expect(on().hands[0]!.phase).toBe('fish');
    step(60);
    expect(on().sold).toBe(1);
  });
});
