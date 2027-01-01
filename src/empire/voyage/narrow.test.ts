// A great ship in narrow water (Fighting 57): a canal about as wide as she is long held her for good, whatever keys were held.
import { expect, test } from 'vitest';
import { hullOf, stepBoat, turnFrom, type Boat, type Solid } from './sailing';

const HULL = hullOf('ironclad'), DT = 1 / 30;
/** A canal running north and south, `wide` columns of water from x = 0. */
const canal = (wide: number): Solid => (x) => x < 0 || x >= wide;
function held(boat: Boat, solid: Solid, steer: number, throttle: number, seconds: number, stop?: () => boolean): number {
  boat.throttle = throttle;
  for (let t = 0; t < seconds; t += DT) {
    stepBoat(boat, steer, { dirX: 1, dirZ: 0, strength: 0 }, solid, DT, { top: 2.2, turn: 25, hull: HULL, momentum: true });
    if (stop?.()) return t;
  }
  return Infinity;
}
const at = (x: number, z: number, heading: number): Boat => ({ x, z, heading, speed: 0, throttle: 0 });

test('with W and a turn held she comes round in a canal no wider than she is long', () => {
  for (const steer of [1, -1]) {
    const b = at(5.5, 0, 0);
    expect(held(b, canal(11), steer, 1, 40, () => Math.abs(turnFrom(b.heading, 180)) < 20)).toBeLessThan(40);
  }
});

test('wedged askew in a narrower one, W or S alone brings her straight and away', () => {
  for (const throttle of [1, -1]) {
    const b = at(4, 0, 0), canal8 = canal(8);
    held(b, canal8, 1, 1, 6);
    const z = b.z;
    expect(held(b, canal8, 0, throttle, 15, () => Math.abs(b.z - z) > 6)).toBeLessThan(15);
  }
});

test('pinched between two rocks, bow and stern, she gets out, whatever is held', () => {
  const half = HULL[0] / 2, rocks: Solid = (x, z) => x > 0 && x < 6 && Math.abs(z) > Math.ceil(half);
  for (const steer of [1, 0, -1]) for (const throttle of [1, -1]) {
    // (Across the gap's corner: her bow past one rock's, her stern past the other's.)
    const b = at(0.2, 0, 20);
    expect(held(b, rocks, steer, throttle, 15, () => Math.abs(b.x) > 3 || Math.abs(b.z) > 4), `${steer} ${throttle}`).toBeLessThan(15);
  }
});
