// Her course through the storm (Home 04b): over water all the way to where the wreck lies, on every landing looked at.
import { afterAll, describe, expect, test } from 'vitest';
import { columnIndex, inColumnBounds, setMapSize } from '@/core/grid';
import { generateLanding } from '@/world/big/empire-world';
import { layBeach } from '../beach';
import { DAWN_AT, FLASHES, FLASH_SECONDS, MAST_SECONDS, OPENING, stormAt, WORDS } from './beats';
import { BOW_REACH, COURSE_LENGTH, hullAlong, stormCourse } from './course';

afterAll(() => setMapSize(48));

describe('her course through the storm (Home 04b)', () => {
  test.each([1, 7, 12, 23])('seed %i: over water from the open sea to where the wreck lies, with no sharp turn', (seed) => {
    const g = generateLanding(seed);
    const wreck = layBeach(g.terrain, g.landing, seed).wreck;
    const land = (cx: number, cz: number): boolean => !inColumnBounds(cx, cz) || (g.terrain.height[columnIndex(cx, cz)] ?? 0) > 0;
    const c = stormCourse(land, wreck);
    expect(c.length).toBeGreaterThan(12);
    expect(c.length).toBeLessThanOrEqual(COURSE_LENGTH + 0.01);
    const end = c.at(c.length);
    expect(Math.hypot(end.x - wreck.x, end.z - wreck.z)).toBeLessThan(0.01);
    // Water under her middle until she runs up on the strand (the wreck lies on the lowest land beside the water).
    for (let s = 0; s <= c.length - 3; s += 0.25) {
      const p = c.at(s);
      expect(land(Math.floor(p.x), Math.floor(p.z)), `land ${s} columns along, at ${p.x.toFixed(1)},${p.z.toFixed(1)}`).toBe(false);
    }
    // She is afloat to the water's edge, and no further: water under her all the way there, and the strand is short.
    expect(c.afloat).toBeGreaterThan(c.length - 4);
    expect(c.afloat).toBeLessThan(c.length);
    for (let s = 0; s <= c.afloat; s += 0.25) {
      const p = c.at(s);
      expect(land(Math.floor(p.x), Math.floor(p.z)), `aground ${s} columns along`).toBe(false);
    }
    // A boat's line: her heading never swings more than 40 degrees in half a column.
    for (let s = 0.5; s <= c.length - 1; s += 0.5) {
      const a = c.at(s - 0.5).yaw, b = c.at(s).yaw;
      const turn = Math.abs(((((b - a) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
      expect(turn, `a turn of ${(turn * 57.3).toFixed(0)} degrees ${s} columns along`).toBeLessThan(0.7);
    }
    // Begun out on open water: no land within two columns of her first place.
    const first = c.at(0);
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) expect(land(Math.floor(first.x) + dx, Math.floor(first.z) + dz)).toBe(false);
  }, 120_000);

  test('no water at all: a short straight run in from astern of where she lies', () => {
    const c = stormCourse(() => true, { x: 10.5, z: 10.5, yaw: 0 });
    expect(c.length).toBeCloseTo(COURSE_LENGTH, 3);
    expect(c.at(0).z).toBeCloseTo(10.5 - COURSE_LENGTH, 3);
    expect(c.at(5).yaw).toBeCloseTo(0, 5);
    expect(c.afloat).toBe(c.length);
  });
});

describe('her bow before she strikes (Home 05e)', () => {
  test.each([1, 7, 12, 23])('seed %i: her stem is over water in every flash, and she strikes where the strand begins', (seed) => {
    const g = generateLanding(seed);
    const wreck = layBeach(g.terrain, g.landing, seed).wreck;
    const land = (cx: number, cz: number): boolean => !inColumnBounds(cx, cz) || (g.terrain.height[columnIndex(cx, cz)] ?? 0) > 0;
    const c = stormCourse(land, wreck);
    // Every frame afloat, up to the strike: the stem (her middle plus half her length, ahead) never over sand.
    for (let t = 0; t < OPENING.strike; t += 0.02) {
      const b = stormAt(t), p = c.at(hullAlong(c, b.sail, b.struck));
      const bx = p.x + Math.sin(p.yaw) * BOW_REACH, bz = p.z + Math.cos(p.yaw) * BOW_REACH;
      expect(land(Math.floor(bx), Math.floor(bz)), `stem on the sand at ${t.toFixed(2)} s, at ${bx.toFixed(1)},${bz.toFixed(1)}`).toBe(false);
    }
    // In the last flash she is near the strand all the same (her stem within two columns of it), and thrown she lies where the wreck is.
    const last = stormAt(FLASHES[2]!), p = c.at(hullAlong(c, last.sail, last.struck));
    expect(hullAlong(c, last.sail, last.struck) + BOW_REACH).toBeGreaterThan(c.afloat - 2);
    expect(Math.hypot(p.x - wreck.x, p.z - wreck.z)).toBeLessThan(COURSE_LENGTH);
    expect(hullAlong(c, 1, 1)).toBeCloseTo(c.length, 5);
  }, 120_000);
});

describe('the storm by the clock (Home 04b)', () => {
  const every = (from: number, to: number, fn: (t: number) => void): void => {
    for (let t = from; t <= to + 1e-9; t += 0.01) fn(Math.round(t * 100) / 100);
  };
  test('three flashes, each under 80 ms, all before she strikes', () => {
    expect(FLASHES.length).toBe(3);
    expect(FLASH_SECONDS).toBeLessThan(0.08);
    for (const f of FLASHES) {
      expect(f + FLASH_SECONDS).toBeLessThanOrEqual(OPENING.strike);
      expect(stormAt(f + 0.01).flash).toBeGreaterThan(0);
      expect(stormAt(f + 0.08).flash).toBe(0);
      expect(stormAt(f - 0.01).flash).toBe(0);
    }
  });
  test('the rain is heavier until the strike and nothing by nine seconds; the swell and her clearing are gone when the storm is', () => {
    let last = 0;
    every(0, OPENING.strike, (t) => {
      const r = stormAt(t).rain;
      expect(r).toBeGreaterThanOrEqual(last);
      last = r;
    });
    expect(last).toBeGreaterThan(0.95);
    every(9, OPENING.length, (t) => expect(stormAt(t).rain).toBe(0));
    every(OPENING.clear, OPENING.length, (t) => {
      expect(stormAt(t).heavy).toBe(0);
      expect(stormAt(t).lamp).toBe(0);
    });
  });
  test('dark until she strikes, then the dawn rising to the hand-over (never the night\'s own part: the first night is the rules\'); her lantern is out before the storm is gone', () => {
    every(0, OPENING.length, (t) => expect(stormAt(t).sky).toBeGreaterThanOrEqual(0));
    every(0, OPENING.strike - 0.01, (t) => {
      expect(stormAt(t).sky).toBe(0);
      expect(stormAt(t).lantern).toBe(1);
      expect(stormAt(t).struck).toBe(0);
      expect(stormAt(t).turn).toBe(0);
    });
    expect(stormAt(OPENING.strike).sky).toBe(0);
    expect(stormAt(OPENING.length).sky).toBeCloseTo(DAWN_AT, 6);
    every(OPENING.clear, OPENING.length, (t) => expect(stormAt(t).lantern).toBe(0));
  });
  test('she sails the whole seven seconds, her mast is over in a second, and the view is the town\'s before the hand-over', () => {
    expect(stormAt(0).sail).toBe(0);
    expect(stormAt(OPENING.strike).sail).toBe(1);
    expect(stormAt(OPENING.strike + MAST_SECONDS - 0.01).wrecked).toBe(false);
    expect(stormAt(OPENING.strike + MAST_SECONDS).wrecked).toBe(true);
    expect(stormAt(OPENING.strike + MAST_SECONDS).fall).toBe(1);
    expect(stormAt(OPENING.length - 0.4).turn).toBe(1);
  });
  test('the words are in and out within the first three seconds', () => {
    expect(WORDS.in).toBeGreaterThanOrEqual(0);
    expect(WORDS.out).toBeLessThanOrEqual(3);
  });
});
