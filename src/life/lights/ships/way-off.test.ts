// (Sea 40) The ironclad new from the slip, a galleon at anchor close astern of her: a way to her mooring clear of it, or none said.
import { expect, test } from 'vitest';
import { hullOf, hullsWithin, type HullBox } from '@/empire/voyage/sailing';
import { headingOf } from './harbour';
import { wayOff } from './way-off';

const size = hullOf('ironclad'), [gl, gb] = hullOf('galleon');
const galleon: HullBox = { x: -9.6, z: -1, heading: 270, long: gl, beam: gb };
const from = { x: 0, z: 0, yaw: Math.PI / 2 };

test('a way past the galleon, never within a hand of it, ending at her mooring', () => {
  for (const to of [{ x: -12, z: 6, yaw: -Math.PI / 2 }, { x: -6, z: -9, yaw: -Math.PI / 2 }, { x: 4, z: 8, yaw: Math.PI / 2 }]) {
    const w = wayOff(from, to, size, [galleon], null)!;
    expect(w).not.toBeNull();
    for (let s = 1; s <= w.length; s += 0.1) expect(hullsWithin({ ...w.lane(s), long: size[0], beam: size[1] }, galleon, 0.1)).toBe(false);
    const end = w.lane(w.length);
    expect([end.x, end.z]).toEqual([expect.closeTo(to.x, 6), expect.closeTo(to.z, 6)]);
    expect(end.heading).toBeCloseTo(headingOf(to.yaw), 4);
  }
});

test('shut in all round: none', () => {
  expect(wayOff(from, { x: 20, z: 0, yaw: 0 }, size, [], (x, z) => Math.abs(x) > 6.5 || Math.abs(z) > 2.5)).toBeNull();
});

test('her bow over the slip and a trader a hand off her side: still a way out', () => {
  const [tl, tb] = hullOf('cog'), trader: HullBox = { x: 2, z: (size[1] + tb) / 2 + 0.1, heading: 270, long: tl, beam: tb };
  const slip = (x: number, z: number): boolean => x > 5 && Math.abs(z) < 1;
  const w = wayOff(from, { x: -2, z: -9, yaw: -Math.PI / 2 }, size, [galleon, trader], slip)!;
  expect(w).not.toBeNull();
  for (let s = 0; s <= w.length; s += 0.1) for (const h of [galleon, trader]) expect(hullsWithin({ ...w.lane(s), long: size[0], beam: size[1] }, h, 0)).toBe(false);
});
