// (Platform 33) An edit's own district looked at and no other (@/world/delta), and the joined plan's maps read through
// the districts' (./layers.ts): the same districts, pieces (in the same order) and maps as when the whole world is
// gone through and every map poured into one.
import { afterAll, afterEach, beforeAll, expect, test } from 'vitest';
import { key, keyX, keyZ, setMapSize } from '@/core/grid';
import type { Edit, World } from '@/core/world';
import { obstacleColumns } from '@/rules/life/ship-routes';
import { waterMask } from '@/rules/life/waterway';
import { randomEdit } from '@/scenario/edits';
import { generateOneWorld, type OneWorld } from '@/townmaker/oneworld';
import { packRuin } from '@/world/damage';
import { deltaBetween } from '@/world/delta';
import { layerEdits } from '@/world/over';
import { applyEdit, applyEdits, canApply } from '@/world/world';
import { createDistrictResolver, districtsShaped, worldsWalked } from './districts';
import { shapeParts } from './parts';
import type { ShapePlan } from './plan';

let ow: OneWorld;
beforeAll(() => {
  setMapSize(128);
  ow = generateOneWorld(3, 128, 2);
}, 120_000);
afterEach(() => layerEdits(false));
afterAll(() => setMapSize(48));

const MAPS = ['kinds', 'structures', 'structureAt', 'floorAt', 'edgeAt', 'roles', 'tags', 'featuresByStructure', 'socketsByOwner', 'claims'] as const;

function poured(shape: ShapePlan): void {
  for (const name of MAPS) {
    const all = new Map<unknown, unknown>();
    for (const s of shapeParts(shape)) for (const [k, v] of s[name] as ReadonlyMap<unknown, unknown>) all.set(k, v);
    const read = shape[name] as ReadonlyMap<unknown, unknown>;
    expect(read.size, name).toBe(all.size);
    expect([...read.keys()], name).toEqual([...all.keys()]);
    let wrong = 0;
    for (const [k, v] of all) {
      const got = read.get(k);
      if (name === 'structures' ? (got as { hash: number }).hash !== (v as { hash: number }).hash : got !== v) wrong++;
    }
    expect(wrong, name).toBe(0);
  }
  expect(Buffer.compare(obstacleColumns(shape.terrain, shape.kinds), obstacleColumns(shape.terrain, new Map(shape.kinds)))).toBe(0);
  expect(Buffer.compare(waterMask({ terrain: shape.terrain, kinds: shape.kinds }), waterMask({ terrain: shape.terrain, kinds: new Map(shape.kinds) }))).toBe(0);
  for (const k of [-1, 5, 2 ** 25]) expect(shape.structureAt.get(k)).toBe(undefined);
}

test.each([false, true])('edit by edit, undone, in runs and damaged: as when the whole world is gone through (edits laid over: %s)', (over) => {
  layerEdits(over);
  const quick = createDistrictResolver(ow.terrain), slow = createDistrictResolver(ow.terrain);
  let w: World = ow.world, known = 0;
  const past: World[] = [];
  const check = (next: World, at: string): void => {
    if (deltaBetween(w, next)) known++;
    past.push(w);
    w = next;
    // (A copy of the world was made by no edit: nothing is known of it.)
    const a = quick.update(w), b = slow.update({ ...w });
    expect(a.hash, at).toBe(b.hash);
    const pa = shapeParts(a), pb = shapeParts(b);
    expect(pa.length).toBe(pb.length);
    pa.forEach((s, i) => {
      for (const m of ['blocks', 'floors', 'edges'] as const) expect(JSON.stringify([...s.world[m]]) === JSON.stringify([...pb[i]!.world[m]]), `${at}: district ${i}'s ${m}`).toBe(true);
    });
    for (const [id, s] of b.structures) expect(a.structures.get(id)?.hash, at).toBe(s.hash);
  };
  quick.update(w);
  slow.update({ ...w });
  for (let i = 0; i < 90; i++) {
    const step = i % 9;
    if (step === 4 && past.length) check(past[past.length - 1]!, `undo ${i}`);
    else if (step === 7) {
      let next = w;
      for (let k = 0; k < 4; k++) {
        const e = randomEdit(next, ow.terrain, 77, i * 10 + k);
        if (e) next = applyEdit(next, ow.terrain, e);
      }
      check(next, `run ${i}`);
    } else if (step === 8) {
      const cells = [...w.blocks.keys()].filter((_, k) => k % 97 === i);
      check(applyEdits(w, ow.terrain, cells.map((cell) => ({ type: 'setRuin' as const, cell, ruin: packRuin({ stage: 1 }) }))).world, `damage ${i}`);
    } else {
      const e = randomEdit(w, ow.terrain, 5, i);
      if (!e) continue;
      const next = applyEdit(w, ow.terrain, e);
      if (step === 2) quick.preview(applyEdit(w, ow.terrain, e));
      check(next, `${e.type} ${i}`);
    }
    if (i % 15 === 0) poured(quick.shape!);
  }
  poured(quick.shape!);
  // (Nothing is noted while edits are not laid over: src/world/delta.ts.)
  if (over) expect(known).toBeGreaterThan(60);
  else expect(known).toBe(0);
});

