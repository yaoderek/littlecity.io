import { describe, expect, test } from 'vitest';
import { ENTRIES } from '@/guide/entries';
import { footprintOf, PENCIL_FOR, pencilStrength, placeBeside } from './pencil';

describe('pencil on the ground (proposal 8)', () => {
  test('a footprint beside what was built: off it, every column free, the nearest ring first', () => {
    const built = new Set(['10,10', '11,10']);
    const free = (x: number, z: number) => !built.has(`${x},${z}`) && x < 20;
    const r = placeBeside(10, 10, 2, 2, free, () => 1)!;
    expect(r.x1 - r.x0 + 1).toBe(2);
    expect(r.z1 - r.z0 + 1).toBe(2);
    for (let x = r.x0; x <= r.x1; x++) for (let z = r.z0; z <= r.z1; z++) expect(free(x, z)).toBe(true);
    expect(Math.max(r.x0 - 10, 10 - r.x1, r.z0 - 10, 10 - r.z1)).toBe(1);
  });

  test('never across a step of more than one level, and none when nothing is free', () => {
    const steep = (x: number) => (x > 10 ? 4 : 1);
    const r = placeBeside(10, 10, 3, 3, () => true, (x) => steep(x))!;
    expect(r.x1).toBeLessThanOrEqual(10);
    expect(placeBeside(10, 10, 2, 2, () => false, () => 1)).toBeNull();
  });

  test('it comes in, holds still, and fades away by itself', () => {
    expect(pencilStrength(0)).toBe(0);
    expect(pencilStrength(60)).toBe(1);
    expect(pencilStrength(PENCIL_FOR - 5)).toBeCloseTo(0.5);
    expect(pencilStrength(PENCIL_FOR)).toBe(0);
  });

  test("an almanac entry's footprint comes from its own recipe town", () => {
    const f = footprintOf(ENTRIES[0]!.id);
    expect(f).not.toBeNull();
    expect(f!.w).toBeGreaterThan(0);
    expect(f!.w).toBeLessThanOrEqual(6);
    expect(footprintOf('no-such-thing')).toBeNull();
  });
});
