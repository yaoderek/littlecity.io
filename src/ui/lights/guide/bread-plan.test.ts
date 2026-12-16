// (Slice 04e) Where the bread chain fits (./bread-plan.ts): a field two by two, the Windmill touching it, the bakery past
// the Windmill, on one level, nearest her stall; her own field is kept; parts come in order.
import { describe, expect, test } from 'vitest';
import { colsOf, nextBreadPart, planBread, type BreadGround } from './bread-plan';

function ground(o: { stand?: Map<string, 'garden' | 'windmill' | 'house' | 'other'>; sea?: (x: number, z: number) => boolean } = {}): BreadGround {
  const stand = o.stand ?? new Map();
  return {
    level: (x, z) => (x < 0 || z < 0 || x >= 40 || z >= 40 || o.sea?.(x, z) ? 0 : 1),
    has: (x, z) => stand.get(`${x},${z}`) ?? null,
    may: () => true,
  };
}
const touch = (a: { x: number; z: number }, b: { x: number; z: number }): boolean => Math.abs(a.x - b.x) + Math.abs(a.z - b.z) === 1;

describe('the bread chain by her stall', () => {
  test('a field two by two, the Windmill touching it, the bakery past the Windmill, near the stall', () => {
    const p = planBread(ground(), { x: 20, z: 20 })!;
    expect(p).not.toBeNull();
    const xs = new Set(p.field.map((c) => c.x)), zs = new Set(p.field.map((c) => c.z));
    expect([xs.size, zs.size, p.field.length]).toEqual([2, 2, 4]);
    expect(p.field.some((c) => touch(c, p.mill))).toBe(true);
    expect(touch(p.mill, p.bakery)).toBe(true);
    expect(p.field.some((c) => touch(c, p.bakery))).toBe(false);
    expect(Math.hypot(p.bakery.x - 20, p.bakery.z - 20)).toBeLessThan(3);
    for (const c of [...p.field, p.mill, p.bakery]) expect(Math.max(Math.abs(c.x - 20), Math.abs(c.z - 20))).toBeGreaterThanOrEqual(2);
    expect(nextBreadPart(p, ground())).toBe('field');
  });

  test('her own field is kept, and the parts come in order', () => {
    const stand = new Map<string, 'garden' | 'windmill' | 'house' | 'other'>();
    for (const [x, z] of [[30, 30], [31, 30], [30, 31], [31, 31]]) stand.set(`${x},${z}`, 'garden');
    const g = ground({ stand });
    const p = planBread(g, { x: 20, z: 20 })!;
    expect(p.field.map((c) => `${c.x},${c.z}`).sort()).toEqual(['30,30', '30,31', '31,30', '31,31']);
    expect(nextBreadPart(p, g)).toBe('mill');
    stand.set(`${p.mill.x},${p.mill.z}`, 'windmill');
    expect(nextBreadPart(p, g)).toBe('bakery');
    stand.set(`${p.bakery.x},${p.bakery.z}`, 'house');
    expect(nextBreadPart(p, g)).toBeNull();
    expect(colsOf(p, 'mill')).toEqual([p.mill]);
  });

  test('never a bakery touching another house, nor on the sea', () => {
    const stand = new Map<string, 'garden' | 'windmill' | 'house' | 'other'>();
    for (let x = 0; x < 40; x += 2) for (let z = 0; z < 40; z += 5) stand.set(`${x},${z}`, 'house');
    const g = ground({ stand, sea: (x) => x > 26 });
    const p = planBread(g, { x: 20, z: 20 })!;
    for (const c of [...p.field, p.mill, p.bakery]) expect(c.x).toBeLessThanOrEqual(26);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = `${p.bakery.x + dx},${p.bakery.z + dz}`;
      if (n !== `${p.mill.x},${p.mill.z}`) expect(stand.get(n)).not.toBe('house');
    }
  });
});
