// Chopped with the axe, no stumps (fell.system.ts; Home 17): a chop fells the tree only at the axe's last bite, the
// tree tips, lies, and is gone leaving bare ground (nothing drawn there: no stump, no sapling); when the rules say it is
// a tree again it grows back up and is the town's own tree.

import { describe, expect, test } from 'vitest';
import { key, type CellKey } from '@/core/grid';
import type { Empire } from '@/empire/lights-api';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { flatTerrain, TownBuilder } from '@/scenario';
import { createSignals } from '@/life/signals';
import { emptyWorld } from '@/world/world';
import { recordingStage } from '../../testing/stage';
import { useEmpire } from '../empire';
import { fakeEmpire } from '../testing/fake';
import fell, { axeLift, bitesBetween, BLOW, BLOWS, choppingOn, chopTree, FALL, fellingOn, GROW, HIT } from './fell.system';

function town() {
  const terrain = flatTerrain(3);
  const b = new TownBuilder(emptyWorld(3), terrain);
  b.house(12, 12);
  b.put('tree', 20, 20);
  const shape = resolveShape(b.world, terrain);
  return { shape, dressing: resolveDressing(shape) };
}

function run() {
  const t = town();
  const cell = [...t.shape.structures.values()].find((s) => s.kind === 'tree')!.cells[0]!;
  const rec = recordingStage(t);
  const signals = createSignals(1);
  const ctx = { stage: rec.stage, signals, seed: 1 };
  const st = fell.create(ctx);
  fell.sync?.(st, t, null, ctx as never);
  const stumps: { at: CellKey; back: number }[] = [];
  const felled: CellKey[] = [];
  const e = Object.assign(fakeEmpire({ homes: 2 }), {
    fellable: () => (stumps.some((s) => s.at === cell) ? [] : [cell]),
    fell: (c: CellKey) => {
      felled.push(c);
      stumps.push({ at: c, back: 60 });
      return { gold: 0, blocks: 1 };
    },
    stumps: () => stumps,
  } satisfies Partial<Empire>);
  useEmpire(rec.stage, e as never);
  const step = (seconds: number): void => {
    for (let i = 0; i < Math.round(seconds * 20); i++) fell.update(st, signals.advance(1 / 20), signals, ctx);
  };
  step(0.05);
  return { t, rec, cell, stumps, felled, step };
}

describe('the axe (Home 17)', () => {
  test('three blows, each wound back and bitten in; resting in the cut after the last', () => {
    expect(BLOWS).toBe(3);
    expect(bitesBetween(-1, HIT)).toBe(3);
    expect(bitesBetween(HIT, 99)).toBe(0);
    expect(axeLift(0)).toBe(1);
    expect(axeLift(HIT)).toBe(0);
    expect(axeLift(HIT + 1)).toBe(0);
    // Each bite: in the cut at the bite, raised again before the next.
    for (let i = 0; i < BLOWS; i++) expect(axeLift((i + 0.8) * BLOW)).toBeCloseTo(0, 6);
    for (let i = 1; i < BLOWS; i++) expect(axeLift((i + 0.5) * BLOW)).toBeGreaterThan(0.9);
    // Never outside 0..1.
    for (let c = 0; c < HIT + 0.5; c += 0.01) {
      const l = axeLift(c);
      expect(l).toBeGreaterThanOrEqual(0);
      expect(l).toBeLessThanOrEqual(1);
    }
  });

  test('a chop fells the tree at the last bite, not the click; it tips, lies, and leaves bare ground with nothing drawn', () => {
    const { rec, cell, felled, step } = run();
    expect(chopTree(rec.stage, cell)).toBe(true);
    // Not twice.
    expect(chopTree(rec.stage, cell)).toBe(false);
    expect(choppingOn(rec.stage)).toHaveLength(1);
    step(HIT - 0.1);
    expect(felled).toEqual([]);
    expect(fellingOn(rec.stage)).toMatchObject({ chops: 1, felled: 0 });
    step(0.15);
    expect(felled).toEqual([cell]);
    expect(fellingOn(rec.stage)).toMatchObject({ chops: 0, felled: 1 });
    const id = [...rec.lifted.keys()][0]!;
    const lift = rec.of(`structure:${id}`);
    const tipped = lift.moves;
    step(FALL / 2);
    expect(lift.moves).toBeGreaterThan(tipped);
    expect(lift.visible).toBe(true);
    step(FALL + 2);
    // Gone: hidden, and nothing else drawn (no stump, no sapling).
    expect(lift.visible).toBe(false);
    expect(fellingOn(rec.stage)).toMatchObject({ bare: 1, growing: 0 });
    expect(rec.spawned.filter((r) => r.id.startsWith('mesh:') && r.visible && !r.released)).toEqual([]);
  });

  test('when the rules say it is a tree again it grows back up out of the bare ground, then is the town’s own', () => {
    const { rec, cell, stumps, step } = run();
    chopTree(rec.stage, cell);
    step(HIT + FALL + 2);
    expect(fellingOn(rec.stage)).toMatchObject({ bare: 1 });
    stumps.length = 0;
    step(0.3);
    expect(fellingOn(rec.stage)).toMatchObject({ bare: 0, growing: 1 });
    const id = [...rec.lifted.keys()][0]!;
    expect(rec.of(`structure:${id}`).visible).toBe(true);
    step(GROW + 0.2);
    expect(fellingOn(rec.stage)).toMatchObject({ falls: 0 });
    expect(rec.lifted.size).toBe(0);
  });

  test('a tree the rules hold felled that nobody felled here (a save) is simply not there', () => {
    const { rec, cell, stumps, step } = run();
    stumps.push({ at: cell, back: 60 });
    step(0.1);
    const id = [...rec.lifted.keys()][0]!;
    expect(rec.of(`structure:${id}`).visible).toBe(false);
    expect(fellingOn(rec.stage)).toMatchObject({ bare: 1, felled: 0 });
    expect(rec.spawned.filter((r) => r.visible && !r.released)).toEqual([]);
    // And it is not offered to the axe.
    expect(chopTree(rec.stage, key(0, 0, 0))).toBe(false);
  });
});
