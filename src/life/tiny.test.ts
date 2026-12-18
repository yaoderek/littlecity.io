import { afterEach, expect, test } from 'vitest';
import type { LifeStage } from './api';
import { setTinyCull, TINY_PX, TINY_SIZE, tinyAt, tinyKind } from './tiny';

const stage = (scale: number | null, at = 0): LifeStage => ({ instance: () => null, spawn: () => { throw new Error('no'); }, spawnMesh: () => { throw new Error('no'); }, liftStructure: () => null, socket: () => null, pixelScale: () => scale, pixelsAt: () => at });

afterEach(() => setTinyCull(false));

test('(Platform 31) a gull under a few pixels is tiny; off (the Free game) nothing is', () => {
  const gull = TINY_SIZE.gull!;
  expect(tinyKind(stage(1), gull)).toBe(false);
  setTinyCull(true);
  expect(tinyKind(stage((TINY_PX / gull) * 0.9), gull)).toBe(true);
  expect(tinyKind(stage((TINY_PX / gull) * 1.1), gull)).toBe(false);
  // At an eye each thing by its own distance.
  expect(tinyKind(stage(null), gull)).toBe(null);
  expect(tinyAt(stage(null, 1), gull, 0, 0, 0)).toBe(true);
  expect(tinyAt(stage(null, 40), gull, 0, 0, 0)).toBe(false);
});
