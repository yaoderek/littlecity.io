// The sea that wrecks her (Home 13): one continuous move from the open sea to the strand, on every landing looked at.
import { afterAll, describe, expect, test } from 'vitest';
import { columnIndex, inColumnBounds, setMapSize } from '@/core/grid';
import { generateLanding } from '@/world/big/empire-world';
import { layBeach } from '../beach';
import { OPENING } from './beats';
import { stormCourse } from './course';
import { breakAt, greatAt, runAt, sailAt, surfaceAt, SURGE, swellsAt } from './surge';

afterAll(() => setMapSize(48));

const courseOf = (seed: number) => {
  const g = generateLanding(seed);
  const wreck = layBeach(g.terrain, g.landing, seed).wreck;
  const land = (cx: number, cz: number): boolean => !inColumnBounds(cx, cz) || (g.terrain.height[columnIndex(cx, cz)] ?? 0) > 0;
  return stormCourse(land, wreck);
};

describe('the wave that puts her ashore (Home 13)', () => {
  test.each([1, 7, 12])('seed %i: she never jumps: her place and her speed change smoothly from the open sea to where the wreck lies', (seed) => {
    const c = courseOf(seed);
    const dt = 1 / 120;
    let last = sailAt(c, 0), v0 = 0;
    for (let t = dt; t <= OPENING.length; t += dt) {
      const s = sailAt(c, t), v = (s - last) / dt;
      expect(v, `going back at ${t.toFixed(2)} s`).toBeGreaterThanOrEqual(-1e-6);
      expect(v, `too fast at ${t.toFixed(2)} s`).toBeLessThan(7);
      // No sudden kick: her speed changes by under a column a second in a 120th of a second.
      if (t > 2 * dt) expect(Math.abs(v - v0), `a kick at ${t.toFixed(2)} s`).toBeLessThan(1);
      last = s;
      v0 = v;
    }
    expect(sailAt(c, SURGE.ashore)).toBeCloseTo(c.length, 6);
    expect(sailAt(c, OPENING.length)).toBeCloseTo(c.length, 6);
    expect(sailAt(c, OPENING.strike)).toBeCloseTo(breakAt(c), 6);
  }, 120_000);

  test.each([1, 7, 12])('seed %i: the great wave rises astern, is under her when it carries her, and breaks at the water\'s edge', (seed) => {
    const c = courseOf(seed);
    expect(greatAt(c, SURGE.rise - 0.01).height).toBe(0);
    // Astern of her as it rises, and closing.
    let gap = Infinity;
    for (let t = SURGE.rise + 0.1; t < SURGE.lift; t += 0.1) {
      const g = greatAt(c, t), her = sailAt(c, t);
      expect(g.crest).toBeLessThan(her);
      expect(her - g.crest).toBeLessThanOrEqual(gap + 1e-6);
      gap = her - g.crest;
    }
    // From when it lifts her to the break she is on its face: the water under her is well up.
    for (let t = SURGE.lift + 0.5; t <= SURGE.breaks; t += 0.05) {
      const g = greatAt(c, t), her = sailAt(c, t);
      expect(surfaceAt(c, t, her, 1, g).y, `low at ${t.toFixed(2)} s`).toBeGreaterThan(0.3);
    }
    // Its height never jumps, and it is gone into white water soon after the break.
    for (let t = 0; t < OPENING.length; t += 0.01) expect(Math.abs(greatAt(c, t + 0.01).height - greatAt(c, t).height)).toBeLessThan(0.06);
    expect(greatAt(c, SURGE.breaks + 0.45).height).toBe(0);
    // The white water runs up past where she lies, then back, and is gone.
    expect(runAt(c, SURGE.back).to).toBeGreaterThan(c.length);
    expect(runAt(c, SURGE.gone).left).toBe(0);
    expect(runAt(c, SURGE.breaks - 0.1).left).toBe(0);
  }, 120_000);

  test('the swells overtake her and lift her by a small amount; none once the storm is gone', () => {
    const c = courseOf(7);
    let most = 0;
    for (let t = 0; t < SURGE.rise; t += 0.05) most = Math.max(most, surfaceAt(c, t, sailAt(c, t), 1).y);
    expect(most).toBeGreaterThan(0.1);
    expect(most).toBeLessThan(0.3);
    expect(swellsAt(c, 2, 0)).toEqual([]);
  }, 120_000);
});
