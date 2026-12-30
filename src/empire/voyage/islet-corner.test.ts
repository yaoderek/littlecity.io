// (Fighting 56) W alone, a great ship's bow on one corner of an islet: she slides off it, wherever along her bow it lies.
import { expect, test } from 'vitest';
import { CRAFT } from '@/empire/lights/tuning';
import { hullOf, stepBoat, type Boat } from './sailing';

const WIND = { dirX: 1, dirZ: 0, strength: 0.3 } as Parameters<typeof stepBoat>[2];

test.each(['galleon', 'ironclad', 'carrier'] as const)('the %s goes on past a rock of one column with W alone', (kind) => {
  const held: number[] = [];
  for (let at = -2; at <= 2; at += 0.1) for (const heading of [180, 200, 225]) {
    const b = { x: at, z: 0, heading, speed: 0, throttle: 1 } as Boat;
    const r = (heading * Math.PI) / 180, X = Math.floor(at - Math.sin(r) * 12 - at), Z = Math.floor(-Math.cos(r) * 12);
    const rock = (x: number, z: number): boolean => Math.floor(x) === X && Math.floor(z) === Z;
    for (let t = 0; t < 18; t += 1 / 30) stepBoat(b, 0, WIND, rock, 1 / 30, { hull: hullOf(kind), ...CRAFT[kind] });
    if (Math.hypot(b.x - at, b.z) < 16) held.push(+at.toFixed(1), heading);
  }
  expect(held).toEqual([]);
});
