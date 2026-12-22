// Platform 33: a river barge on a big map. One of a town she only comes near was always there, and one of a town she
// has sailed far from goes with it (asSettled), so neither searches the whole sea for the map's edge; another town that
// comes in is nothing to it; and where one does come or go over the edge, the sea is searched a part a frame.

import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { columnIndex, key, setMapSize } from '@/core/grid';
import type { Terrain } from '@/core/world';
import { resolveTown } from '@/resolve';
import { hullSize } from '@/rules/life/berths.fact';
import { applyEdit, emptyWorld } from '@/world/world';
import type { Town } from '../api';
import { createLife } from '../runtime';
import { createSignals, partPhases } from '../signals';
import { recordingStage } from '../testing/stage';
import { Barge } from './barge';
import { asSettled } from './ferry.system';
import harbourSystem from './harbour.system';
import { bigShipsOf } from './news';

const SIZE = 256, AT = 100, HULL = hullSize('barge');

beforeAll(() => setMapSize(SIZE));
afterAll(() => setMapSize(48));

/** An island in the middle of the sea with a river three columns wide down it, and (`docks`) a dock at each end. */
function island(docks: boolean): Town {
  const terrain: Terrain = { seed: 1, height: new Uint8Array(SIZE * SIZE), material: new Uint8Array(SIZE * SIZE) };
  for (let z = AT; z < AT + 36; z++) for (let x = AT; x < AT + 40; x++) if (x < AT + 18 || x > AT + 20 || z < AT + 3) terrain.height[columnIndex(x, z)] = 1;
  let world = emptyWorld(1);
  if (docks)
    for (const [x, z] of [[18, 9], [18, 10], [20, 26], [20, 27]] as const) world = applyEdit(world, terrain, { type: 'placeBlock', cell: key(AT + x, 0, AT + z), kind: 'dock', color: 'auto', from: null });
  return resolveTown(world, terrain);
}

/** A life with only the harbour in it, and its barge as drawn after each frame (null: none to be seen). */
function harbour() {
  const stage = recordingStage();
  const signals = createSignals(1);
  signals.setPhase(partPhases().day.start + 0.02);
  signals.hold('run');
  const life = createLife(stage.stage, signals, { behaviours: [], systems: [harbourSystem] });
  const frame = (): { x: number; z: number } | null => {
    life.update(signals.advance(1 / 20));
    // (A tall ship may pass at sea.)
    return bigShipsOf(stage.stage).find((s) => s.halfBeam === HULL.halfBeam) ?? null;
  };
  return { life, frame };
}
const inland = (p: { x: number; z: number }): boolean => p.x > AT && p.x < AT + 40 && p.z > AT && p.z < AT + 36;

describe('a barge on a big map', () => {
  test('of a town she comes near: there from the first frame, on its river; gone with it when she is far', () => {
    const { life, frame } = harbour();
    asSettled(() => life.sync(island(false)));
    frame();
    asSettled(() => life.sync(island(true)));
    const at = frame();
    expect(at && inland(at)).toBe(true);
    let far = 0;
    for (let i = 0; i < 20 * 60; i++) far = Math.max(far, Math.abs(frame()!.z - at!.z));
    expect(far, 'it works its run').toBeGreaterThan(12);
    asSettled(() => life.sync(island(false)));
    frame();
    expect(frame()).toBeNull();
    life.dispose();
  }, 60_000);

  test('a town that is not its own comes in: nothing is worked out for it again', () => {
    const { life, frame } = harbour();
    const town = island(true);
    asSettled(() => life.sync(town));
    const sync = vi.spyOn(Barge.prototype, 'sync');
    // The same calls, as they stand in the joined world, in a new shape.
    asSettled(() => life.sync({ ...town, shape: { ...town.shape } }));
    expect(sync).not.toHaveBeenCalled();
    // Its own town changed: its calls are made anew.
    asSettled(() => life.sync(island(true)));
    expect(sync).toHaveBeenCalledTimes(1);
    sync.mockRestore();
    expect(frame()).not.toBeNull();
    life.dispose();
  }, 60_000);

  test('of docks built before her eyes: it comes in from beyond the edge of the map, once the way is found; its docks gone, it goes out so', () => {
    const { life, frame } = harbour();
    life.sync(island(false));
    frame();
    life.sync(island(true));
    let first: { x: number; z: number } | null = null, waited = 0;
    for (; waited < 400 && !first; waited++) first = frame();
    expect(waited, 'looked for over many frames').toBeGreaterThan(3);
    expect(first!.x < 0 || first!.z < 0 || first!.x > SIZE || first!.z > SIZE).toBe(true);
    let p = first!;
    for (let i = 0; i < 20 * 600 && !inland(p); i++) p = frame()!;
    expect(inland(p)).toBe(true);
    life.sync(island(false));
    let last: { x: number; z: number } | null = p;
    for (let i = 0; i < 20 * 900 && last; i++) {
      last = frame();
      if (last) p = last;
    }
    expect(last).toBeNull();
    expect(p.x < 1 || p.z < 1 || p.x > SIZE - 1 || p.z > SIZE - 1).toBe(true);
    life.dispose();
  }, 60_000);
});