test('(Home 43) a long row laid as one step, taken back, and laid otherwise: known by its two ends, and the same districts', () => {
  layerEdits(true);
  const quick = createDistrictResolver(ow.terrain), slow = createDistrictResolver(ow.terrain);
  let w: World = ow.world, rows = 0;
  quick.update(w);
  slow.update({ ...w });
  const check = (next: World, at: string): void => {
    expect(deltaBetween(w, next), at).not.toBe(null);
    w = next;
    const a = quick.update(w), b = slow.update({ ...w }), pa = shapeParts(a), pb = shapeParts(b);
    expect(a.hash, at).toBe(b.hash);
    pa.forEach((s, i) => {
      for (const m of ['blocks', 'floors', 'edges'] as const) expect([...s.world[m]], `${at}: district ${i}'s ${m}`).toEqual([...pb[i]!.world[m]]);
    });
  };
  for (let i = 0; i < 8; i++) {
    const was = w, row = (seed: number): World => {
      const edits: Edit[] = [];
      let next = was;
      for (let k = 0; k < 60; k++) {
        const e = randomEdit(next, ow.terrain, seed, k);
        if (!e || e.type === 'land') continue;
        edits.push(e);
        next = applyEdit(next, ow.terrain, e);
      }
      const r = applyEdits(was, ow.terrain, edits);
      if (r.applied > 32) rows++;
      return r.world;
    };
    const one = row(300 + i), other = row(400 + i);
    check(one, `row ${i}`);
    if (i % 2) check(was, `row taken back ${i}`);
    check(other, `another in its place ${i}`);
  }
  expect(rows).toBeGreaterThan(10);
});

test('a world worked out ahead a step at a time: handed over, the shape is the same and nothing is left to do, whatever the pointer looked at', () => {
  layerEdits(true);
  const r = createDistrictResolver(ow.terrain), at = createDistrictResolver(ow.terrain);
  let w: World = ow.world;
  r.update(w);
  let ran = 0;
  for (let i = 0; i < 12; i++) {
    const cells = [...w.blocks.keys()].filter((_, k) => k % 211 === i);
    const edits = cells.map((cell) => ({ type: 'setRuin' as const, cell, ruin: packRuin({ stage: 1 + (i % 3) as 1 | 2 | 3 }) }));
    const steps = r.previewSteps!(applyEdits(w, ow.terrain, edits).world, true);
    // (Every third is left after a few steps, as at the end of its time.)
    for (let n = 0; !steps.next().done && (i % 3 !== 2 || n < 4); n++);
    const e = randomEdit(w, ow.terrain, 9, i);
    if (e) r.preview(applyEdit(w, ow.terrain, e));
    // The world handed over is another one with the same pieces.
    w = applyEdits(w, ow.terrain, edits).world;
    const before = districtsShaped(), got = r.update(w);
    if (i % 3 !== 2) expect(districtsShaped() - before, `run ${i}`).toBe(0);
    ran += got.hash === at.update({ ...w }).hash ? 1 : 0;
  }
  expect(ran).toBe(12);
});

