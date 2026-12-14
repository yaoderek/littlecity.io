// The price seen, the part with no drawing in it (./price.ts): what stands on the pier and what one click loads,
// and how what is carried up is laid at a tower's foot so that it counts by eye.
import { describe, expect, test } from 'vitest';
import type { Empire } from '@/empire/lights-api';
import { CARGO } from '@/empire/lights/lighthouses/tuning';
import { FOOT, footLay, pierLoads, pierSpot } from './price';

type Owed = Partial<Record<'oil' | 'blocks', number>>;
const rules = (owed: Record<string, Owed>, aboard = { oil: 0, blocks: 0 }, next: string | null = 'beacon-2', far: string | null = null) =>
  ({
    nextLighthouse: () => (next ? { id: next } : null),
    farLighthouse: () => (far ? { id: far } : null),
    owed: (id: string) => owed[id] ?? null,
    aboard: () => ({ ...aboard, craft: 'first' }),
  }) as unknown as Pick<Empire, 'nextLighthouse' | 'farLighthouse' | 'owed' | 'aboard'>;

describe('what stands on the pier', () => {
  test('nothing owed, nothing on the pier', () => {
    expect(pierLoads(rules({}))).toEqual([]);
    expect(pierLoads(rules({ 'beacon-2': {} }))).toEqual([]);
    expect(pierLoads(rules({}, { oil: 0, blocks: 0 }, null))).toEqual([]);
  });

  test('two casks still owed: one boatload of two at 50 gold a cask; aboard already, the pier is bare', () => {
    expect(pierLoads(rules({ 'beacon-2': { oil: 2 } }))).toEqual([{ what: 'oil', left: 2, n: 2, gold: 2 * CARGO.oil.gold }]);
    expect(pierLoads(rules({ 'beacon-2': { oil: 2 } }, { oil: 2, blocks: 0 }))).toEqual([]);
  });

  test('more owed than a boatload: the first boat takes her fill and no more; blocks cost no gold', () => {
    const [oil, blocks] = pierLoads(rules({ 'beacon-3': { oil: 6, blocks: 30 } }, { oil: 0, blocks: 0 }, 'beacon-3'));
    expect(oil).toEqual({ what: 'oil', left: 6, n: CARGO.oil.trip.first, gold: CARGO.oil.trip.first * CARGO.oil.gold });
    expect(blocks).toEqual({ what: 'blocks', left: 30, n: CARGO.blocks.trip.first, gold: 0 });
    // Her fill aboard and more still wanted: the casks stay on the pier, and the next click loads none.
    expect(pierLoads(rules({ 'beacon-3': { oil: 6 } }, { oil: CARGO.oil.trip.first, blocks: 0 }, 'beacon-3'))[0]).toMatchObject({ left: 6 - CARGO.oil.trip.first, n: 0 });
  });

  test('the next one and the far one are both fetched for, each counted once', () => {
    expect(pierLoads(rules({ 'beacon-4': { oil: 1 }, 'beacon-5': { oil: 1 } }, { oil: 0, blocks: 0 }, 'beacon-4', 'beacon-5'))[0]).toMatchObject({ left: 2, n: 2 });
    expect(pierLoads(rules({ 'beacon-4': { oil: 1 } }, { oil: 0, blocks: 0 }, 'beacon-4', 'beacon-4'))[0]).toMatchObject({ left: 1, n: 1 });
  });

  test('alone a thing stands in the pier\'s middle; the two stand side by side across it', () => {
    const pier = { x: 10.5, z: 20.5, seaward: { x: 1, z: 0 } };
    expect(pierSpot(pier, 'oil', false)).toEqual({ x: 10.62, z: 20.5 });
    const a = pierSpot(pier, 'oil', true), b = pierSpot(pier, 'blocks', true);
    expect(a.x).toBeCloseTo(b.x);
    expect(Math.abs(a.z - b.z)).toBeCloseTo(0.5);
  });

  test('with a quay inshore of the berths, the load stands on the quay (Sea 16j)', () => {
    const pier = { x: 10.5, z: 20.5, seaward: { x: 1, z: 0 }, quay: { x: 7.5, z: 22.5 } };
    expect(pierSpot(pier, 'oil', false)).toEqual({ x: 7.5, z: 22.5 });
    const a = pierSpot(pier, 'oil', true), b = pierSpot(pier, 'blocks', true);
    expect(a.x).toBeCloseTo(b.x);
    expect(Math.abs(a.z - b.z)).toBeCloseTo(0.5);
  });
});

