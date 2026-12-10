import { describe, expect, test } from 'vitest';
import { blendField, edgeOpen, frontAt, mistField, newShare, revealOf, SPREAD_GREAT, SPREAD_SMALL, standInMask } from './mist';

describe('the mist field', () => {
  const size = 96;
  const mask = standInMask(size, 48, 48, 20);
  const f = mistField(size, mask.bytes);
  const clear = (x: number, z: number): number => f[(z * size + x) * 4]! / 255;
  const seen = (x: number, z: number): number => f[(z * size + x) * 4 + 1]! / 255;

  test('every clear column is fully clear, to its edge', () => {
    for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) if (mask.bytes[z * size + x] === 2) expect(clear(x, z)).toBe(1);
  });

  test('past the light the mist thickens smoothly, with no step', () => {
    let last = 1;
    for (let x = 48; x < size; x++) {
      const c = clear(x, 48);
      expect(c).toBeLessThanOrEqual(last + 1e-9);
      expect(last - c).toBeLessThan(0.3);
      last = c;
    }
    expect(clear(48 + 30, 48)).toBe(0);
  });

  test('seen ground shows through; far beyond it is unknown', () => {
    expect(seen(48 + 23, 48)).toBeGreaterThan(0.9);
    expect(seen(48 + 40, 48)).toBe(0);
    expect(seen(2, 2)).toBe(0);
  });
});

describe('the world never ends where it can be seen', () => {
  test('no light clears the mist at the world\'s edge, wherever it reaches', () => {
    const size = 96;
    const all = new Uint8Array(size * size).fill(2);
    const f = mistField(size, all);
    for (let i = 0; i < size; i++) {
      for (const [x, z] of [[i, 0], [0, i], [i, size - 1], [size - 1, i]] as const) expect(f[(z * size + x) * 4]).toBeLessThan(40);
    }
    // well inside, clear as ever
    expect(f[(48 * size + 48) * 4]).toBe(255);
  });

  test('the bank along the edge wanders (it is no ruled line)', () => {
    const at = [...Array(60).keys()].map((i) => edgeOpen(256, 20 + i * 3.7, 5.5));
    expect(Math.max(...at) - Math.min(...at)).toBeGreaterThan(0.2);
    expect(edgeOpen(256, 128, 128)).toBe(1);
  });
});

describe('the light spreads', () => {
  const size = 96;
  const before = standInMask(size, 40, 48, 12).bytes;
  const after = before.slice();
  for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) if (Math.hypot(x + 0.5 - 52, z + 0.5 - 48) <= 22) after[z * size + x] = 2;

  test('from the lamp that was added, a great light over a second and a half', () => {
    const r = revealOf(size, before, after, [{ x: 40, z: 48, great: true, id: 'fire' }], [{ x: 40, z: 48, great: true, id: 'fire' }, { x: 52, z: 48, great: true, id: 'lh' }])!;
    expect(r).toMatchObject({ x: 52.5, z: 48.5, grow: true, seconds: SPREAD_GREAT });
    expect(r.reach).toBeGreaterThan(22);
    expect(r.reach).toBeLessThan(32);
  });

  test('a small light in half a second; told of no lights, from the middle of what changed', () => {
    const r = revealOf(size, before, after, [], [{ x: 52, z: 48, great: false, id: 'h' }])!;
    expect(r.seconds).toBe(SPREAD_SMALL);
    const guess = revealOf(size, before, after)!;
    expect(Math.abs(guess.z - 48.5)).toBeLessThan(1.5);
  });

  test('a light lost: the mist closes in toward it', () => {
    const r = revealOf(size, after, before, [{ x: 52, z: 48, great: true, id: 'lh' }], [])!;
    expect(r.grow).toBe(false);
    expect(frontAt(r, 0).radius).toBeGreaterThan(r.reach);
    expect(frontAt(r, r.seconds).radius).toBe(0);
  });

  test('the front eases out and ends; nothing changed is no reveal', () => {
    const r = revealOf(size, before, after, [], [{ x: 52, z: 48, great: true }])!;
    const a = frontAt(r, 0.25).radius, b = frontAt(r, 0.5).radius - a, c = frontAt(r, 0.75).radius - frontAt(r, 0.5).radius;
    expect(b).toBeLessThan(a);
    expect(c).toBeLessThan(b);
    expect(frontAt(r, 1.6).done).toBe(true);
    expect(revealOf(size, before, before)).toBeNull();
  });

  test('part-way, the field is the new one inside the front and the old one outside it', () => {
    const r = revealOf(size, before, after, [], [{ x: 52, z: 48, great: true }])!;
    const fa = mistField(size, before), fb = mistField(size, after);
    const mid = blendField(size, fa, fb, r, 10);
    const i = (x: number, z: number): number => (z * size + x) * 4;
    expect(mid[i(53, 48)]).toBe(fb[i(53, 48)]);
    expect(mid[i(70, 48)]).toBe(fa[i(70, 48)]);
    expect(newShare(r, 10, 8.5)).toBeCloseTo(0.5, 1);
  });
});
