// Empire's fly box (design 8.5): with `wide` set the eye keeps to the whole inked sea, not the map; without
// it (Free build) nothing is different.
import { describe, expect, test } from 'vitest';
import { townOf } from '@/life/people/testing';
import { flatTerrain } from '@/scenario';
import { FLIGHT, flightBox, startFlight, stepFlight } from './flight';
import { createSolidMap } from './solid';

const map = (() => {
  const t = townOf(() => undefined, flatTerrain(3));
  return createSolidMap(t.shape, t.dressing);
})();
const run = (f: ReturnType<typeof startFlight>, seconds: number): void => {
  for (let i = 0; i < seconds * 60; i++) stepFlight(map, f, { forward: 1, strafe: 0, rise: 0 }, 1 / 60);
};

describe('the fly box over a wide sea', () => {
  test('without it, the eye stops at the margin of the map as before', () => {
    const f = startFlight(map, [24, 6, 24], 90, 0); // west
    run(f, 20);
    expect(f.eye[0]).toBeCloseTo(flightBox(map).lo[0], 3);
  });
  test('with it, the eye flies on over the sea to the edge of the wide box', () => {
    const f = startFlight(map, [24, 6, 24], 90, 0);
    f.wide = { lo: [-200, 0.5, -200], hi: [248, 40, 248] };
    run(f, 25);
    expect(f.eye[0]).toBeLessThan(-100);
    run(f, 40);
    expect(f.eye[0]).toBeCloseTo(-200, 3);
    expect(FLIGHT.speed).toBeGreaterThan(0);
  });
});
