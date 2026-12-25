import { expect, test } from 'vitest';
import { SMALL_REACH } from '@/empire/light';
import { FIRE_START_REACH as FIRE_REACH } from '@/empire/lights/home/tuning';
import { CLAIMS, claimSpot, newGround, type ClaimGround } from './claim-spot';

const fire = { x: 50, z: 50 };
/** Land everywhere but west of x 44, lit by the fire. */
const ground = (over: Partial<ClaimGround> = {}): ClaimGround => ({
  level: (x) => (x >= 44 ? 1 : 0),
  lit: (x, z) => Math.hypot(x - 50, z - 50) <= FIRE_REACH,
  may: () => true,
  ...over,
});

test('the square lies on lit land by the edge, and a house there claims a good piece of land', () => {
  const g = ground(), at = claimSpot(g, fire)!;
  expect(g.lit(at.x, at.z)).toBe(true);
  expect(Math.hypot(at.x - 50, at.z - 50)).toBeGreaterThan(FIRE_REACH - SMALL_REACH);
  expect(newGround(g, at.x, at.z)).toBeGreaterThanOrEqual(CLAIMS);
});

test('one in sight comes before a better one out of it', () => {
  const at = claimSpot(ground({ seen: (_x, z) => z > 50 }), fire)!;
  expect(at.z).toBeGreaterThan(50);
});

test('nothing to claim, or nowhere a house may stand: none', () => {
  expect(claimSpot(ground({ lit: () => true }), fire)).toBeNull();
  expect(claimSpot(ground({ may: () => false }), fire)).toBeNull();
});

test('of two edges alike, the one nearer the middle of the view', () => {
  const at = claimSpot(ground({ level: () => 1, aside: (x) => Math.abs(x - 70) / 40 }), fire)!;
  expect(at.x).toBeGreaterThan(60);
});
