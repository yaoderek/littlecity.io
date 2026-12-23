// Platform 33: districts worked out off the page's thread come out as the page would make them. A stand-in for the
// worker runs the same jobs here, everything copied on the way in and out as a message is.
import { afterEach, describe, expect, test } from 'vitest';
import { key, keyX, keyZ, setMapSize, SIZE_X } from '@/core/grid';
import { applyEdit, canApply } from '@/world/world';
import { generateOneWorld } from '@/townmaker/oneworld';
import { cutResult, ResultInPieces, type DistrictPiece } from './district-pieces';
import { districtJob, runDistrict, type DistrictResult, type DistrictWorker } from './district-work';
import { createDistrictResolver, districtsOf, setDressFocus, SHAPE_NEAR, type DressFocus } from './districts';
import { joinables } from './joined';
import type { DressingPlan, ShapePlan } from './plan';

afterEach(() => {
  setDressFocus(null);
  setMapSize(48);
});

/** Answers a job `late` takes after it was posted, or spoils its answers. */
function standIn(late = 0, spoil?: (r: DistrictResult) => DistrictResult): DistrictWorker & { ran: number; why: string } {
  const jobs: { r: ResultInPieces; pieces: DistrictPiece[]; wait: number }[] = [];
  const w = {
    ran: 0,
    why: '',
    get broken() {
      return w.why !== '';
    },
    free: () => 2 - jobs.length,
    post(...[id, dress, d, opts]: Parameters<DistrictWorker['post']>) {
      w.ran++;
      const r = structuredClone(runDistrict(structuredClone(districtJob(id, dress, SIZE_X, d, opts))));
      const { head, pieces } = structuredClone(cutResult(spoil ? spoil(r) : r));
      jobs.push({ r: new ResultInPieces(head), pieces, wait: late });
    },
    // (A piece a poll.)
    take(wanted: (id: number) => boolean) {
      const j = jobs[0];
      if (!j || j.wait-- > 0) return null;
      if (!wanted(j.r.head.id)) return jobs.shift(), null;
      j.r.add(j.pieces.shift()!);
      return j.r.whole ? jobs.shift()!.r.result() : null;
    },
    giveUp(why: string) {
      w.why = why;
    },
  };
  return w;
}

const things = (d: DressingPlan) => ({ props: d.props, actors: d.actors, sockets: d.sockets, claims: d.claims, nav: d.nav, hash: d.hash });
const pieces = (s: ShapePlan) => ({ hash: s.hash, structures: [...s.structures.values()], features: s.features, sockets: s.sockets, supports: s.supports, roles: s.roles, tags: s.tags, kinds: s.kinds });

/** Plays a world until its polls go quiet: what is shown at the end, and what each poll gave. */
function settle(r: ReturnType<typeof createDistrictResolver>, frame: () => void = () => {}): { shape: ShapePlan; dressing: DressingPlan } {
  let last: { shape: ShapePlan; dressing: DressingPlan } | null = null;
  for (let i = 0, quiet = 0; quiet < 60 && i < 20000; i++) {
    frame();
    const got = r.poll();
    if (got) last = got;
    quiet = got ? 0 : quiet + 1;
  }
  return last!;
}

