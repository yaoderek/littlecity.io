// (Sea 40) The ironclad, bow on to a shore in a small cove with W and the helm held, backs off and comes round: never pinned.
import { expect, test } from 'vitest';
import { CRAFT } from '@/empire/lights/tuning';
import { hullOf, stepBoat, turnFrom, type Boat } from './sailing';
import { depthIn, SOLID_TOL } from './solid';

const WIND = { dirX: 1, dirZ: 0, strength: 0.3 } as Parameters<typeof stepBoat>[2];
const hull = hullOf('ironclad');
const cove = (x: number, z: number): boolean => Math.hypot(Math.floor(x) + 0.5, Math.floor(z) + 0.5) > 14;

/** Seconds of W and `steer` held till she has come round a quarter, from the shore her bow meets on `heading` (Infinity: never). */
function roundIn(heading: number, steer: number): number {
  const b = { x: 0, z: 0, heading, speed: 0, throttle: 1 } as Boat;
  const opts = { hull, ...CRAFT.ironclad };
  for (let t = 0; t < 12; t += 1 / 60) stepBoat(b, 0, WIND, cove, 1 / 60, opts);
  let round = 0;
  for (let t = 0; t < 40; t += 1 / 60) {
    const h = b.heading;
    stepBoat(b, steer, WIND, cove, 1 / 60, opts);
    round += turnFrom(h, b.heading);
    expect(depthIn(cove, { x: b.x, z: b.z, heading: b.heading, long: hull[0], beam: hull[1] })).toBeLessThanOrEqual(SOLID_TOL + 1e-6);
    if (Math.abs(round) >= 90) return t;
  }
  return Infinity;
}

test('from any heading, either way over, she is round a quarter within 20 seconds', () => {
  const worst: Record<string, number> = {};
  for (let h = 0; h < 360; h += 15) for (const s of [1, -1]) worst[`${h}/${s}`] = +roundIn(h, s).toFixed(1);
  expect(Object.entries(worst).filter(([, t]) => t > 20)).toEqual([]);
});
