import { describe, expect, test } from 'vitest';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { keptLook, WORLD, zoomedLook } from './world-map';

describe('the world map at the helm (Home 31)', () => {
  test('a look stays on the world, never nearer than its nearest nor wider than the world', () => {
    expect(keptLook({ x: 0, z: EMPIRE_SIZE, span: 200 })).toEqual({ x: 100, z: EMPIRE_SIZE - 100, span: 200 });
    expect(keptLook({ x: 5, z: 5, span: 1e6 })).toEqual({ x: EMPIRE_SIZE / 2, z: EMPIRE_SIZE / 2, span: EMPIRE_SIZE });
    expect(keptLook({ x: 300, z: 300, span: 1 }).span).toBe(WORLD.near);
  });
  test('the wheel keeps the point under the pointer where it is', () => {
    const l = { x: 500, z: 500, span: 400 }, n = zoomedLook(l, 0.5, 0.25, -0.25);
    expect(n.span).toBe(200);
    expect(n.x + 0.25 * n.span).toBeCloseTo(l.x + 0.25 * l.span);
    expect(n.z - 0.25 * n.span).toBeCloseTo(l.z - 0.25 * l.span);
  });
});
