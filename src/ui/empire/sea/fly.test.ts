// Fly mode over Empire's sea (design 8.5): where the eye may go, and where the builder's view lands.
import { describe, expect, test } from 'vitest';
import { REGION } from '@/empire/api';
import { flyableRegions, nearestLand } from './fly';

describe('where the eye may fly', () => {
  test('the known sea, and the focus even if it is not inked', () => {
    expect(flyableRegions({ at: 312, inked: [311, 312, 313] }, true).sort()).toEqual([311, 312, 313]);
    expect(flyableRegions({ at: 400, inked: [312] }, true).sort()).toEqual([312, 400]);
  });
  test('in a raid, the island being raided alone (the player may not leave it)', () => {
    expect(flyableRegions({ at: 312, inked: [311, 312, 313] }, false)).toEqual([312]);
  });
});

describe('where the builder’s view lands', () => {
  const height = new Array<number>(REGION * REGION).fill(0);
  for (let z = 20; z < 28; z++) for (let x = 30; x < 36; x++) height[x + z * REGION] = 2;
  const corner = { sx: 480, sz: 960 };
  test('over the land of the island nearest the eye', () => {
    const l = nearestLand(height, corner, { sx: 480 + 10, sz: 960 + 24 })!;
    expect(l.sx).toBe(480 + 30.5);
    expect(l.sz).toBeGreaterThanOrEqual(960 + 20);
    expect(l.sz).toBeLessThan(960 + 28);
    expect(l.h).toBe(2);
  });
  test('right under the eye when it is over land', () => {
    const l = nearestLand(height, corner, { sx: 480 + 32.5, sz: 960 + 22.5 })!;
    expect([l.sx, l.sz]).toEqual([480 + 32.5, 960 + 22.5]);
  });
  test('nowhere in a region of open water', () => {
    expect(nearestLand(new Array<number>(REGION * REGION).fill(0), corner, { sx: 500, sz: 980 })).toBeNull();
  });
});
