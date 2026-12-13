// Lend a hand, seen (./lend.system.ts): a tree's hand tapped, a person walks over from their door, fells it
// in three strokes, the tree falls away from the houses, the log is carried to the pile by the fire and the
// rules are told (`lent`) as it is set down. The tree's hands the interface is offered (`treeHands`).

import { describe, expect, test } from 'vitest';
import { key, type CellKey } from '@/core/grid';
import type { Hand, Lend } from '@/empire/lights-api';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { flatTerrain, TownBuilder } from '@/scenario';
import { emptyWorld } from '@/world/world';
import { createSignals } from '@/life/signals';
import { recordingStage } from '../../testing/stage';
import { setLanding, useEmpire } from '../empire';
import gold from '../gold.system';
import { fakeEmpire } from '../testing/fake';
import lend, { fallWay, lendingOn, lendTree, STROKE, STROKES, treeHands } from './lend.system';

const DOOR = key(14, 1, 20);
const BESIDE = key(17, 1, 22);
const FAR = key(24, 1, 27);

function town() {
  const terrain = flatTerrain(3);
  const b = new TownBuilder(emptyWorld(3), terrain);
  b.path(10, 20, 30, 20);
  b.house(14, 21);
  for (const [x, z] of [[17, 22], [24, 27], [8, 30]] as const) b.put('tree', x, z);
  const shape = resolveShape(b.world, terrain);
  return { shape, dressing: resolveDressing(shape) };
}

/** The fake empire with the hands the rules would offer, and lending recorded. */
function lendingEmpire() {
  const e = fakeEmpire();
  const hands: Hand[] = [BESIDE, FAR].map((at) => ({ key: `fell:${at}`, kind: 'fell', at, pays: { blocks: 1, gold: 0 } }));
  const lent: string[] = [];
  return Object.assign(e, {
    lentKeys: lent,
    hands: () => hands,
    stumps: () => [] as { at: CellKey; back: number }[],
    lend: (k: string): Lend => ({ key: k, from: DOOR, home: DOOR, walk: [DOOR], steps: 0 }) as Lend,
    lent: (k: string) => {
      lent.push(k);
      return { blocks: 1, gold: 0 };
    },
    unlend: (k: string) => {
      e.calls.push(['unlend', k]);
    },
  });
}

function run() {
  const t = town();
  const rec = recordingStage();
  const signals = createSignals(1);
  const ctx = { stage: rec.stage, signals, seed: 1 };
  setLanding(rec.stage, { fire: { x: 16, z: 14 }, cove: { x: 16, z: 8 }, rock: { x: 22, z: 10, heading: Math.PI } });
  const g = gold.create(ctx);
  const st = lend.create(ctx);
  lend.sync!(st, t, null, ctx);
  const e = lendingEmpire();
  useEmpire(rec.stage, e as never);
  const step = (seconds: number): void => {
    for (let i = 0; i < Math.round(seconds * 20); i++) {
      const dt = signals.advance(1 / 20);
      lend.update(st, dt, signals, ctx);
      gold.update(g, dt, signals, ctx);
    }
  };
  return { t, rec, e, step, on: () => lendingOn(rec.stage)! };
}

describe('lend a hand: felling, seen', () => {
  test('a tree beside a house falls away from it', () => {
    const { shape } = town();
    const way = fallWay(shape, { x: 17.5, z: 22.5, cell: BESIDE }, { x: 17, z: 22 });
    // The house stands at x 14-15, z 21-22: the tree goes down to the east, not onto it.
    expect(way.dx).toBeGreaterThan(0.3);
  });

  test('the hands offered: nearest the fire first, none for a tree being worked', () => {
    const { rec, step } = run();
    step(0.1);
    const fire = { x: 16.5, z: 14.5 };
    const offered = treeHands(rec.stage, 5, fire);
    expect(offered.map((h) => h.key)).toEqual([`fell:${BESIDE}`, `fell:${FAR}`]);
    // Over the crown, not at the foot.
    expect(offered[0]!.y).toBeGreaterThan(0.5);
    expect(lendTree(rec.stage, `fell:${BESIDE}`)).toBe(true);
    expect(treeHands(rec.stage, 5, fire).map((h) => h.key)).toEqual([`fell:${FAR}`]);
  });

  test('a tap sends a person: out of the door, three strokes, the tree down, the log to the fire, `lent` as it is set down, home', () => {
    const { rec, e, step, on } = run();
    step(0.1);
    const k = `fell:${BESIDE}`;
    expect(lendTree(rec.stage, 'spar:0')).toBe(false);
    expect(lendTree(rec.stage, k)).toBe(true);
    expect(on().fellers[0]!.phase).toBe('out');
    for (let i = 0; i < 400 && on().fellers[0]!.phase === 'out'; i++) step(0.05);
    expect(on().fellers[0]!.phase).toBe('chop');
    expect(Math.hypot(on().fellers[0]!.x - 17.5, on().fellers[0]!.z - 22.5)).toBeLessThan(1);
    step(STROKES * STROKE + 0.3);
    expect(on().fellers[0]!.strokes).toBe(STROKES);
    expect(on().fellers[0]!.phase).toBe('fall');
    expect(on().felled).toBe(1);
    expect(rec.lifted.size).toBeGreaterThan(0);
    // Down and taken up as a log: it stays down (a stump) while the log is carried, before the rules know of it.
    for (let i = 0; i < 200 && on().fellers[0]!.phase !== 'carry'; i++) step(0.05);
    expect(on().fellers[0]!.phase).toBe('carry');
    step(1);
    expect(on().falls).toBe(1);
    for (let i = 0; i < 1200 && e.lentKeys.length === 0; i++) step(0.05);
    expect(e.lentKeys).toEqual([k]);
    expect(on().carried).toBe(1);
    expect(on().fellers[0]!.phase).toBe('back');
    for (let i = 0; i < 1200 && on().fellers.length > 0; i++) step(0.05);
    expect(on().fellers.length).toBe(0);
    expect(e.calls.some((c) => c[0] === 'unlend')).toBe(false);
  });
});
