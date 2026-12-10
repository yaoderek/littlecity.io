import { describe, expect, test } from 'vitest';
import { flagPose, FLAG_ZOOM, hiddenBy } from './flagview';

const cam = { yaw: 0, pitch: 35, zoom: 2.7, target: [0, 1, 0] as const };
const flag = { x: 10.5, z: 10.5, level: 1, top: 1.2 };

describe('mend 11: the view eases to the flag, from where no roof hides it', () => {
  test('a tall house just south of the flag hides it from the south (yaw 0 looks north, the eye to the south)', () => {
    const house = (x: number, z: number) => (x === 10 && z >= 11 && z <= 12 ? 2.5 : 0);
    expect(hiddenBy(flag, 0, 35, house)).toBeGreaterThan(0);
    expect(hiddenBy(flag, 90, 35, house)).toBe(0);
  });

  test('the pose: the flag in the middle, near enough, turned as little as will clear it', () => {
    const house = (x: number, z: number) => (x === 10 && z >= 11 && z <= 13 ? 2.5 : 0);
    const p = flagPose(cam, flag, house);
    expect(p.target).toEqual([10.5, 1, 10.5]);
    expect(p.zoom).toBe(FLAG_ZOOM.least);
    expect(Math.abs(p.yaw)).toBeGreaterThan(0);
    expect(Math.abs(p.yaw)).toBeLessThanOrEqual(45);
    expect(hiddenBy(flag, p.yaw, 35, house)).toBe(0);
    // Nothing in the way: not turned at all.
    expect(flagPose(cam, flag, () => 0).yaw).toBe(0);
  });
});
