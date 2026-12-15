// What stands above the mist (Sea, order 03): how far a shape is seen, and that it is never under 14 px tall.
// And the sea's numbers carried in the cloud's colours (render/cloud.ts `seaInto`), read back as the shader does.

import { afterEach, describe, expect, it } from 'vitest';
import { cloudAt, SEA_HALVES, seaInto, setSeaLook, type Cloud } from '@/render/cloud';
import { LAMP_REACH, setLampReach } from '@/render/mist';
import { MIN_TALL, shows, tall } from './horizon';

afterEach(() => {
  setSeaLook(null);
  setLampReach(null);
});

describe('shapes above the mist', () => {
  it('are seen within far sight and not past it', () => {
    expect(shows(40, 90)).toBeGreaterThan(0.9);
    expect(shows(89, 90)).toBeGreaterThan(0);
    expect(shows(120, 90)).toBe(0);
    expect(shows(120, 180)).toBeGreaterThan(0.9);
  });

  it('steps aside sooner when asked: nothing of it from 22 columns in, whole again from 31', () => {
    expect(shows(20, 90)).toBeGreaterThan(0.7);
    expect(shows(20, 90, 9)).toBe(0);
    expect(shows(22, 90, 9)).toBe(0);
    expect(shows(26, 90, 9)).toBeGreaterThan(0);
    expect(shows(26, 90, 9)).toBeLessThan(1);
    expect(shows(31, 90, 9)).toBe(1);
  });

  it('shrink with distance but are never under 14 px tall', () => {
    expect(MIN_TALL).toBe(14);
    expect(tall(400, 280)).toBe(120);
    expect(tall(400, 396)).toBe(14);
    expect(tall(400, 400)).toBe(14);
  });
});

describe("the sea's numbers in the cloud's colours", () => {
  const plain: Cloud = { lit: [0.98, 0.5, 0.25], shade: [0.1, 0.6, 0.9], rim: [1, 0.84, 0, 0.55] };
  const fract = (v: number): number => v - Math.floor(v);

  it('with no sea look the colours are exactly as they were (Free build)', () => {
    const noon = { part: 'day' as const, phase: 0.3 };
    const before = cloudAt(noon);
    setSeaLook({ lights: [{ x: 60, z: 88, reach: 30 }], heavy: 0.5 });
    const packed = cloudAt(noon);
    setSeaLook(null);
    expect(cloudAt(noon)).toEqual(before);
    expect(packed.lit[0]).toBeGreaterThan(2);
    expect(fract(packed.lit[0]) * 2).toBeCloseTo(before.lit[0], 3);
  });

  it('carries four lights and the heavy sea, and gives the colours back', () => {
    const lights = [{ x: 60.5, z: 88, reach: 30 }, { x: 201, z: 17.5, reach: 45 }, { x: 0, z: 255.5, reach: 63 }, { x: 131, z: 131, reach: 8 }];
    const c = seaInto(plain, { lights, heavy: 1 });
    const all = [...c.lit, ...c.shade, c.rim[0], c.rim[1], c.rim[2]];
    const back = [...plain.lit, ...plain.shade, plain.rim[0], plain.rim[1], plain.rim[2]];
    all.forEach((v, i) => expect(fract(v) * 2).toBeCloseTo(back[i]!, 5));
    lights.forEach((l, k) => {
      const a = Math.floor(all[2 * k]!) - 2, b = Math.floor(all[2 * k + 1]!) - 2;
      expect((a % SEA_HALVES) / 2).toBeCloseTo(l.x, 5);
      expect((b % SEA_HALVES) / 2).toBeCloseTo(l.z, 5);
      expect(Math.floor(a / SEA_HALVES) + 8 * Math.floor(b / SEA_HALVES)).toBe(l.reach);
    });
    expect((Math.floor(all[8]!) - 2) / 63).toBe(1);
    expect(c.rim[3]).toBe(plain.rim[3]);
  });

  it('carries lights across the whole 1024 chart (Platform 14d: it stopped at 511), the colours kept as a float32 would', () => {
    const lights = [{ x: 1023.5, z: 1023.5, reach: 63 }, { x: 512, z: 900.5, reach: 7 }, { x: 767, z: 0, reach: 56 }, { x: 256, z: 1000, reach: 0 }];
    const c = seaInto(plain, { lights, heavy: 0.5 });
    const all = [...c.lit, ...c.shade, c.rim[0], c.rim[1], c.rim[2]].map((v) => Math.fround(v));
    const back = [...plain.lit, ...plain.shade, plain.rim[0], plain.rim[1], plain.rim[2]];
    all.forEach((v, i) => expect(Math.abs(fract(v) * 2 - back[i]!)).toBeLessThan(1 / 256));
    lights.forEach((l, k) => {
      const a = Math.floor(all[2 * k]!) - 2, b = Math.floor(all[2 * k + 1]!) - 2;
      expect((a % SEA_HALVES) / 2).toBe(l.x);
      expect((b % SEA_HALVES) / 2).toBe(l.z);
      expect(Math.floor(a / SEA_HALVES) + 8 * Math.floor(b / SEA_HALVES)).toBe(l.reach);
    });
  });

  it("the lamp's pool: today's cleared sight when full, a hand's width when out, and back when the sea is put away", () => {
    const full = LAMP_REACH;
    setLampReach(0);
    expect(LAMP_REACH).toBeLessThan(3);
    setLampReach(1);
    expect(LAMP_REACH).toBe(full);
    setLampReach(null);
    expect(LAMP_REACH).toBe(full);
  });
});
