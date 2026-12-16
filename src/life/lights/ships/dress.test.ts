// The dress's pure parts (Slice 05b): where her guns stand at each level, and the moment's kick and growth.
import { describe, expect, test } from 'vitest';
import { gunSpots, growAt, kickAt, MOMENT, type DressHull } from './dress';

const hull = (small: boolean): DressHull => ({
  name: small ? 'small' : 'cog',
  z: (t) => (t - 0.5) * 4,
  outer: () => 0.6,
  top: () => 0.4,
  keel: () => 0.3,
  halfBeam: 0.6,
  length: 4,
  small,
});

describe('her guns as drawn', () => {
  test('one more a side a level; a little boat two a side at most, her third level a bow gun', () => {
    expect([0, 1, 2, 3].map((l) => gunSpots(hull(false), l).length)).toEqual([0, 2, 4, 6]);
    const small = gunSpots(hull(true), 3);
    expect(small).toHaveLength(5);
    expect(small.filter((g) => g.dx === 0 && g.dz === 1)).toHaveLength(1);
  });

  test('run out: every side gun stands partly past her side, muzzle outward', () => {
    for (const g of gunSpots(hull(false), 3)) {
      expect(Math.sign(g.x)).toBe(g.dx);
      expect(Math.abs(g.x)).toBeLessThan(0.6);
    }
  });
});

describe('the moment', () => {
  test('her hull is still before and after it, settles under the work, then is kicked up', () => {
    expect(kickAt(0, MOMENT.build, MOMENT.kick)).toEqual({ heave: 0, pitch: 0, roll: 0 });
    expect(kickAt(MOMENT.build + MOMENT.settle + 0.01, MOMENT.build, MOMENT.kick).heave).toBe(0);
    expect(kickAt(MOMENT.build * 0.9, MOMENT.build, MOMENT.kick).heave).toBeLessThan(0);
    const peak = Math.max(...Array.from({ length: 30 }, (_, i) => kickAt(MOMENT.build + (i / 30) * MOMENT.settle, MOMENT.build, MOMENT.kick).heave));
    expect(peak).toBeGreaterThan(MOMENT.kick * 0.3);
  });

  test('the part is not there before the pop, overshoots as it grows in, and rests at 1', () => {
    expect(growAt(0.2, 0.5)).toBe(0);
    const most = Math.max(...Array.from({ length: 40 }, (_, i) => growAt(0.5 + (i / 40) * MOMENT.grow, 0.5)));
    expect(most).toBeGreaterThan(1.02);
    expect(growAt(0.5 + MOMENT.grow + 0.01, 0.5)).toBe(1);
  });
});