describe("what is laid at a tower's foot", () => {
  const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
  /** A spot's place along the stage and across it, from the stage's middle. */
  const onStage = (lay: ReturnType<typeof footLay>, p: { x: number; z: number }) => {
    const fx = Math.sin(lay.stage.yaw), fz = Math.cos(lay.stage.yaw);
    const dx = p.x - lay.stage.x, dz = p.z - lay.stage.z;
    return { along: dx * fz - dz * fx, across: dx * fx + dz * fz };
  };

  test.each([0, 0.9, -2.2, Math.PI])('front %f: each cask has its own place on the stage, a cask apart, so two are two and four are four', (front) => {
    for (const oil of [1, 2, 4, 6]) {
      const lay = footLay(124.5, 67.5, front, { oil });
      expect(lay.casks).toHaveLength(oil);
      for (let i = 1; i < oil; i++) expect(dist(lay.casks[i]!, lay.casks[i - 1]!)).toBeCloseTo(FOOT.gap);
      for (const c of lay.casks) {
        const at = onStage(lay, c);
        expect(Math.abs(at.along)).toBeLessThan(lay.stage.wide / 2 - 0.2);
        expect(Math.abs(at.across)).toBeLessThan(lay.stage.deep / 2 - 0.2);
      }
      // The watch fire stands clear of the last cask, on the stage's end.
      for (const c of lay.casks) expect(dist(c, lay.fire)).toBeGreaterThan(0.8);
      expect(Math.abs(onStage(lay, lay.fire).along)).toBeLessThan(lay.stage.wide / 2);
    }
  });

  test('blocks stand in courses, one to a boatload, one on another; nothing given, the stage stands bare with its lanterns and fire', () => {
    const per = CARGO.blocks.trip.first;
    expect(footLay(0.5, 0.5, 0, {}).courses).toEqual([]);
    expect(footLay(0.5, 0.5, 0, { blocks: per }).courses.map((c) => c.up)).toEqual([0]);
    expect(footLay(0.5, 0.5, 0, { blocks: per * 2 + 1 }).courses.map((c) => c.up)).toEqual([0, 1, 2]);
    const bare = footLay(0.5, 0.5, 0, {});
    expect(bare.casks).toEqual([]);
    expect(bare.lanterns).toHaveLength(3);
    expect(bare.stage.wide).toBe(FOOT.wide);
  });

  test('casks and courses together: the stage grows to hold them, and no cask stands in the courses', () => {
    const lay = footLay(0.5, 0.5, 1.2, { oil: 4, blocks: 20 });
    expect(lay.stage.wide).toBeGreaterThan(FOOT.wide);
    for (const c of lay.casks) expect(dist(c, lay.courses[0]!)).toBeGreaterThan(1);
    // The stage stands out from the tower and aside of it: the tower's middle is not under it.
    const tower = onStage(lay, { x: 0.5, z: 0.5 });
    expect(Math.abs(tower.across)).toBeGreaterThan(lay.stage.deep / 2);
  });

  test('more than six casks stand in a second row behind the first', () => {
    const lay = footLay(0.5, 0.5, 0, { oil: 8 });
    expect(lay.casks).toHaveLength(8);
    expect(onStage(lay, lay.casks[6]!).across).toBeLessThan(onStage(lay, lay.casks[0]!).across);
    expect(dist(lay.casks[6]!, lay.casks[0]!)).toBeGreaterThan(0.4);
  });
});
