// (Platform 33) A layout taken up again for an edited town places everything where one made afresh does: edits, an undo,
// a dressing that comes a poll later, another town altogether.

import { afterAll, beforeAll, expect, test } from 'vitest';
import { key, setMapSize } from '@/core/grid';
import type { World } from '@/core/world';
import { createDistrictResolver } from '@/resolve/districts';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { generateOneWorld, type OneWorld } from '@/townmaker/oneworld';
import { layerEdits } from '@/world/over';
import { applyEdit, canApply } from '@/world/world';
import { createLayout } from './layout';

let ow: OneWorld;
beforeAll(() => {
  setMapSize(128);
  ow = generateOneWorld(3, 128, 2);
}, 120_000);
afterAll(() => {
  layerEdits(false);
  setMapSize(48);
});

test('taken up again, a layout is as one made afresh', () => {
  layerEdits(true, 64);
  const r = createDistrictResolver(ow.terrain);
  let shape: ShapePlan = r.update(ow.world), dressing: DressingPlan = r.poll()!.dressing;
  const kept = createLayout({ shape, dressing, anchors: new Map() });
  let asked = 0;
  const same = (at: string): void => {
    const fresh = createLayout({ shape, dressing, anchors: new Map() });
    const ids = [...shape.sockets, ...dressing.sockets].map((s) => s.id), items = [...dressing.props, ...dressing.actors].map((p) => p.id);
    asked += ids.length + items.length;
    for (const id of ids) expect(kept.socket(id), `${at} ${id}`).toEqual(fresh.socket(id));
    for (const id of items) expect(kept.item(id), `${at} ${id}`).toEqual(fresh.item(id));
  };
  same('at first');
  const past: World[] = [];
  let w = ow.world, put = 0;
  const show = (at: string): void => {
    shape = r.update(w);
    kept.again(shape, dressing);
    same(`${at}, before its dressing`);
    for (let got = r.poll(), n = 0; n < 20; n++, got = r.poll()) if (got) ({ shape, dressing } = got);
    kept.again(shape, dressing);
    same(at);
  };
  const t = ow.terrain;
  for (let i = 0; i < t.height.length && put < 5; i += 97) {
    const x = i % 128, z = Math.floor(i / 128), h = t.height[i]!;
    if (!h) continue;
    const e = { type: 'placeBlock', cell: key(x, h, z), kind: 'house', color: put % 6, from: null } as const;
    if (!canApply(w, t, e).ok) continue;
    past.push(w);
    w = applyEdit(w, t, e);
    show(`house ${++put}`);
  }
  expect(put).toBe(5);
  w = past[2]!;
  show('three steps back');
  // Gone from the town, gone from the layout.
  const gone = shape.sockets[0]!;
  kept.again({ ...shape, sockets: shape.sockets.slice(1) }, dressing);
  if (!dressing.sockets.some((s) => s.id === gone.id)) expect(kept.socket(gone.id)).toBeNull();
  expect(asked).toBeGreaterThan(1000);
}, 120_000);
