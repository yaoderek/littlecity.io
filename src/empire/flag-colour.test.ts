// A Flag placed by the player's hand flies the empire's colour: the gate gives it the colour of the
// first house (design 7). Before any house, a Flag keeps the colour it was placed with.

import { expect, test } from 'vitest';
import { key } from '@/core/grid';
import type { Edit, World } from '@/core/world';
import { resolveTown } from '@/resolve';
import { flatTerrain } from '@/scenario';
import { applyEdits, emptyWorld } from '@/world/world';
import { HOME } from './api';
import { makeChart } from './chart';
import { createEmpire, newEmpireState } from './empire';

test('the gate gives a placed Flag the empire’s colour', () => {
  const T0 = 1_800_000_000_000;
  const state = newEmpireState(7, T0, 'e1');
  state.owned.flag += 2;
  const empire = createEmpire({ state, chart: makeChart(7) });
  const terrain = flatTerrain(7);
  let world: World = emptyWorld(7);
  const show = (): void => {
    const plan = resolveTown(world, terrain);
    empire.see({ region: HOME, world, shape: plan.shape, dressing: plan.dressing, flagshipHere: false });
  };
  const hand = (e: Edit): Edit => {
    const r = empire.gate.allows([e]);
    if (!r.ok) throw new Error(JSON.stringify(r.refusal));
    world = applyEdits(world, terrain, r.edits).world;
    show();
    return r.edits[0]!;
  };
  empire.tick(T0, 0);
  show();
  const flag = (x: number): Edit => ({ type: 'placeBlock', cell: key(x, 1, 10), kind: 'flag', color: 0, from: null });
  expect(hand(flag(10))).toMatchObject({ color: 0 });
  empire.giftLanded(0);
  hand({ type: 'placeBlock', cell: key(14, 1, 14), kind: 'house', color: 3, from: null });
  expect(empire.state.colour).toBe(3);
  expect(hand(flag(12))).toMatchObject({ kind: 'flag', color: 3 });
});