describe('districts worked out by a worker', () => {
  test('far shapes, near dressings and an edit come out as the page makes them', () => {
    setMapSize(512);
    const ow = generateOneWorld(3, 512);
    const from = { x: 40, z: 40 };
    // She goes from there to the piece furthest off.
    const gap = (c: number, p: { x: number; z: number }) => Math.hypot(keyX(c) - p.x, keyZ(c) - p.z);
    const far = [...ow.world.blocks.keys()].reduce((a, c) => (gap(c, from) > gap(a, from) ? c : a));
    const to = { x: keyX(far), z: keyZ(far) };
    let clock = 0;
    // (A poll is a frame: what the worker did is handed on by the clock, HAND_ON_EVERY.)
    const frame = (): void => void (clock += 17);
    const run = (worker: DistrictWorker | null) => {
      let at = from;
      const focus: DressFocus = { at: () => at, lazyShapes: true, slice: { ms: 40, now: () => clock++ }, ...(worker ? { worker: () => worker } : {}) };
      setDressFocus(focus);
      const r = createDistrictResolver(ow.terrain);
      r.update(ow.world);
      const first = settle(r, frame);
      at = to;
      const near = settle(r, frame);
      // A house on open land there: its district's shape at once, its dressing when it comes.
      let world = ow.world;
      for (let i = 0; world === ow.world && i < ow.terrain.height.length; i++) {
        const h = ow.terrain.height[i]!, e = { type: 'placeBlock', cell: key(i % 512, h, Math.floor(i / 512)), kind: 'house', color: 'auto', from: null } as const;
        if (h > 0 && gap(e.cell, to) < 40 && canApply(world, ow.terrain, e).ok) world = applyEdit(world, ow.terrain, e);
      }
      expect(world).not.toBe(ow.world);
      const shape = r.update(world);
      expect(shape.world).toBe(world);
      const at0 = r.poll();
      const edited = settle(r, frame) ?? at0;
      return { first, near, edited: edited ?? at0!, waited: at0 === null };
    };
    const page = run(null);
    const helper = standIn(3);
    const off = run(helper);
    expect(helper.why).toBe('');
    expect(helper.ran).toBeGreaterThan(3);
    expect(page.waited).toBe(false);
    expect(off.waited).toBe(true);
    for (const k of ['first', 'near', 'edited'] as const) {
      expect(pieces(off[k].shape), `${k}: shape`).toEqual(pieces(page[k].shape));
      expect(things(off[k].dressing), `${k}: dressing`).toEqual(things(page[k].dressing));
    }
    // What the page asks of the whole world is the same too.
    for (const f of joinables()) expect(off.edited.shape.facts.get(f), f.factName).toEqual(page.edited.shape.facts.get(f));
  }, 120_000);

  test('a place about to be shown is asked of the worker first, and handed on at once, far off as it is', () => {
    setMapSize(512);
    const ow = generateOneWorld(3, 512);
    const at = { x: 40, z: 40 };
    const gap = (box: readonly number[], p: { x: number; z: number }) => Math.hypot(Math.max(box[0]! - p.x, 0, p.x - box[2]!), Math.max(box[1]! - p.z, 0, p.z - box[3]!));
    const box = districtsOf(ow.world, ow.terrain).list.map((d) => d.box).reduce((a, b) => (gap(b, at) > gap(a, at) ? b : a));
    expect(gap(box, at)).toBeGreaterThan(SHAPE_NEAR);
    const there = { x: (box[0] + box[2]) / 2, z: (box[1] + box[3]) / 2 };
    const inBox = (s: { cells: readonly number[] }): boolean => s.cells.some((c) => keyX(c) >= box[0] && keyX(c) < box[2] && keyZ(c) >= box[1] && keyZ(c) < box[3]);
    /** How many jobs the worker had when that place was in the shape. */
    const asked = (soon: boolean): number => {
      const helper = standIn();
      let clock = 0;
      setDressFocus({ at: () => at, soon: () => (soon ? there : null), lazyShapes: true, slice: { ms: 40, now: () => clock }, worker: () => helper });
      const r = createDistrictResolver(ow.terrain);
      expect([...r.update(ow.world).structures.values()].some(inBox)).toBe(false);
      for (let i = 0; i < 20000; i++, clock += 17) if ([...(r.poll()?.shape.structures.values() ?? [])].some(inBox)) return helper.ran;
      return Infinity;
    };
    expect(asked(true)).toBeLessThan(asked(false));
  }, 120_000);

  test('a worker that gives another shape, or none, is not asked again: the page does it', () => {
    setMapSize(256);
    const ow = generateOneWorld(3, 256);
    setDressFocus(null);
    const whole = createDistrictResolver(ow.terrain);
    whole.update(ow.world);
    const want = settle(whole);
    let at = { x: 0, z: 0 };
    const wrong = standIn(0, (r) => ({ ...r, hash: r.hash + 1 }));
    let clock = 0;
    setDressFocus({ at: () => at, slice: { ms: 40, now: () => clock++ }, dressNear: 60, worker: () => wrong });
    const r = createDistrictResolver(ow.terrain);
    r.update(ow.world);
    settle(r);
    at = { x: 128, z: 128 };
    setDressFocus({ at: () => at, slice: { ms: 40, now: () => clock++ }, dressNear: 1000, worker: () => wrong });
    const got = settle(r);
    expect(wrong.why).toContain('another shape');
    expect(things(got.dressing)).toEqual(things(want.dressing));
  }, 60_000);
});
