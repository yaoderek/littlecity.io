// Platform 33: what the view looks at after an edit (the districts gone and come, and their chunks) is all that differs.
import { afterEach, beforeAll, afterAll, expect, test } from 'vitest';
import { allChunks, CHUNKS_X, setMapSize } from '@/core/grid';
import type { World } from '@/core/world';
import { allGenerators } from '@/gen/discover';
import { taken } from '@/gen/terrain/crag';
import { createDistrictResolver, setDressFocus } from '@/resolve/districts';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { randomEdit } from '@/scenario/edits';
import { generateOneWorld, type OneWorld } from '@/townmaker/oneworld';
import { packRuin } from '@/world/damage';
import { layerEdits } from '@/world/over';
import { applyEdit, applyEdits, canApply } from '@/world/world';
import { planDelta, refreshChunks, structureChunk, structuresByChunk } from './plan-delta';
import { farLandHash } from './stream';

let ow: OneWorld;
beforeAll(() => {
  setMapSize(128);
  ow = generateOneWorld(3, 128, 2);
}, 120_000);
afterEach(() => {
  layerEdits(false);
  setDressFocus(null);
});
afterAll(() => setMapSize(48));

const inChunks = (by: ReadonlyMap<string, readonly { id: StructureId; hash: number }[]>): string => JSON.stringify([...by].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, l]) => [k, l.map((s) => [s.id, s.hash])]));

/** Looks at `next` as the view does after `was`, and at the whole of it. How many districts were looked at. */
function compare(was: ShapePlan, next: ShapePlan, by: Map<string, readonly { id: StructureId; hash: number }[]>, at: string): number {
  const d = planDelta(was, next)!;
  expect(d, at).not.toBe(null);
  refreshChunks(by as Parameters<typeof refreshChunks>[0], next, d.chunks);
  expect(inChunks(by), at).toBe(inChunks(structuresByChunk(next)));
  // Every structure that is new, another or gone is in one of the districts named, and its chunk among the chunks.
  const come = new Set(d.come.flatMap((h) => [...h.keys()])), gone = new Set(d.gone.flatMap((h) => [...h.keys()]));
  for (const [id, s] of next.structures) {
    if (was.structures.get(id)?.hash === s.hash) continue;
    expect(come.has(id), at).toBe(true);
    expect(d.chunks.has(structureChunk(s)), at).toBe(true);
  }
  for (const [id, s] of was.structures) if (!next.structures.has(id)) expect([gone.has(id), d.chunks.has(structureChunk(s))], at).toEqual([true, true]);
  // No layer of any other chunk is drawn another way.
  if (d.layers) for (const c of allChunks()) if (!d.layers.has(c.cz * CHUNKS_X + c.cx)) for (const l of allGenerators().layers()) expect(l.hash(c, next), `${at}: ${l.layer} ${c.cx}:${c.cz}`).toBe(l.hash(c, was));
  return d.come.length;
}

test('edit by edit, undone, in runs and damaged: the districts and chunks named hold all that changed', () => {
  layerEdits(true);
  const r = createDistrictResolver(ow.terrain);
  let w: World = ow.world, shape = r.update(w), known = 0, most = 0, dug = 0;
  const by = new Map(structuresByChunk(shape)), past: World[] = [];
  const all = [...shape.structures.values()].length;
  const check = (next: World, at: string): void => {
    past.push(w);
    w = next;
    const was = shape;
    shape = r.update(w);
    // (Platform 45) The land moved: the far land of every chunk not named is as it was.
    if (was.terrain !== shape.terrain) {
      const d = planDelta(was, shape)!;
      expect(d.chunks.size, at).toBeLessThan(allChunks().length / 2);
      for (const c of allChunks()) if (!d.chunks.has(`${c.cx}:${c.cz}`)) expect([farLandHash(c, shape.terrain), [...taken(shape.terrain, shape.world, c)]], at).toEqual([farLandHash(c, was.terrain), [...taken(was.terrain, was.world, c)]]);
      dug++;
    }
    if (planDelta(was, shape)!.layers) known++;
    most = Math.max(most, compare(was, shape, by, at));
  };
  for (let i = 0; i < 70; i++) {
    const step = i % 7;
    if (step === 4) check(past[past.length - 1]!, `undo ${i}`);
    else if (step === 6) {
      const cells = [...w.blocks.keys()].filter((_, k) => k % 97 === i);
      check(applyEdits(w, ow.terrain, cells.map((cell) => ({ type: 'setRuin' as const, cell, ruin: packRuin({ stage: 1 }) }))).world, `damage ${i}`);
    } else {
      const e = randomEdit(w, ow.terrain, 5, i);
      if (e) check(applyEdit(w, ow.terrain, e), `${e.type} ${i}`);
    }
  }
  // Dug and raised, here and there (steep rock among them).
  for (let i = 0; i < 24; i++) {
    const cols = [...shape.terrain.height.keys()].filter((c) => shape.terrain.height[c]! > 1), col = cols[Math.floor((cols.length * (i + 0.5)) / 24)]!;
    const e = { type: 'land' as const, up: i % 2 ? [col] : [], down: i % 2 ? [] : [col] };
    if (canApply(w, ow.terrain, e).ok) check(applyEdit(w, ow.terrain, e), `land ${i}`);
  }
  expect(all).toBeGreaterThan(50);
  expect(known).toBeGreaterThan(40);
  expect(dug).toBeGreaterThan(8);
  expect(most).toBeGreaterThan(0);
  // Nothing changed: nothing to look at.
  const same = planDelta(shape, shape)!;
  expect([same.come.length, same.gone.length, same.chunks.size, same.layers!.size]).toEqual([0, 0, 0, 0]);
});

test('districts that come in far off are the only ones looked at', () => {
  layerEdits(true);
  let clock = 0;
  setDressFocus({ at: () => ({ x: 0, z: 0 }), lazyShapes: true, slice: { ms: 40, now: () => clock }, shapeNear: 10, dressNear: 10 });
  const r = createDistrictResolver(ow.terrain);
  let shape = r.update(ow.world), came = 0;
  const by = new Map(structuresByChunk(shape));
  for (let i = 0; i < 400; i++, clock += 17) {
    const next = r.poll()?.shape;
    if (!next || next === shape) continue;
    came += compare(shape, next, by, `poll ${i}`);
    expect(planDelta(shape, next)!.gone.length).toBe(0);
    shape = next;
  }
  expect(came).toBeGreaterThan(0);
});
