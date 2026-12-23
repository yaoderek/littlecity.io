// Platform 14d: with a focus that asks for it (lazyShapes), the game's resolver works out at the start only the
// shapes of the districts near her and those kept (the player's own); the far ones follow over the next polls,
// the nearest first, a rule at a time within the slice, each poll handing on a shape of the same world. Once all
// are in, the shape is the one worked out in one go (the same hash: the same districts, in the same order). A
// resolver that lends (the ready scenes' Stage) works everything out at once, as before.
import { afterEach, describe, expect, test } from 'vitest';
import { keyX, keyZ, setMapSize } from '@/core/grid';
import { generateOneWorld } from '@/townmaker/oneworld';
import { createDistrictResolver, districtsOf, districtsShaped, setDressFocus, SHAPE_NEAR, worldsWalked } from './districts';
import { shapeParts } from './parts';
import { layerEdits } from '@/world/over';
import { applyEdit } from '@/world/world';
import { randomEdit } from '@/scenario/edits';

afterEach(() => {
  setDressFocus(null);
  setMapSize(48);
});

const gap = (b: readonly number[], p: { x: number; z: number }): number => Math.hypot(Math.max(b[0]! - p.x, 0, p.x - b[2]!), Math.max(b[1]! - p.z, 0, p.z - b[3]!));

