// Empire's fly box (design 8.5): with `wide` set the eye keeps to the whole inked sea, not the map; without
// it (Free build) nothing is different.
import { describe, expect, test } from 'vitest';
import { townOf } from '@/life/people/testing';
import { flatTerrain } from '@/scenario';
import { changeSpeed, FLIGHT, flightBox, startFlight, stepFlight, surveyed, SURVEY } from './flight';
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

describe('the survey (survey=1)', () => {
  test('the whole chart up to the survey ceiling, and the survey speeds on the wheel', () => {
    const f = surveyed(startFlight(map, [24, 6, 24], 90, 0, SURVEY.scale));
    expect(f.wide!.hi[1]).toBe(SURVEY.ceiling);
    for (let i = 0; i < 40; i++) changeSpeed(f, 1);
    expect(f.scale).toBe(SURVEY.range[1]);
    const up = surveyed(startFlight(map, [24, 6, 24], 0, 0, 1));
    for (let i = 0; i < 120 * 60; i++) stepFlight(map, up, { forward: 0, strafe: 0, rise: 1 }, 1 / 60);
    expect(up.eye[1]).toBeCloseTo(SURVEY.ceiling, 3);
  });
});
