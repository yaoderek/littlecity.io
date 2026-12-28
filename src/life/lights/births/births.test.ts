// The one rule for where things come into being: what an eye has in its picture, or nearly, is in sight; behind it, or a speck, is not; a place is always found.
import { expect, test } from 'vitest';
import { eyeSight, inSight, shows, tellSight, unseenSpot } from '@/empire/lights/shared/births';
import type { Ctx } from '@/empire/lights/shared/context';

test('an eye at the helm: ahead and just past its sides is in sight; behind, abeam or a speck is not; a place is found, near where it is wanted', () => {
  // (Looking to -z, a little down, nine columns up.)
  const s = eyeSight({ eye: [0, 9, 0], yaw: 0, pitch: -12, fov: 50 }, 1.6), ctx = {} as Ctx;
  expect(shows(s, 0, -30, 3)).toBe(true);
  expect(shows(s, 0, 30, 3)).toBe(false);
  // (Its picture ends 37 degrees off; 50 counts, 70 does not.)
  expect([50, 70].map((a) => shows(s, Math.sin((a * Math.PI) / 180) * 60, -Math.cos((a * Math.PI) / 180) * 60, 3))).toEqual([true, false]);
  expect([shows(s, 0, -110, 0.8), shows(s, 0, -160, 0.8), shows(s, 0, -160, 3)]).toEqual([true, false, true]);
  expect(inSight(ctx, 0, -30)).toBe(false);
  tellSight(ctx, s);
  for (let i = 0; i < 12; i++) {
    const p = unseenSpot(ctx, { x: 0, z: 0, near: 20, far: 40, way: -Math.PI / 2, luck: i / 12, ok: () => true })!;
    expect(inSight(ctx, p.x, p.z)).toBe(false);
  }
  tellSight(ctx, s, true);
  expect(unseenSpot(ctx, { x: 0, z: 0, near: 20, far: 40, ok: () => true })).toBeNull();
});
