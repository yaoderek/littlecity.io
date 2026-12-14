// Ripe bubbles and gathering (ripe.system.ts): a bubble over each ripe grower; a tap gathers it through
// `gather(key, 'tap')`, which the rules pay at once (Home 10b); the goods go stop by stop with `carried(id,
// stop)` for each; its one coin rises at the tap, from the bubble, far or near (Home 10); a miss is not taken;
// nothing in Free build.
// (No board here: the goods are taken along at a walk's pace; the people's part is the town's chains.)

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { createSignals } from '@/life/signals';
import { recordingStage } from '../testing/stage';
import { useEmpire } from './empire';
import gold, { goldOn, TOKEN } from './gold.system';
import ripe, { crewOf, fewKinds, heapOf, KINDS_BEFORE_FLAG, ripeOn, SIZE_SCALE, sizeOf, swell } from './ripe.system';
import { tapAt } from './taps';
import type { Ripe } from './empire';
import { fakeEmpire, type FakeEmpire } from './testing/fake';

function run(e: FakeEmpire | null) {
  const rec = recordingStage();
  const signals = createSignals(1);
  const ctx = { stage: rec.stage, signals, seed: 1 };
  const g = gold.create(ctx);
  const st = ripe.create(ctx);
  if (e) useEmpire(rec.stage, e);
  const step = (seconds: number): void => {
    for (let i = 0; i < Math.round(seconds * 20); i++) {
      const dt = signals.advance(1 / 20);
      ripe.update(st, dt, signals, ctx);
      gold.update(g, dt, signals, ctx);
    }
  };
  return { rec, step, on: () => ripeOn(rec.stage)!, coins: () => goldOn(rec.stage)! };
}

const down = (x: number, z: number) => ({ origin: [x + 0.5, 30, z + 0.5] as const, dir: [0, -1, 0] as const });

describe('ripe bubbles and gathering', () => {
  test('Free build: nothing drawn, a tap not taken', () => {
    const { rec, step } = run(null);
    step(1);
    expect(rec.spawned.length).toBe(0);
    expect(tapAt(rec.stage, down(10, 10))).toBe(false);
  });

  test('a bubble over each ripe grower; a tap gathers it and is paid at the tap; the goods go stop by stop', () => {
    // As the rules give them: the crop's own cell first, then where the load is carried to.
    const stops = [key(10, 1, 10), key(18, 1, 10)];
    const e = fakeEmpire({ ripe: [{ key: 'wheat-field@1', at: key(10, 1, 10), kind: 'wheat-field', golden: false }, { key: 'orchard@2', at: key(30, 1, 30), kind: 'orchard', golden: true }], stops: () => stops });
    const { rec, step, on, coins } = run(e);
    step(0.6);
    expect(new Set(on().bubbles)).toEqual(new Set(['wheat-field@1', 'orchard@2']));
    expect(tapAt(rec.stage, down(10, 10))).toBe(true);
    expect(e.calls[0]).toEqual(['gather', 'wheat-field@1', 'tap']);
    // (Home 10b) The rules pay a tap at the tap, at the crop's cell (the fake pays nothing by itself).
    e.emit('earned', { at: stops[0]!, gold: 20, why: 'gather' } as never);
    step(0.6);
    expect(on().bubbles).toEqual(['orchard@2']);
    expect(on().playing).toBe(1);
    step(30);
    expect(e.calls.filter((c) => c[0] === 'carried').map((c) => c[2])).toEqual([0, 1]);
    expect(on().paid).toBe(1);
    // (Home 10, 10b) Its one coin rose at the tap; the rules' pay at the tap raised no second, and the
    // journey's end pays nothing more.
    expect(on().firsts).toBe(1);
    step(3);
    expect(coins()).toMatchObject({ launched: 1, waiting: 0 });
    // (Another pay there, not a tap's, has its own coin: a deal, or an old save's load carried in.)
    e.emit('earned', { at: stops[1]!, gold: 30, why: 'deal' } as never);
    step(3);
    expect(coins().launched).toBe(2);
    e.emit('earned', { at: stops[1]!, gold: 30, why: 'gather' } as never);
    step(3);
    expect(coins().launched).toBe(3);
    // What the town gathers by itself: no coin.
    e.emit('earned', { at: stops[1]!, gold: 30, why: 'auto' } as never);
    step(3);
    expect(coins().launched).toBe(3);
  });

  test('(Home 10) the coin, every time: one at the tap, from the bubble, whether the pay is far off or near', () => {
    const far = [key(40, 1, 10)];
    const e = fakeEmpire({ ripe: [{ key: 'pier@1', at: key(10, 1, 10), kind: 'pier', golden: false }], stops: () => far });
    const { rec, step, on, coins } = run(e);
    step(0.6);
    tapAt(rec.stage, down(10, 10));
    step(0.1);
    expect(on().firsts).toBe(1);
    expect(coins().launched).toBe(1);
    // It rises from where the click was: over the pier, not from where the load is carried to.
    const coin = rec.spawned.filter((r) => r.visible && !r.released && r.params[3] === TOKEN).at(-1)!;
    expect(Math.abs(coin.matrix[12]! - 10.5)).toBeLessThan(1.5);
    const e2 = fakeEmpire({ ripe: [{ key: 'pier@1', at: key(10, 1, 10), kind: 'pier', golden: false }], stops: () => [key(11, 1, 10)] });
    const r2 = run(e2);
    r2.step(0.6);
    tapAt(r2.rec.stage, down(10, 10));
    r2.step(0.1);
    expect(r2.coins().launched).toBe(1);
    r2.step(10);
    expect(r2.on().firsts).toBe(1);
    expect(r2.on().paid).toBe(1);
    expect(r2.coins().launched).toBe(1);
  });

  test('a tap that misses every bubble is not taken', () => {
    const e = fakeEmpire({ ripe: [{ key: 'pier@1', at: key(10, 1, 10), kind: 'pier', golden: false }] });
    const { rec, step } = run(e);
    step(0.6);
    expect(tapAt(rec.stage, down(25, 25))).toBe(false);
    expect(e.calls.length).toBe(0);
  });
});

