// Her run (2026-12-15, Derek: "your speed should gradually accelerate (have concepts of momentum) that you can accel to
// in open water when going in one direction for a bit"): ./sailing.ts MOMENTUM.
import { describe, expect, test } from 'vitest';
import { HELM, MOMENTUM, stepBoat, type Boat, type SeaWind, type Solid } from './sailing';

const CALM: SeaWind = { dirX: 0, dirZ: 1, strength: 0 };
const OPEN: Solid = () => false;
const boat = (): Boat => ({ x: 500, z: 500, heading: 0, speed: 0, throttle: 1 });
const sail = (b: Boat, seconds: number, steer = 0, solid = OPEN, momentum = true): void => {
  for (let t = 0; t < seconds; t += 0.1) stepBoat(b, steer, CALM, solid, 0.1, { momentum });
};

describe('her run on a straight course in open water', () => {
  test('W held on a straight course, she reaches her top speed, then keeps gathering way to MOMENTUM.gain more over MOMENTUM.build seconds', () => {
    const b = boat();
    sail(b, 2);
    const early = b.speed;
    expect(early).toBeLessThan(HELM.top * 1.15);
    sail(b, MOMENTUM.build + 2);
    expect(b.run).toBeCloseTo(1, 5);
    expect(b.speed).toBeGreaterThan(HELM.top * (1 + MOMENTUM.gain) * 0.97);
    expect(b.speed).toBeLessThanOrEqual(HELM.top * (1 + MOMENTUM.gain) + 1e-6);
  });

  test('without it (every other ship) she keeps to her top speed', () => {
    const b = boat();
    sail(b, 12, 0, OPEN, false);
    expect(b.speed).toBeCloseTo(HELM.top, 3);
    expect(b.run ?? 0).toBe(0);
  });

  test('a hard turn bleeds the run off; W let go too', () => {
    const b = boat();
    sail(b, 10);
    sail(b, 1, 1);
    expect(b.run!).toBeLessThan(0.4);
    const c = boat();
    sail(c, 10);
    c.throttle = 0;
    sail(c, 1);
    expect(c.run!).toBeLessThan(0.6);
    expect(c.run!).toBeGreaterThan(0.4);
  });

  test('land ahead bleeds the run off before she comes to it, and her hull never touches it', () => {
    // A shore 40 columns ahead of her (she sails toward −z); W held, the slide turns her along it in the end.
    const shore: Solid = (_x, z) => z < 460;
    const b = boat();
    let most = 0, nearest = Infinity, atShore = NaN;
    for (let t = 0; t < 14; t += 0.1) {
      stepBoat(b, 0, CALM, shore, 0.1, { momentum: true });
      most = Math.max(most, b.run ?? 0);
      nearest = Math.min(nearest, b.z - 460);
      if (Number.isNaN(atShore) && b.z < 461 + 3.1 / 2 + 1) atShore = b.run ?? 0;
    }
    expect(most).toBeGreaterThan(0.5);
    expect(atShore).toBe(0);
    expect(nearest).toBeGreaterThan(3.1 / 2);
  });
});
