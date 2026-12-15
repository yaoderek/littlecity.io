// The stage at a tower's foot, the part with no drawing in it (./price.ts): how what is laid there counts by eye.
import { describe, expect, test } from 'vitest';
import { FOOT, footLay } from './price';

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
    const per = 10;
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
