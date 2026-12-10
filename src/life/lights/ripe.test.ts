// Ripe bubbles and gathering (ripe.system.ts): a bubble over each ripe grower; a tap gathers it through
// `gather(key, 'tap')`; the goods go stop by stop with `carried(id, stop)` for each; the pay rises at the
// end; a long wait gets a first coin when the work begins; a miss is not taken; nothing in Free build.
// (No board here: the goods are taken along at a walk's pace; the people's part is the town's chains.)

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { createSignals } from '@/life/signals';
import { recordingStage } from '../testing/stage';
import { useEmpire } from './empire';
import gold, { goldOn } from './gold.system';
import ripe, { crewOf, heapOf, MOST_PX, PLAIN_PX, plainScale, ripeOn, SIZE_SCALE, sizeOf, swell } from './ripe.system';
import { CARD } from '@/parts/lights/art';
import { tapAt } from './taps';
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

  test('a bubble over each ripe grower; a tap gathers it, the goods go stop by stop, the pay rises at the end', () => {
    const stops = [key(14, 1, 10), key(18, 1, 10)];
    const e = fakeEmpire({ ripe: [{ key: 'wheat-field@1', at: key(10, 1, 10), kind: 'wheat-field', golden: false }, { key: 'orchard@2', at: key(30, 1, 30), kind: 'orchard', golden: true }], stops: () => stops });
    const { rec, step, on, coins } = run(e);
    step(0.6);
    expect(new Set(on().bubbles)).toEqual(new Set(['wheat-field@1', 'orchard@2']));
    expect(tapAt(rec.stage, down(10, 10))).toBe(true);
    expect(e.calls[0]).toEqual(['gather', 'wheat-field@1', 'tap']);
    step(0.6);
    expect(on().bubbles).toEqual(['orchard@2']);
    expect(on().playing).toBe(1);
    step(30);
    expect(e.calls.filter((c) => c[0] === 'carried').map((c) => c[2])).toEqual([0, 1]);
    expect(on().paid).toBe(1);
    // Its coin is the rules' `earned` (why 'gather'), drawn by gold.system.ts: not drawn twice here.
    expect(coins().launched).toBe(on().firsts);
  });

  test('over ten seconds before the pay: a first coin as the work begins; a short one has none', () => {
    const far = [key(40, 1, 10)];
    const e = fakeEmpire({ ripe: [{ key: 'pier@1', at: key(10, 1, 10), kind: 'pier', golden: false }], stops: () => far });
    const { rec, step, on } = run(e);
    step(0.6);
    tapAt(rec.stage, down(10, 10));
    step(1);
    expect(on().firsts).toBe(1);
    const e2 = fakeEmpire({ ripe: [{ key: 'pier@1', at: key(10, 1, 10), kind: 'pier', golden: false }], stops: () => [key(11, 1, 10)] });
    const r2 = run(e2);
    r2.step(0.6);
    tapAt(r2.rec.stage, down(10, 10));
    r2.step(10);
    expect(r2.on().firsts).toBe(0);
    expect(r2.on().paid).toBe(1);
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
  test('four sizes, each bigger; a size change swells over a second, never a jump', () => {
    expect(SIZE_SCALE[1]).toBeGreaterThan(SIZE_SCALE[0]);
    expect(SIZE_SCALE[2]).toBeGreaterThan(SIZE_SCALE[1]);
    expect(SIZE_SCALE[3]).toBeGreaterThan(SIZE_SCALE[2]);
    const r = { key: 'orchard@2', at: key(30, 1, 30), kind: 'orchard' as const, golden: false, size: 0 as 0 | 1 | 2 | 3 };
    const e = fakeEmpire({ ripe: [r] });
    const { step, on } = run(e);
    step(0.6);
    expect(on().scales['orchard@2']).toBeCloseTo(SIZE_SCALE[0]);
    e.list.ripe = [{ ...r, size: 2 }];
    let last = on().scales['orchard@2']!;
    let biggestJump = 0;
    for (let i = 0; i < 60; i++) {
      step(0.05);
      const now = on().scales['orchard@2']!;
      biggestJump = Math.max(biggestJump, now - last);
      last = now;
    }
    expect(last).toBeCloseTo(SIZE_SCALE[2]);
    // At most a twentieth of a second's swelling each frame.
    expect(biggestJump).toBeLessThanOrEqual((SIZE_SCALE[1] - SIZE_SCALE[0]) * 0.06);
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

test('a bubble is sized on the screen: a plain one PLAIN_PX wide, the bursting one never over MOST_PX, however close', () => {
  const g = globalThis as { __lc?: unknown };
  const was = g.__lc;
  for (const ppu of [20, 60, 200]) {
    // A camera that draws `ppu` pixels to the world unit.
    g.__lc = { view: { getCamera: () => ({ zoom: 3, yaw: 45, pitch: 35 }), worldToScreen: (p: [number, number, number]) => [p[0] * ppu, p[2] * ppu] } };
    const k = plainScale(0, 0, 0);
    const px = 2 * CARD.rx * k * ppu;
    expect(px).toBeCloseTo(PLAIN_PX, 0);
    expect(px * SIZE_SCALE[3]).toBeLessThanOrEqual(MOST_PX + 0.5);
  }
  g.__lc = was;
});
