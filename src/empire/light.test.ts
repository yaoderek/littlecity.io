// Light and mist (lights design section 6): which columns a light reaches, the clear and seen masks,
// kept up to date as lights come and go.

import { describe, expect, test } from 'vitest';
import { maskOf, SMALL_REACH, TETHER, LIGHTHOUSE_REACH, type Light } from './light';

const great = (id: string, x: number, z: number, reach = LIGHTHOUSE_REACH): Light => ({ id, x, z, great: true, reach });
const small = (id: string, x: number, z: number): Light => ({ id, x, z, great: false, reach: SMALL_REACH });
const blank = (size: number): Uint8Array => new Uint8Array(size * size);

describe('the clear mask', () => {
  test('a great light clears every column within its reach, and nothing past it', () => {
    const m = maskOf(128, [great('g', 40, 40)], blank(128));
    expect(m.clear(40, 40)).toBe(true);
    expect(m.clear(40 + 22, 40)).toBe(true);
    expect(m.clear(40 + 23, 40)).toBe(false);
    // Euclidean: (15, 15) is 21.2 away, (16, 16) is 22.6 away.
    expect(m.clear(55, 55)).toBe(true);
    expect(m.clear(56, 56)).toBe(false);
  });

  test('a small light reaches 5 columns', () => {
    const m = maskOf(128, [great('g', 10, 10), small('h', 40, 10)], blank(128));
    expect(m.clear(45, 10)).toBe(true);
    expect(m.clear(46, 10)).toBe(false);
    expect(m.clear(43, 14)).toBe(true); // 5 away
    expect(m.clear(44, 14)).toBe(false); // 5.66 away
  });

  test('a small light needs a great light within 45', () => {
    const near = maskOf(200, [great('g', 10, 10), small('h', 10 + 45, 10)], blank(200));
    expect(near.clear(55, 10)).toBe(true);
    const far = maskOf(200, [great('g', 10, 10), small('h', 10 + 46, 10)], blank(200));
    expect(far.clear(56, 10)).toBe(false);
    const none = maskOf(200, [small('h', 50, 50)], blank(200));
    expect(none.clear(50, 50)).toBe(false);
    // Euclidean: (32, 32) away is 45.25 columns.
    expect(maskOf(200, [great('g', 10, 10), small('h', 42, 42)], blank(200)).clear(42, 42)).toBe(false);
    expect(maskOf(200, [great('g', 10, 10), small('h', 41, 41)], blank(200)).clear(41, 41)).toBe(true);
  });

  test('a chain of huts cannot creep past 45 + 5 from the last great light', () => {
    const huts: Light[] = [];
    for (let x = 14; x < 190; x += 4) huts.push(small(`h${x}`, x, 20));
    const m = maskOf(200, [great('g', 10, 20), ...huts], blank(200));
    let furthest = 0;
    for (let x = 0; x < 200; x++) if (m.clear(x, 20)) furthest = x;
    expect(furthest).toBe(10 + TETHER + SMALL_REACH - 1); // the last hut stands at 54 (58 is 48 away), its light ends at 59
    expect(furthest).toBeLessThanOrEqual(10 + 45 + 5);
    for (let x = 61; x < 200; x++) expect(m.clear(x, 20)).toBe(false);
  });

  test("two great lights' domains join: a hut between them lit by either", () => {
    const m = maskOf(256, [great('a', 20, 20), great('b', 100, 20), small('h', 60, 20)], blank(256));
    // 40 from each: lit. Without either one, still lit by the other.
    expect(m.clear(60, 20)).toBe(true);
    expect(maskOf(256, [great('b', 100, 20), small('h', 60, 20)], blank(256)).clear(60, 20)).toBe(true);
    expect(maskOf(256, [great('a', 20, 20), small('h', 60, 20)], blank(256)).clear(60, 20)).toBe(true);
    // Huts tethered to different great lights meet in the middle.
    const row = maskOf(256, [great('a', 20, 20), great('b', 110, 20), small('h1', 62, 20), small('h2', 70, 20)], blank(256));
    for (let x = 57; x <= 75; x++) expect(row.clear(x, 20)).toBe(true);
  });

  test('a light at a footprint middle (half columns) measures from the middle', () => {
    const m = maskOf(64, [great('g', 10.5, 10.5, 2)], blank(64));
    expect(m.clear(10, 10) && m.clear(11, 11) && m.clear(9, 11) && m.clear(12, 10)).toBe(true);
    expect(m.clear(8, 10)).toBe(false); // 2.55 away
  });

  test('outside the map nothing is clear or seen, and nothing throws', () => {
    const m = maskOf(32, [great('g', 1, 1, 10)], blank(32));
    expect(m.clear(-1, 0)).toBe(false);
    expect(m.seen(40, 0)).toBe(false);
    expect(m.clear(0, 0)).toBe(true);
  });

  test('bytes: row-major, 0 unknown, 1 seen, 2 clear', () => {
    const m = maskOf(64, [great('g', 20, 30, 3)], blank(64));
    expect(m.bytes.length).toBe(64 * 64);
    expect(m.bytes[20 + 30 * 64]).toBe(2);
    expect(m.bytes[24 + 30 * 64]).toBe(1); // within 8 of clear land: seen
    expect(m.bytes[20 + 42 * 64]).toBe(0); // 12 from the light, 9 from clear land
    for (let z = 0; z < 64; z++) for (let x = 0; x < 64; x++) {
      const b = m.bytes[x + z * 64];
      expect(b).toBe(m.clear(x, z) ? 2 : m.seen(x, z) ? 1 : 0);
    }
  });

  test('version changes only when an answer changes', () => {
    const m = maskOf(64, [great('g', 20, 20, 6)], blank(64));
    const v0 = m.version;
    expect(m.setLights([great('g', 20, 20, 6)])).toBe(false);
    expect(m.version).toBe(v0);
    // A hut wholly inside the lit land changes no answer.
    expect(m.setLights([great('g', 20, 20, 6), small('h', 20, 20)])).toBe(false);
    expect(m.version).toBe(v0);
    expect(m.setLights([great('g', 20, 20, 6), small('h', 24, 20)])).toBe(true);
    expect(m.version).not.toBe(v0);
  });
});
