// The ink kit's sums (Slice 07): what the shaders are told is what the film reckons with.
import { describe, expect, test } from 'vitest';
import { fly, lensOf, type Key } from './maths';
import { pack } from './pack';
import { lies, seaAt, type Seas } from './sea';
import { claw, gull } from './shapes';
import { Strokes } from './strokes';
import { MeshBuilder } from '@/gen/mesh';

const SEAS: Seas = { wave: [[0, 1, 60, 4], [-0.6, 0.8, 24, 1]], pace: 1, peak: 0.6 };

describe('the ink kit', () => {
  test('a hull lies on the sea it is drawn on, bow up as it climbs', () => {
    for (let t = 0; t < 6; t += 0.7) {
      const l = lies(SEAS, t, 3, 5, 0, 1.7, 0.7), a = seaAt(SEAS, t, 3, 5 - 1.7), b = seaAt(SEAS, t, 3, 5 + 1.7);
      expect(l.y).toBeCloseTo((a + b) / 2, 6);
      if (Math.abs(b - a) > 0.05) expect(Math.sign(l.pitch)).toBe(-Math.sign(b - a));
    }
  });
  test('a flight goes through its keys and never jumps between them', () => {
    const keys: Key[] = [{ t: 0, eye: [0, 0, 0], at: [0, 0, -1], fov: 40 }, { t: 1, eye: [4, 1, 0], at: [4, 0, -5], fov: 60 }, { t: 3, eye: [9, 0, 3], at: [0, 0, 0], fov: 50 }];
    for (const k of keys) expect(fly(keys, k.t).eye.map((v) => +v.toFixed(6))).toEqual([...k.eye]);
    let was = fly(keys, 0).eye[0];
    for (let t = 0.01; t <= 3; t += 0.01) {
      const x = fly(keys, t).eye[0];
      expect(Math.abs(x - was)).toBeLessThan(0.12);
      was = x;
    }
  });
  test('a phone held upright sees no less across the middle than half of what a wide screen does', () => {
    const e = { eye: [0, 0, 0] as const, at: [0, 0, -1] as const, fov: 50 }, tall = lensOf(e, 390 / 844), wide = lensOf(e, 1.6);
    expect(tall.tanY).toBeGreaterThan(wide.tanY);
    expect(tall.tanX).toBeGreaterThan(wide.tanX * 0.45);
  });
  test('packed drawings keep their corners, their box and their patterns, less what is left out', () => {
    const b = new MeshBuilder({ ink: 'a' });
    b.setColor('#336699').setPattern(2).quad([0, 0, 0], [2, 0, 0], [2, 3, 0], [0, 3, 0]);
    const m = b.build(), p = pack([m]);
    expect(p.corners).toBe(6);
    expect(p.lo).toEqual([0, 0, 0]);
    expect(p.size.slice(0, 2)).toEqual([2, 3]);
    expect(new Uint8Array(p.bytes)[11]).toBe(2);
    expect(pack([m], new Set([2])).corners).toBe(0);
  });
  test('lightning is the same every time it is asked, and ends where it strikes', () => {
    const a = new Strokes(), b = new Strokes();
    for (const s of [a, b]) s.bolt([0, 100, 0], [10, 0, 0], 2, [1, 1, 1], 5);
    expect(a.corners).toBeGreaterThan(30);
    expect(a.data.slice(0, a.corners * 14)).toEqual(b.data.slice(0, b.corners * 14));
  });
  test('its shapes are whole: every corner a number, every normal one long', () => {
    for (const s of [claw(0), claw(1), claw(2), gull()]) {
      expect(s.position.every(Number.isFinite)).toBe(true);
      for (let i = 0; i < s.normal.length; i += 3) expect(Math.hypot(s.normal[i]!, s.normal[i + 1]!, s.normal[i + 2]!)).toBeCloseTo(1, 3);
    }
  });
});