describe('far districts worked out after the start', () => {
  test('the start works out only those near her and the kept; the polls bring the rest; the end is the same shape', () => {
    setMapSize(512);
    const ow = generateOneWorld(3, 512);
    const list = districtsOf(ow.world, ow.terrain).list;
    const at = { x: 40, z: 40 };
    const far = list.filter((d) => gap(d.box, at) > SHAPE_NEAR);
    expect(far.length).toBeGreaterThan(1);
    const kept = far[far.length - 1]!;

    setDressFocus(null);
    const whole = createDistrictResolver(ow.terrain).update(ow.world);

    let clock = 0;
    setDressFocus({ at: () => at, keep: (_w, box) => box === kept.box, keepVersion: () => 1, lazyShapes: true, slice: { ms: 40, now: () => clock++ } });
    const r = createDistrictResolver(ow.terrain);
    const before = districtsShaped();
    const first = r.update(ow.world);
    const atStart = districtsShaped() - before;
    expect(atStart).toBe(list.length - far.length + 1);
    expect(first.structures.size).toBeLessThan(whole.structures.size);
    process.stderr.write(`shapes at the start: ${atStart} of ${list.length}; structures ${first.structures.size} of ${whole.structures.size}\n`);

    expect(r.poll()).not.toBeNull(); // the first dressing, as before
    let handed = 0;
    for (let i = 0; i < 5000 && districtsShaped() - before < list.length; i++) {
      const got = r.poll();
      if (!got) continue;
      handed++;
      expect(got.shape.world).toBe(ow.world);
      expect(r.shape).toBe(got.shape);
    }
    // The last of them is handed on too.
    for (let i = 0; i < 50 && r.shape!.hash !== whole.hash; i++) if (r.poll()) handed++;
    expect(districtsShaped() - before).toBe(list.length);
    expect(handed).toBeGreaterThan(0);
    expect(r.shape!.hash).toBe(whole.hash);
    expect(r.shape!.structures.size).toBe(whole.structures.size);
    for (const [id, s] of whole.structures) expect(r.shape!.structures.get(id)?.hash).toBe(s.hash);
    // Nothing left: the polls go quiet.
    expect(r.poll()).toBeNull();
  }, 120_000);

  test('(Lighthouses 10) a place about to be shown comes first, and is handed on at once, far off as it is', () => {
    setMapSize(512);
    const ow = generateOneWorld(3, 512);
    const at = { x: 40, z: 40 };
    const far = districtsOf(ow.world, ow.terrain).list.filter((d) => gap(d.box, at) > SHAPE_NEAR).sort((a, b) => gap(b.box, at) - gap(a.box, at));
    const last = far[0]!, soon = { x: (last.box[0] + last.box[2]) / 2, z: (last.box[1] + last.box[3]) / 2 };
    const inBox = (s: { cells: readonly number[] }): boolean => s.cells.some((c) => keyX(c) >= last.box[0] && keyX(c) < last.box[2] && keyZ(c) >= last.box[1] && keyZ(c) < last.box[3]);
    let clock = 0, shown = false;
    setDressFocus({ at: () => at, soon: () => (shown ? soon : null), lazyShapes: true, slice: { ms: 40, now: () => clock++ } });
    const r = createDistrictResolver(ow.terrain);
    const start = r.update(ow.world);
    r.poll();
    expect([...start.structures.values()].some(inBox)).toBe(false);
    shown = true;
    let got = null;
    for (let i = 0; i < 5000 && !got; i++) got = r.poll();
    expect([...got!.shape.structures.values()].some(inBox)).toBe(true);
  }, 120_000);

  test('a change near her mid-way keeps the far work going, and the end is the whole shape of the new world', () => {
    setMapSize(512);
    const ow = generateOneWorld(3, 512);
    const at = { x: 40, z: 40 };
    let clock = 0;
    setDressFocus({ at: () => at, lazyShapes: true, slice: { ms: 20, now: () => clock++ } });
    const r = createDistrictResolver(ow.terrain);
    r.update(ow.world);
    r.poll();
    for (let i = 0; i < 30; i++) r.poll();
    // A world with one piece less, somewhere near her (the first district's first block).
    const near = districtsOf(ow.world, ow.terrain).list.find((d) => gap(d.box, at) <= SHAPE_NEAR)!;
    const [x0, z0, x1, z1] = near.box;
    const blocks = new Map(ow.world.blocks);
    for (const c of blocks.keys()) {
      const x = keyX(c), z = keyZ(c);
      if (x >= x0 && x < x1 && z >= z0 && z < z1) {
        blocks.delete(c);
        break;
      }
    }
    const next = { ...ow.world, blocks };
    r.update(next);
    for (let i = 0; i < 5000; i++) r.poll();
    setDressFocus(null);
    const whole = createDistrictResolver(ow.terrain).update(next);
    expect(r.shape!.world).toBe(next);
    expect(r.shape!.hash).toBe(whole.hash);
  }, 120_000);

  test('a preview while some are worked out and not yet handed on looks at its own district only, and shows the same', () => {
    setMapSize(512);
    const ow = generateOneWorld(3, 512);
    const at = { x: 40, z: 40 };
    let clock = 0;
    setDressFocus({ at: () => at, lazyShapes: true, slice: { ms: 20, now: () => clock++ } });
    layerEdits(true);
    const r = createDistrictResolver(ow.terrain);
    r.update(ow.world);
    r.poll();
    let looked = 0, held = 0;
    for (let i = 0; i < 400; i++) {
      const shaped = districtsShaped(), was = r.shape;
      r.poll();
      // (One more is done, and the shape is as it was: it waits to be handed on.)
      if (districtsShaped() === shaped || r.shape !== was) continue;
      held++;
      // (An edit where she is.)
      let e: ReturnType<typeof randomEdit> = null;
      for (let k = 0; k < 60 && !e; k++) {
        const x = randomEdit(ow.world, ow.terrain, 5, i * 60 + k);
        if (x && 'cell' in x && Math.hypot(keyX(x.cell) - at.x, keyZ(x.cell) - at.z) < 150) e = x;
      }
      if (!e) continue;
      const next = applyEdit(ow.world, ow.terrain, e), before = worldsWalked();
      const ghost = r.preview(next);
      if (worldsWalked() === before) looked++;
      // (A copy was made by no edit: the whole world is gone through for it.)
      const walked = worldsWalked();
      // (One held over open water is a district of its own, the last of them the quick way: told by their own hashes.)
      const hashes = (s: typeof ghost): number[] => shapeParts(s).map((p) => p.hash).sort((a, b) => a - b);
      expect(hashes(ghost), `${e.type} ${i}`).toEqual(hashes(r.preview({ ...next })));
      expect(worldsWalked()).toBeGreaterThan(walked);
    }
    layerEdits(false);
    expect(held).toBeGreaterThan(2);
    expect(looked).toBeGreaterThan(2);
  }, 60_000);

  test('far districts lent worked out (a ready scene) wait too, and come in with the first polls at no cost', () => {
    setMapSize(512);
    const ow = generateOneWorld(3, 512);
    const list = districtsOf(ow.world, ow.terrain).list;
    const at = { x: 40, z: 40 };
    setDressFocus(null);
    const stage = createDistrictResolver(ow.terrain, {}, true);
    const whole = stage.update(ow.world);
    stage.poll();
    let clock = 0;
    setDressFocus({ at: () => at, lazyShapes: true, slice: { ms: 40, now: () => clock++ } });
    const before = districtsShaped();
    const r = createDistrictResolver(ow.terrain);
    const first = r.update(ow.world);
    expect(districtsShaped()).toBe(before);
    expect(first.structures.size).toBeLessThan(whole.structures.size);
    expect(list.some((d) => gap(d.box, at) > SHAPE_NEAR)).toBe(true);
    for (let i = 0; i < 200 && r.shape!.hash !== whole.hash; i++) r.poll();
    expect(districtsShaped()).toBe(before);
    expect(r.shape!.hash).toBe(whole.hash);
  }, 60_000);

  test('a resolver that lends (the Stage) works every district out at once', () => {
    setMapSize(512);
    const ow = generateOneWorld(3, 512);
    const list = districtsOf(ow.world, ow.terrain).list;
    setDressFocus({ at: () => ({ x: 40, z: 40 }), lazyShapes: true });
    const before = districtsShaped();
    createDistrictResolver(ow.terrain, {}, true).update(ow.world);
    expect(districtsShaped() - before).toBe(list.length);
  }, 60_000);
});