test('a preview a step at a time, left, or taken up half done by the click: the same shapes as worked out at once', () => {
  layerEdits(true);
  const r = createDistrictResolver(ow.terrain), at = createDistrictResolver(ow.terrain);
  let w: World = ow.world, half = 0;
  r.update(w);
  for (let i = 0; i < 40; i++) {
    const e = randomEdit(w, ow.terrain, 5, i);
    if (!e) continue;
    const next = applyEdit(w, ow.terrain, e), steps = r.previewSteps!(next);
    // Every third is looked at to its end, the others left after a few steps (a click, or the pointer gone on).
    let n = 0, done = steps.next();
    while (!done.done && (i % 3 === 0 || n++ < i)) done = steps.next();
    if (done.done) expect(done.value.hash, `preview ${i}`).toBe(at.preview({ ...next }).hash);
    else half++;
    if (i % 4 === 3) continue;
    w = next;
    expect(r.update(w).hash, `edit ${i}`).toBe(at.update({ ...w }).hash);
  }
  expect(half).toBeGreaterThan(8);
  // Over open water, no shore near: there, as a district of its own.
  const { height } = ow.terrain, near = (x: number, z: number): boolean => {
    for (let dz = -6; dz <= 6; dz++) for (let dx = -6; dx <= 6; dx++) if ((height[x + dx + (z + dz) * 128] ?? 0) > 0) return true;
    return false;
  };
  let tried = 0;
  for (let z = 10; z < 118 && tried < 3; z += 9)
    for (let x = 10; x < 118 && tried < 3; x += 9) {
      const cell = key(x, 0, z);
      if (near(x, z) || [...w.blocks.keys()].some((c) => Math.abs(keyX(c) - x) < 12 && Math.abs(keyZ(c) - z) < 12)) continue;
      const e = { type: 'placeBlock', cell, kind: 'house', color: 1, from: null } as const;
      if (!canApply(w, ow.terrain, e).ok) continue;
      const next = applyEdit(w, ow.terrain, e), a = r.preview(next), b = at.preview({ ...next }), id = a.structureAt.get(cell)!;
      expect(id).toBe(b.structureAt.get(cell));
      expect(a.structures.get(id)!.hash).toBe(b.structures.get(id)!.hash);
      expect(a.structures.size).toBe(b.structures.size);
      tried++;
    }
  expect(tried).toBeGreaterThan(0);
});

test('(Home 43) a field, many floors at once, held and laid: the same shapes, and the whole world is not walked for it', () => {
  layerEdits(true);
  const r = createDistrictResolver(ow.terrain), at = createDistrictResolver(ow.terrain), { height } = ow.terrain;
  let w: World = ow.world, laid = 0;
  r.update(w);
  for (let i = 0; i < 400 && laid < 6; i++) {
    const x = 8 + ((i * 37) % 108), z = 8 + ((i * 53) % 108), y = height[x + z * 128]!;
    let next = w, n = 0;
    // (Not in the order of their numbers: from the far corner.)
    for (const [dx, dz] of [[2, 1], [0, 0], [1, 1], [2, 0], [0, 1], [1, 0]] as const) {
      const e = { type: 'placeFloor', cell: key(x + dx, y, z + dz), floor: laid % 2 ? 'path' : 'garden' } as const;
      if (y > 0 && !next.floors.has(e.cell) && canApply(next, ow.terrain, e).ok) [next, n] = [applyEdit(next, ow.terrain, e), n + 1];
    }
    if (n < 4) continue;
    const walked = worldsWalked();
    const seen = r.preview(next), done = r.update(next), mine = worldsWalked() - walked;
    expect(mine).toBe(0);
    expect(seen.hash).toBe(done.hash);
    expect(done.hash).toBe(at.update({ ...next }).hash);
    if (laid % 3 === 2) {
      // Taken back, and laid again.
      const back = r.update(w), slow = at.update({ ...w });
      expect(worldsWalked() - walked).toBe(2); // (the slow one, twice)
      shapeParts(back).forEach((x, k) => expect([...x.world.floors]).toEqual([...shapeParts(slow)[k]!.world.floors]));
      r.update(next);
    }
    w = next;
    laid++;
  }
  expect(laid).toBe(6);
});
