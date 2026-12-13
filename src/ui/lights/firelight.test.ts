// The doors' light on the page (./firelight.ts, Home 05d): made to the fire's own falloff and colours.
import { describe, expect, test } from 'vitest';
import { DOOR_AMBER, doorFall, doorLift, doorOvals } from './firelight';

describe('one look for firelight', () => {
  test('the falloff is the fire’s: full at the door, none and level at the reach, never rising on the way out', () => {
    expect(doorFall(0)).toBe(1);
    expect(doorFall(1)).toBe(0);
    expect(doorFall(0.97)).toBeLessThan(0.01);
    for (let i = 1; i <= 20; i++) expect(doorFall(i / 20)).toBeLessThanOrEqual(doorFall((i - 1) / 20));
  });
  test('amber by the door (red most, the night’s blue taken down), rose where it gives out, nothing at the edge', () => {
    expect([doorLift(0, 0), doorLift(0, 1), doorLift(0, 2)]).toEqual([...DOOR_AMBER]);
    expect(doorLift(0, 2)).toBeLessThan(1);
    // Far out the blue is no longer taken down and the green lifts least: rose, not yellow.
    expect(doorLift(0.8, 2)).toBeGreaterThan(0.999);
    expect(doorLift(0.8, 0)).toBeGreaterThan(doorLift(0.8, 1));
    for (const c of [0, 1, 2] as const) expect(doorLift(1, c)).toBe(1);
  });
  test('the two ovals end in no change: white to multiply by, black to dodge by', () => {
    const o = doorOvals();
    expect(o.warm.endsWith('rgb(255, 255, 255) 100%)')).toBe(true);
    expect(o.light.endsWith('rgb(0, 0, 0) 100%)')).toBe(true);
  });
});
