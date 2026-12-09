// Purses in the town (purses.system.ts) and taps (taps.ts), against a fake empire on a recording stage:
// nothing is drawn in Free build; a purse under the minimum is not drawn; a tap on a purse collects it
// and every purse within six squares, and the coins fly; hands-wanted signs stand at unstaffed earners.

import { describe, expect, test } from 'vitest';
import { CELL_H, key } from '@/core/grid';
import type { Earner } from '@/empire/api';
import { attachEmpire } from '@/empire/stage';
import { createSignals } from '@/life/signals';
import { EMPIRE_LOOK } from '@/style/empire';
import { recordingStage } from '../testing/stage';
import { flightsOf } from './flights';
import purses, { choosePurses, purseNeighbours } from './purses.system';
import { tapAt } from './taps';
import { fakeEmpire } from './testing/fake';

const earner = (kind: Earner['kind'], x: number, z: number, staffed = true): Earner => ({ key: `${kind}@${key(x, 1, z)}`, kind, anchor: key(x, 1, z), at: key(x, 1, z), rate: 20, staffed, damaged: false });

function run(e: ReturnType<typeof fakeEmpire> | null) {
  const rec = recordingStage();
  const signals = createSignals(1);
  const ctx = { stage: rec.stage, signals, seed: 1 };
  const st = purses.create(ctx);
  if (e) attachEmpire(rec.stage, e);
  const step = (seconds: number): void => {
    for (let i = 0; i < seconds * 30; i++) purses.update(st, signals.advance(1 / 30), signals, ctx);
  };
  const shown = (): number => rec.spawned.filter((r) => r.visible && !r.released).length;
  return { rec, st, step, shown, ctx };
}

/** A ray straight down onto a cell's purse. */
const down = (x: number, z: number) => ({ origin: [x + 0.5, 20, z + 0.5] as const, dir: [0, -1, 0] as const });

describe('purses in the town', () => {
  test('Free build: nothing is drawn and a tap is not taken', () => {
    const { step, shown, rec } = run(null);
    step(1);
    expect(shown()).toBe(0);
    expect(tapAt(rec.stage, down(10, 10))).toBe(false);
  });

  test('a purse under the minimum is not drawn; a pouch and a full sack are', () => {
    const e = fakeEmpire({ earners: [earner('stall', 10, 10), earner('shop', 20, 20), earner('inn', 30, 30)], purses: { [`stall@${key(10, 1, 10)}`]: EMPIRE_LOOK.purseMin - 1, [`shop@${key(20, 1, 20)}`]: 30, [`inn@${key(30, 1, 30)}`]: 150 } });
    const { step, shown } = run(e);
    step(1);
    // The pouch and the sack, each with its marker coin (a glint may be showing too).
    expect(shown()).toBeGreaterThanOrEqual(4);
    expect(shown()).toBeLessThanOrEqual(6);
  });

  test('a tap collects the purse and every purse within six squares, and their coins fly', () => {
    const near = [earner('stall', 10, 10), earner('shop', 14, 12), earner('inn', 30, 30)];
    const e = fakeEmpire({ earners: near, purses: Object.fromEntries(near.map((n) => [n.key, 40])) });
    const { step, rec } = run(e);
    step(0.5);
    expect(tapAt(rec.stage, down(10, 10))).toBe(true);
    const call = e.calls.find((c) => c[0] === 'collect')!;
    expect(new Set(call[1] as string[])).toEqual(new Set([near[0]!.key, near[1]!.key]));
    expect(e.coins).toBe(80);
    expect(flightsOf(rec.stage).live).toBeGreaterThan(0);
    // The far one is still there; the coins land in the count.
    step(2);
    expect(flightsOf(rec.stage).live).toBe(0);
    expect(e.purse(near[2]!.key)).toBe(40);
  });

  test('a tap that misses every purse is not taken', () => {
    const e = fakeEmpire({ earners: [earner('stall', 10, 10)], purses: { [`stall@${key(10, 1, 10)}`]: 40 } });
    const { step, rec } = run(e);
    step(0.5);
    expect(tapAt(rec.stage, down(25, 25))).toBe(false);
    expect(e.calls.some((c) => c[0] === 'collect')).toBe(false);
  });

  test('hands-wanted signs stand at unstaffed earners only', () => {
    const e = fakeEmpire({ earners: [earner('stall', 10, 10, false), earner('shop', 20, 20, true)] });
    const { step, shown } = run(e);
    step(0.5);
    expect(shown()).toBe(1);
  });

  test('the fullest purses are drawn first, at most the cap', () => {
    const all = [{ key: 'a', amount: 3 }, { key: 'b', amount: 50 }, { key: 'c', amount: 90 }, { key: 'd', amount: 10 }];
    expect(choosePurses(all, 2, 5).map((p) => p.key)).toEqual(['c', 'b']);
    const cells = [{ at: key(0, 1, 0) }, { at: key(6, 1, 0) }, { at: key(5, 1, 4) }];
    expect(purseNeighbours(cells, key(0, 1, 0), 6)).toHaveLength(2);
    void CELL_H;
  });
});
