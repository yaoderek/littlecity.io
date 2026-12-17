// The stage at a tower's foot, the part with no drawing in it (./price.ts).
import { describe, expect, test } from 'vitest';
import { FOOT, footLay } from './price';

describe("what is laid at a tower's foot", () => {
  /** A spot's place along the stage and across it, from the stage's middle. */
  const onStage = (lay: ReturnType<typeof footLay>, p: { x: number; z: number }) => {
    const fx = Math.sin(lay.stage.yaw), fz = Math.cos(lay.stage.yaw);
    const dx = p.x - lay.stage.x, dz = p.z - lay.stage.z;
    return { along: dx * fz - dz * fx, across: dx * fx + dz * fz };
  };

  test.each([0, 0.9, -2.2, Math.PI])('front %f: the stage stands out from the tower and aside of it, its fire on its end, three lanterns', (front) => {
    const lay = footLay(124.5, 67.5, front);
    expect(lay.stage.wide).toBe(FOOT.wide);
    expect(lay.lanterns).toHaveLength(3);
    expect(Math.abs(onStage(lay, lay.fire).along)).toBeLessThan(lay.stage.wide / 2);
    // The tower's middle is not under the stage.
    expect(Math.abs(onStage(lay, { x: 124.5, z: 67.5 }).across)).toBeGreaterThan(lay.stage.deep / 2);
  });
});
