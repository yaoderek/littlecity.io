// The map's cover kept from town to town (./map-cover.ts): the bytes coverOf gives of the whole, whichever districts
// come, go or are built on, and whether a reading was left half done.
import { afterEach, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { createDistrictResolver, setDressFocus } from '@/resolve/districts';
import { shapeParts } from '@/resolve/parts';
import type { ShapePlan } from '@/resolve/plan';
import { randomEdit } from '@/scenario/edits';
import { generateOneWorld } from '@/townmaker/oneworld';
import { layerEdits } from '@/world/over';
import { applyEdit } from '@/world/world';
import { createMapCover } from './map-cover';
import { COVER, coverOf } from './worldmap';

afterEach(() => {
  setDressFocus(null);
  layerEdits(false);
  setMapSize(48);
});

test('a district at a time, in steps: the same as the whole world read at once', () => {
  setMapSize(512);
  layerEdits(true);
  const ow = generateOneWorld(3, 512);
  let clock = 0;
  setDressFocus({ at: () => ({ x: 60, z: 60 }), lazyShapes: true, slice: { ms: 40, now: () => clock++ } });
  const r = createDistrictResolver(ow.terrain);
  const kept = createMapCover(512);
  const check = (shape: ShapePlan): number => {
    const steps = kept.steps(shape);
    let n = 0, got = steps.next();
    for (; !got.done; got = steps.next()) n++;
    const floors = new Map(shapeParts(shape).flatMap((p) => [...p.world.floors]));
    const whole = coverOf(512, shape.kinds, floors, shape.structureAt);
    expect(Buffer.compare(got.value.cover, whole.cover)).toBe(0);
    expect(Buffer.compare(got.value.tone, whole.tone)).toBe(0);
    return n;
  };
  let world = ow.world;
  const first = check(r.update(world));
  expect(first).toBeGreaterThan(1);
  let handed = 0;
  for (let i = 0; i < 4000 && handed < 6; i++) {
    const got = r.poll();
    if (!got) continue;
    handed++;
    check(got.shape);
  }
  for (let i = 0; i < 24; i++) {
    const e = randomEdit(world, ow.terrain, 5, i);
    if (!e) continue;
    world = applyEdit(world, ow.terrain, e);
    const shape = r.update(world);
    // Every third reading is left after a step: an edit came.
    if (i % 3 === 0) kept.steps(shape).next();
    else expect(check(shape)).toBeLessThan(first + 4);
  }
  // (There were roofs to tell, in more than one colour.)
  const { cover, tone } = coverOf(512, r.shape!.kinds, new Map(), r.shape!.structureAt);
  expect(cover.includes(COVER.tree) && cover.includes(COVER.roof) && tone.some((k) => k > 0)).toBe(true);
}, 60_000);
