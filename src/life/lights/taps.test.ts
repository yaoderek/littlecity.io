// (Home 06a6) Who takes a tap: a square marked for building keeps it from whatever is drawn over it.
import { expect, test } from 'vitest';
import { CELL_H, key } from '@/core/grid';
import type { LifeStage } from '@/life/api';
import { onMarked } from './shore/pencil.system';
import { addTapKeeps, addTapTargets, gatherAt, hitSphere, tapAt, tapsDrawn } from './taps';

test('a find\'s hand over a marked square does not eat the tap: the square takes it; elsewhere the hand does', () => {
  const stage = {} as LifeStage;
  let acted = 0;
  addTapTargets(stage, () => [{ hit: () => 1, act: () => void acted++ }]);
  // The Orchard's plot at 10,10 to 12,12 on level 2; a tree already on 12,10.
  const st = {
    now: { entry: 'orchard', x0: 10, z0: 10, x1: 12, z1: 12, y: 2 * CELL_H },
    shape: { kinds: new Map([[key(12, 2, 10), 'tree']]) },
  } as unknown as Parameters<typeof onMarked>[0];
  addTapKeeps(stage, (o, d) => onMarked(st, o, d));
  const down = (x: number, z: number) => ({ origin: [x, 50, z] as const, dir: [0, -1, 0] as const });
  expect(tapAt(stage, down(10.5, 10.5))).toBe(false);
  expect(tapAt(stage, down(12.5, 12.5))).toBe(false);
  expect(acted).toBe(0);
  // Planted already, between the marks, or off the plot: the hand takes it.
  expect(tapAt(stage, down(12.5, 10.5))).toBe(true);
  expect(tapAt(stage, down(11.5, 10.5))).toBe(true);
  expect(tapAt(stage, down(30.5, 30.5))).toBe(true);
  expect(acted).toBe(3);
  // No Orchard pencilled: the hand takes it.
  st.now = null;
  expect(tapAt(stage, down(10.5, 10.5))).toBe(true);
});

test('(Home 06b7) under a bubble drawn over the town no piece is previewed, and asking does nothing; the ground\'s own targets keep the preview', () => {
  const stage = {} as LifeStage;
  let acted = 0;
  const bubble = { x: 5.5, y: 3, z: 5.5 };
  addTapTargets(stage, () => [
    { hit: (o, d) => (Math.hypot(o.x + d.x * (o.y - bubble.y) - bubble.x, o.z + d.z * (o.y - bubble.y) - bubble.z) < 0.4 ? o.y - bubble.y : null), act: () => void acted++, near: { at: bubble, r: 0.3 } },
  ]);
  // The mist's tag: a ground target, hit everywhere.
  addTapTargets(stage, () => [{ hit: () => 40, act: () => void acted++ }]);
  const down = (x: number, z: number) => ({ origin: [x, 50, z] as const, dir: [0, -1, 0] as const });
  expect(tapsDrawn(stage, down(5.5, 5.5))).toBe(true);
  expect(tapsDrawn(stage, down(9.5, 9.5))).toBe(false);
  expect(acted).toBe(0);
  expect(tapAt(stage, down(5.5, 5.5))).toBe(true);
  expect(acted).toBe(1);
});

test('(Slice 04f) with a piece in hand a building\'s card is never opened: the click is the piece\'s; with nothing in hand it opens', () => {
  const stage = {} as LifeStage;
  let opened = 0, gathered = 0;
  const yard = { x: 5.5, y: 1.1, z: 5.5 };
  addTapTargets(stage, () => [{ hit: (o, d) => hitSphere(o, d, yard, 1.8), act: () => void opened++, card: true }]);
  const down = (x: number, z: number) => ({ origin: [x, 50, z] as const, dir: [0, -1, 0] as const });
  // A square right beside the slip (inside the card's generous ball): the House in hand is laid there.
  expect(tapAt(stage, down(6.5, 5.5), { held: true })).toBe(false);
  expect(opened).toBe(0);
  expect(tapAt(stage, down(6.5, 5.5))).toBe(true);
  expect(opened).toBe(1);
  // A ripe bubble still takes a click with a piece in hand.
  const bubble = { x: 20.5, y: 3, z: 20.5 };
  addTapTargets(stage, () => [{ hit: (o, d) => hitSphere(o, d, bubble, 0.5), act: () => void gathered++, near: { at: bubble, r: 0.3 }, gather: true }]);
  expect(tapAt(stage, down(20.5, 20.5), { held: true })).toBe(true);
  expect(gathered).toBe(1);
});

test('(Slice 04f) a ripe bubble is gathered as the pointer passes over it; nothing else is done by a hover', () => {
  const stage = {} as LifeStage;
  let gathered = 0, opened = 0;
  const bubble = { x: 5.5, y: 3, z: 5.5 };
  addTapTargets(stage, () => [{ hit: (o, d) => hitSphere(o, d, bubble, 0.5), act: () => void gathered++, near: { at: bubble, r: 0.3 }, gather: true }]);
  addTapTargets(stage, () => [{ hit: () => 1, act: () => void opened++, card: true }, { hit: () => 1, act: () => void opened++, near: { at: bubble, r: 1 } }]);
  const down = (x: number, z: number) => ({ origin: [x, 50, z] as const, dir: [0, -1, 0] as const });
  expect(gatherAt(stage, down(9.5, 9.5))).toBe(false);
  expect(gathered + opened).toBe(0);
  expect(gatherAt(stage, down(5.6, 5.4))).toBe(true);
  expect(gathered).toBe(1);
  expect(opened).toBe(0);
});
