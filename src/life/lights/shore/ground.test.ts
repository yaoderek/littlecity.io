import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { hitBox, ripeGroundAt } from './ground';

// Looking down at 45° from the south-east toward (x, 0, z).
const rayTo = (x: number, z: number, y = 0) => {
  const d = { x: -1, y: -Math.SQRT2, z: -1 };
  const l = Math.hypot(d.x, d.y, d.z);
  const u = { x: d.x / l, y: d.y / l, z: d.z / l };
  return { o: { x: x - u.x * 20, y: y - u.y * 20, z: z - u.z * 20 }, d: u };
};

describe('mend 12: a click on a ripe grower ground gathers it', () => {
  test('a box is met where the ray enters it', () => {
    const { o, d } = rayTo(5.5, 5.5);
    const t = hitBox(o, d, { x: 5, y: -0.05, z: 5 }, { x: 6, y: 0.35, z: 6 });
    expect(t).not.toBeNull();
    expect(t!).toBeGreaterThan(19);
    expect(t!).toBeLessThan(20);
    expect(hitBox(o, d, { x: 9, y: 0, z: 9 }, { x: 10, y: 1, z: 10 })).toBeNull();
  });

  test('the orchard under the click is found among the ripe; a click beside it finds none', () => {
    const orchard = [key(4, 0, 4), key(5, 0, 4), key(4, 0, 5), key(5, 0, 5)];
    const field = [key(12, 0, 12)];
    const ripe = [
      { key: 'orchard@a', kind: 'orchard' as const },
      { key: 'wheat-field@b', kind: 'wheat-field' as const },
    ];
    const feet = (k: string) => (k === 'orchard@a' ? orchard : k === 'wheat-field@b' ? field : null);
    const a = rayTo(5.2, 4.6);
    expect(ripeGroundAt(a.o, a.d, ripe, feet)?.key).toBe('orchard@a');
    const b = rayTo(12.5, 12.5);
    expect(ripeGroundAt(b.o, b.d, ripe, feet)?.key).toBe('wheat-field@b');
    const c = rayTo(8.5, 8.5);
    expect(ripeGroundAt(c.o, c.d, ripe, feet)).toBeNull();
  });

  test('nothing ripe: nothing taken', () => {
    const a = rayTo(5, 5);
    expect(ripeGroundAt(a.o, a.d, [], () => [key(5, 0, 5)])).toBeNull();
  });
});
