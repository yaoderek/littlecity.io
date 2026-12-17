// Her course through the storm (Home 04b): over water all the way to where the wreck lies, on every landing looked at.
import { afterAll, describe, expect, test } from 'vitest';
import { columnIndex, inColumnBounds, setMapSize } from '@/core/grid';
import { generateLanding } from '@/world/big/empire-world';
import { layBeach } from '../beach';
import { ASHORE, boltLight, DAWN_AT, DOWN, FLASH_AMOUNT, FLASHES, FLASH_SECONDS, MAST_SECONDS, OPENING, stormAt, THINGS, THUNDER, WORDS, WRECKED } from './beats';
import { COURSE_LENGTH, stormCourse } from './course';
import { AT_REST, WASH } from './voyage';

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

describe('the storm by the clock (Home 04b, 13, 14)', () => {
  const every = (from: number, to: number, fn: (t: number) => void): void => {
    for (let t = from; t <= to + 1e-9; t += 0.01) fn(Math.round(t * 100) / 100);
  };
  test('three bolts, each a few frames (a stroke, a flicker, the return stroke), all before the wave breaks; the cloud flickers again after each, softer', () => {
    expect(FLASHES.length).toBe(3);
    expect(FLASH_SECONDS).toBeLessThan(0.3);
    FLASHES.forEach((f, k) => {
      expect(f + Math.max(FLASH_SECONDS, THUNDER.after + THUNDER.long)).toBeLessThanOrEqual(OPENING.strike);
      expect(stormAt(f + 0.01).bolt).toEqual({ k, on: expect.any(Number) });
      expect(stormAt(f + 0.01).flash).toBeGreaterThan(0.3);
      // The flicker: dimmer between the stroke and the return stroke.
      expect(boltLight(0.07)).toBeLessThan(boltLight(0.02) * 0.5);
      expect(boltLight(0.12)).toBeGreaterThan(0.8);
      expect(stormAt(f + FLASH_SECONDS + 0.01).bolt).toBeNull();
      expect(stormAt(f - 0.01).flash).toBeLessThan(1e-9);
      // The thunder's delay: a softer flicker, no bolt.
      const th = stormAt(f + THUNDER.after + THUNDER.long / 2);
      expect(th.bolt).toBeNull();
      expect(th.flash).toBeGreaterThan(0.05);
      expect(th.flash).toBeLessThan(FLASH_AMOUNT * 0.5);
    });
    // Never the whole picture flat white: the game's own light is told less than full.
    every(0, OPENING.length, (t) => expect(stormAt(t).flash).toBeLessThanOrEqual(FLASH_AMOUNT));
    expect(FLASH_AMOUNT).toBeLessThan(0.5);
  });
  test('the rain is heavier until the wave breaks and nothing soon after; the swell and her clearing are gone when the storm is', () => {
    let last = 0;
    every(0, OPENING.strike, (t) => {
      const r = stormAt(t).rain;
      expect(r).toBeGreaterThanOrEqual(last);
      last = r;
    });
    expect(last).toBeGreaterThan(0.95);
    every(OPENING.clear, OPENING.length, (t) => {
      expect(stormAt(t).rain).toBe(0);
      expect(stormAt(t).heavy).toBe(0);
      expect(stormAt(t).lamp).toBe(0);
    });
  });
  test('dark until the wave breaks, then the dawn rising to the hand-over (never the night\'s own part: the first night is the rules\'); her lantern is out before the storm is gone', () => {
    every(0, OPENING.length, (t) => expect(stormAt(t).sky).toBeGreaterThanOrEqual(0));
    every(0, OPENING.strike - 0.01, (t) => {
      expect(stormAt(t).sky).toBe(0);
      expect(stormAt(t).lantern).toBe(1);
      expect(stormAt(t).fall).toBe(0);
      expect(stormAt(t).wrecked).toBe(false);
      expect(stormAt(t).turn).toBe(0);
    });
    expect(stormAt(OPENING.strike).sky).toBe(0);
    expect(stormAt(OPENING.length).sky).toBeCloseTo(DAWN_AT, 6);
    every(OPENING.clear, OPENING.length, (t) => expect(stormAt(t).lantern).toBe(0));
  });
  test('her mast goes over once she has grounded, the hull she was is the wreck only when she lies as it lies, and the view is the town\'s before the hand-over', () => {
    expect(stormAt(OPENING.strike + DOWN).fall).toBe(0);
    expect(stormAt(OPENING.strike + DOWN + MAST_SECONDS).fall).toBeCloseTo(1, 9);
    expect(stormAt(OPENING.strike + WRECKED - 0.01).wrecked).toBe(false);
    expect(stormAt(OPENING.strike + WRECKED).wrecked).toBe(true);
    // (Home 15: she lies as the wreck lies well before the one becomes the other; the change is made far off.)
    expect(WRECKED).toBeGreaterThan(AT_REST);
    // Her things are thrown up the strand with the great wave's white water (all of them there before it has drained),
    // and the two step out between the washes: after the first has drained, before the hull she was is the wreck.
    expect(THINGS).toBeGreaterThan(WASH.one.top);
    expect(THINGS).toBeLessThanOrEqual(WASH.one.back);
    expect(stormAt(OPENING.strike + THINGS - 0.01).things).toBe(false);
    expect(stormAt(OPENING.strike + THINGS + 0.001).things).toBe(true);
    expect(ASHORE).toBeGreaterThanOrEqual(WASH.one.back);
    expect(ASHORE).toBeLessThan(WRECKED);
    expect(stormAt(OPENING.strike + ASHORE - 0.01).ashore).toBe(false);
    expect(stormAt(OPENING.strike + ASHORE + 0.001).ashore).toBe(true);
    expect(OPENING.strike + WRECKED).toBeLessThan(OPENING.length - 0.5);
    expect(stormAt(OPENING.length - 0.4).turn).toBe(1);
    // The view does not begin to turn until she is aground and her mast is going.
    every(0, OPENING.strike + ASHORE, (t) => expect(stormAt(t).turn).toBe(0));
    // The film is ten to fourteen seconds.
    expect(OPENING.length).toBeGreaterThanOrEqual(10);
    expect(OPENING.length).toBeLessThanOrEqual(14);
  });
  test('the words are in and out within the first three seconds', () => {
    expect(WORDS.in).toBeGreaterThanOrEqual(0);
    expect(WORDS.out).toBeLessThanOrEqual(3);
  });
});
