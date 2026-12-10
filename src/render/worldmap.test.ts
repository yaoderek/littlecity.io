import { describe, expect, test } from 'vitest';
import { MAP_SCALE, worldMapPixels } from './worldmap';

describe('the flat map of the one world', () => {
  // A 64 world: an island round (20, 32) under the light, another round (48, 32) only seen, the rest unknown.
  const size = 64;
  const height = new Uint8Array(size * size);
  const bytes = new Uint8Array(size * size);
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      if (Math.hypot(x - 20, z - 32) < 6 || Math.hypot(x - 48, z - 32) < 6) height[x + z * size] = 2;
      const d = Math.hypot(x - 20, z - 32);
      bytes[x + z * size] = d < 14 ? 2 : x > 36 && x < 60 && z > 22 && z < 42 ? 1 : 0;
    }
  }
  const px = worldMapPixels({ size, height, bytes, lights: [{ x: 22.5, z: 28.5, great: true }] });
  const W = size * MAP_SCALE;
  const rgb = (x: number, z: number): [number, number, number] => {
    const o = (Math.floor(z * MAP_SCALE) * W + Math.floor(x * MAP_SCALE)) * 4;
    return [px[o]!, px[o + 1]!, px[o + 2]!];
  };
  const sat = ([r, g, b]: [number, number, number]): number => Math.max(r, g, b) - Math.min(r, g, b);

  test('clear land is in colour, clear sea washed blue', () => {
    const land = rgb(19.5, 33.5);
    expect(land[1]).toBeGreaterThan(land[0]);
    const sea = rgb(10.5, 32.5);
    expect(sea[2]).toBeGreaterThan(sea[0] + 40);
  });

  test('seen land is pencil: no colour of its own', () => {
    expect(sat(rgb(48.5, 32.5))).toBeLessThan(40);
  });

  test('the unknown is left open for the pass to cloud over, land and sea alike', () => {
    const alpha = (x: number, z: number): number => px[(Math.floor(z * MAP_SCALE) * W + Math.floor(x * MAP_SCALE)) * 4 + 3]!;
    expect(alpha(5.5, 5.5)).toBe(0);
    expect(alpha(60.5, 60.5)).toBe(0);
    expect(alpha(48.5, 32.5)).toBe(255);
  });

  test('a light is marked warm', () => {
    const l = rgb(22.5, 28.5);
    expect(l[0]).toBeGreaterThan(l[2] + 60);
  });
});