describe('swelling bubbles (Round A)', () => {
  test('one bubble, one size, whatever it holds', () => {
    expect(new Set(SIZE_SCALE).size).toBe(1);
    const r = { key: 'orchard@2', at: key(30, 1, 30), kind: 'orchard' as const, golden: true, size: 0 as 0 | 1 | 2 | 3 };
    const e = fakeEmpire({ ripe: [r] });
    const { step, on } = run(e);
    step(0.6);
    const first = on().scales['orchard@2']!;
    e.list.ripe = [{ ...r, size: 3 }];
    for (let i = 0; i < 40; i++) step(0.05);
    expect(on().scales['orchard@2']).toBeCloseTo(first);
  });

  test('a bubble without a size (a fake from before Round A) is plain', () => {
    expect(sizeOf({ key: 'a', at: 0, kind: 'orchard', golden: false })).toBe(0);
    expect(swell(1, 3, 100)).toBeCloseTo(SIZE_SCALE[3]);
  });

  test('the crew: the rules\' crew within the device\'s cap; a big wheat harvest goes home heaped in a handcart', () => {
    const g = { id: 1, key: 'k', kind: 'wheat-field' as const, gold: 10, stops: [] };
    expect(crewOf({ ...g, crew: 4 }, 2, 4)).toBe(4);
    expect(crewOf({ ...g, crew: 4 }, 2, 3)).toBe(3);
    expect(crewOf({ ...g, crew: 1 }, 2, 4)).toBe(1);
    expect(crewOf(g, 2, 4)).toBe(2);
    expect(heapOf('wheat-field', 4, 0, 'sheaf')).toBe('cart-3');
    expect(heapOf('wheat-field', 3, 0, 'sheaf')).toBe('cart-2');
    expect(heapOf('wheat-field', 3, 1, 'sheaf')).toBe('sheaf');
    expect(heapOf('wheat-field', 2, 0, 'sheaf')).toBe('sheaf');
    expect(heapOf('orchard', 4, 0, 'apples')).toBe('apples');
  });
});

test('a bubble gathered by itself (a barn, the taught gatherer) pops where it hung', () => {
  const e = fakeEmpire({ ripe: [{ key: 'orchard@2', at: key(30, 1, 30), kind: 'orchard', golden: false, size: 1 }] });
  const { step, on } = run(e);
  step(0.6);
  expect(on().bubbles).toEqual(['orchard@2']);
  e.list.ripe = [];
  step(0.6);
  expect(on().bubbles).toEqual([]);
  expect(on().popped).toBe(1);
});


describe('(Home 06c) no more than three kinds of bubble before the Flag', () => {
  const r = (k: string, kind: Ripe['kind']): Ripe => ({ key: k, at: key(1, 1, 1), kind, golden: false });
  const ripeNow = [r('a', 'orchard'), r('b', 'hives'), r('c', 'wheat-field'), r('d', 'pier'), r('e', 'orchard')];
  test('the first three kinds in the rules order show, every bubble of each', () => {
    expect(KINDS_BEFORE_FLAG).toBe(3);
    expect(fewKinds(ripeNow, []).map((q) => q.key)).toEqual(['a', 'b', 'c', 'e']);
  });
  test('a kind already on screen keeps its place', () => {
    expect(fewKinds(ripeNow, [r('d', 'pier')]).map((q) => q.key)).toEqual(['a', 'b', 'd', 'e']);
  });
  test('a kind with nothing ripe gives its place to the next', () => {
    expect(fewKinds(ripeNow.slice(1), [r('x', 'paddock')]).map((q) => q.key)).toEqual(['b', 'c', 'd']);
  });
  test('herbs from a garden and a greenhouse are one picture', () => {
    expect(fewKinds([r('a', 'herb-garden'), r('b', 'greenhouse'), r('c', 'hives'), r('d', 'pier')], []).map((q) => q.key)).toEqual(['a', 'b', 'c', 'd']);
  });
  test('timber marks on the trees count as a kind: two kinds of crop beside them, never none', () => {
    expect(fewKinds(ripeNow, [], 1).map((q) => q.key)).toEqual(['a', 'b', 'e']);
    expect(fewKinds(ripeNow, [], 5).map((q) => q.key)).toEqual(['a', 'e']);
  });
});
