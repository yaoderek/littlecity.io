import { describe, expect, test } from 'vitest';
import { FAR_LIGHT, farLightAt, farLightStrength, mistPoint, nearestBeacon, sparSpots, tidePoint } from './night';

// Land west of x = 20 (the sea to the east).
const land = (x: number) => x < 20;

describe('the first night at the landing (proposal 5)', () => {
  test('five spars lie on dry sand round the wreck, apart, none on the fire', () => {
    const spots = sparSpots({ x: 17, z: 10, yaw: 0 }, { x: 12, z: 10 }, (x) => land(x));
    expect(spots).toHaveLength(5);
    for (const p of spots) {
      expect(land(p.x)).toBe(true);
      expect(Math.hypot(p.x - 12, p.z - 10)).toBeGreaterThan(1.4);
    }
    for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) expect(Math.hypot(spots[i]!.x - spots[j]!.x, spots[i]!.z - spots[j]!.z)).toBeGreaterThanOrEqual(0.8);
  });

  test('the tide line: dry land with the sea just past it, near the edge of the light, on the side asked', () => {
    const p = tidePoint({ x: 12, z: 10 }, 10, Math.PI / 2, (x) => land(x))!;
    expect(land(p.at.x)).toBe(true);
    expect(p.at.x).toBeGreaterThan(18);
    expect(land(p.sea.x)).toBe(false);
    // No shore within the light: none.
    expect(tidePoint({ x: 0, z: 10 }, 10, 0, () => true)).toBeNull();
  });

  test('a survivor comes in from out in the mist, over land all the way', () => {
    const p = mistPoint({ x: 10, z: 10 }, 8, Math.PI / 2, (x) => land(x) && x > -10)!;
    expect(Math.hypot(p.x - 10, p.z - 10)).toBeCloseTo(10.5);
    expect(land(p.x)).toBe(true);
  });

  test('the far light answers toward the beacon, past the edge of the light, and goes out after five seconds', () => {
    const beacon = nearestBeacon([{ kind: 'wreck', x: 0, z: 0 }, { kind: 'beacon', x: 60, z: 10 }, { kind: 'beacon', x: 100, z: 10 }], { x: 10, z: 10 })!;
    expect(beacon).toEqual({ x: 60, z: 10 });
    const at = farLightAt({ x: 10, z: 10 }, beacon, 10);
    expect(at.z).toBeCloseTo(10);
    expect(at.x).toBeCloseTo(26);
    expect(farLightStrength(0)).toBe(0);
    expect(farLightStrength(FAR_LIGHT / 2)).toBe(1);
    expect(farLightStrength(FAR_LIGHT)).toBe(0);
    // It comes and goes smoothly (no step bigger than a frame's worth).
    let was = 0;
    for (let t = 0; t <= FAR_LIGHT; t += 1 / 60) {
      const k = farLightStrength(t);
      expect(Math.abs(k - was)).toBeLessThan(0.05);
      was = k;
    }
  });
});
