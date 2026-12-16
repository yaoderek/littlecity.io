import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { chartPainter, chartWorld, COAST_AT, COVER, coverOf, dirtyRect, MAP_SCALE, mapScale, worldMapPixels } from './worldmap';

describe('the map of the one world', () => {
  // A 64 world: an island round (20, 32) two high with a hill three higher, a river across it, a wood, a
  // house; another island round (48, 32); the rest sea.
  const size = 64;
  const height = new Uint8Array(size * size);
  const material = new Uint8Array(size * size).fill(2);
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const i = x + z * size;
      if (Math.hypot(x - 20, z - 32) < 9 || Math.hypot(x - 48, z - 32) < 6) height[i] = 2;
      if (Math.hypot(x - 17, z - 29) < 3) height[i] = 5;
      if (x === 26 && z > 20 && z < 45) {
        height[i] = 0;
        material[i] = 4;
      }
      if (height[i] === 0 && material[i] !== 4) material[i] = 0;
    }
  }
  const cover = new Uint8Array(size * size);
  for (let z = 34; z < 38; z++) for (let x = 14; x < 19; x++) cover[x + z * size] = COVER.tree;
  cover[22 + 30 * size] = COVER.roof;
  const px = worldMapPixels({ size, height, material, cover });
  const W = size * MAP_SCALE;
  const rgb = (x: number, z: number): [number, number, number] => {
    const o = (Math.floor(z * MAP_SCALE) * W + Math.floor(x * MAP_SCALE)) * 4;
    return [px[o]!, px[o + 1]!, px[o + 2]!];
  };

  test('alpha holds the smoothed land (for the coast\'s ink): all land well inside, none well out to sea', () => {
    const a = (x: number, z: number): number => px[(Math.floor(z * MAP_SCALE) * W + Math.floor(x * MAP_SCALE)) * 4 + 3]!;
    expect(a(21.5, 36.5)).toBe(255);
    expect(a(3.5, 3.5)).toBe(0);
  });

  test('land is green, the sea blue and deeper away from the coast', () => {
    const land = rgb(21.5, 36.5);
    expect(land[1]).toBeGreaterThan(land[0]);
    expect(land[1]).toBeGreaterThan(land[2]);
    const near = rgb(10.2, 32.5), far = rgb(3.5, 3.5);
    expect(near[2]).toBeGreaterThan(near[0] + 30);
    expect(far[2]).toBeGreaterThan(far[0] + 30);
    expect(far[0] + far[1] + far[2]).toBeLessThan(near[0] + near[1] + near[2]);
  });

  test('the river is water through the land', () => {
    const r = rgb(26.5, 32.5);
    expect(r[2]).toBeGreaterThan(r[0] + 30);
  });

  test('a hill is a terrace lighter, with a contour line at its foot', () => {
    const low = rgb(23.5, 36.5), high = rgb(17.5, 29.5);
    expect(high[0] + high[1] + high[2]).toBeGreaterThan(low[0] + low[1] + low[2]);
    // Along a line from the hilltop out, somewhere it is darker than both sides (the contour).
    let darkest = 999;
    for (let x = 17.5; x < 23; x += 1 / MAP_SCALE) darkest = Math.min(darkest, rgb(x, 29.5).reduce((a, b) => a + b));
    expect(darkest).toBeLessThan(low[0] + low[1] + low[2] - 40);
  });

  test('woods are darker leaves; a building is a roof, not grass', () => {
    const wood = rgb(16.5, 36.5), grass = rgb(21.5, 36.5);
    expect(wood[0] + wood[1] + wood[2]).toBeLessThan(grass[0] + grass[1] + grass[2]);
    const roof = rgb(22.5, 30.3);
    expect(Math.abs(roof[1] - grass[1]) + Math.abs(roof[0] - grass[0])).toBeGreaterThan(40);
  });

  test('painted a few rows at a time, the map is the same as painted at once', () => {
    const p = chartPainter(chartWorld({ size, height, material, cover }));
    let frames = 0;
    while (!p.step(16)) frames++;
    expect(frames).toBe(W / 16 - 1);
    expect(p.out).toEqual(px);
  });

  test('a change is painted again only round where it is, and comes out as a whole repaint would', () => {
    const a = { size, height, material, cover };
    const cover2 = cover.slice();
    cover2[40 + 30 * size] = COVER.roof;
    const b = { size, height, material, cover: cover2 };
    const r = dirtyRect(a, b)!;
    expect(r).toEqual([37, 27, 44, 34]);
    expect(dirtyRect(a, { ...a, cover: cover.slice() })).toBeNull();
    const out = new Uint8ClampedArray(px);
    const p = chartPainter(chartWorld(b), out, r);
    while (!p.step(64));
    expect(out).toEqual(worldMapPixels(b));
  });

  test('painted for a rect alone (as the worker paints, Platform 17b): the same pixels as that rect of the whole map', () => {
    const r: [number, number, number, number] = [12, 25, 30, 41];
    const p = chartPainter(chartWorld({ size, height, material, cover }), undefined, r, true);
    while (!p.step(64));
    const w = (r[2] - r[0]) * MAP_SCALE, h = (r[3] - r[1]) * MAP_SCALE;
    expect(p.out.length).toBe(w * h * 4);
    for (let y = 0; y < h; y++) {
      const o = ((r[1] * MAP_SCALE + y) * W + r[0] * MAP_SCALE) * 4;
      expect(p.out.subarray(y * w * 4, (y + 1) * w * 4)).toEqual(px.subarray(o, o + w * 4));
    }
  });

  test('worked out from the world before, only where it changed: the same as worked out afresh (Platform 16)', () => {
    const a = { size, height, material, cover };
    const before = chartWorld(a);
    // Something built at the island's edge, a wood cleared, and (a new height array) land raised out of the sea.
    const cover2 = cover.slice();
    cover2[28 + 32 * size] = COVER.roof;
    for (let x = 14; x < 19; x++) cover2[x + 36 * size] = 0;
    const height2 = height.slice();
    for (let z = 10; z < 13; z++) for (let x = 40; x < 44; x++) height2[x + z * size] = 2;
    for (const b of [{ ...a, cover: cover2 }, { ...a, cover: cover2, height: height2 }, { ...a, cover: cover.slice() }]) {
      const was = chartWorld(b, before);
      const fresh = chartWorld(b);
      expect(was.near).toEqual(fresh.near);
      const out = new Uint8ClampedArray(px);
      const p = chartPainter(was, out, dirtyRect(a, b) ?? undefined);
      while (!p.step(64));
      if (b.height === height) expect(out).toEqual(worldMapPixels(b));
    }
  });

  test('a big chart is painted at 4 a column: the same picture a step further back (Platform 17b)', () => {
    expect(mapScale(1024)).toBe(4);
    expect(mapScale(512)).toBe(MAP_SCALE);
    // The same islands in the corner of a 640 chart.
    const big = 640, S = mapScale(big), BW = big * S;
    const h = new Uint8Array(big * big), m = new Uint8Array(big * big), cv = new Uint8Array(big * big);
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        h[x + z * big] = height[x + z * size]!;
        m[x + z * big] = material[x + z * size]!;
        cv[x + z * big] = cover[x + z * size]!;
      }
    }
    const p = chartPainter(chartWorld({ size: big, height: h, material: m, cover: cv }), undefined, [0, 0, size - 2, size - 2]);
    while (!p.step(256));
    expect(p.out.length).toBe(BW * BW * 4);
    // Each pixel against the mean of the four of the 8-a-column picture it covers.
    let diff = 0, n = 0;
    for (let y = 0; y < (size - 2) * S; y++) {
      for (let x = 0; x < (size - 2) * S; x++) {
        for (let k = 0; k < 3; k++) {
          let mean = 0;
          for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) mean += px[((2 * y + j) * W + 2 * x + i) * 4 + k]!;
          diff += Math.abs(p.out[(y * BW + x) * 4 + k]! - mean / 4);
          n++;
        }
      }
    }
    expect(diff / n).toBeLessThan(1.5);
  });

  test('the coast is smoothed off the square columns: a corner is rounded, a stair is no stair', () => {
    // Alpha holds the smoothed land: at a square corner of land (the island's top-right is round, but any
    // convex corner), the pixel at the very corner is sea.
    const h = new Uint8Array(size * size);
    for (let z = 20; z < 40; z++) for (let x = 20; x < 40; x++) h[x + z * size] = 1;
    const q = worldMapPixels({ size, height: h });
    const a = (x: number, z: number): number => q[(Math.floor(z * MAP_SCALE) * W + Math.floor(x * MAP_SCALE)) * 4 + 3]! / 255;
    expect(a(30, 20.2)).toBeGreaterThan(COAST_AT);
    expect(a(20.1, 20.1)).toBeLessThan(COAST_AT);
    expect(a(30, 19.6)).toBeLessThan(COAST_AT);
  });

  test('what stands on a column: a roof over a tree over a path', () => {
    const kinds = new Map<number, string>([
      [key(3, 1, 4), 'tree'],
      [key(3, 2, 4), 'house'],
      [key(5, 1, 5), 'tree'],
      [key(6, 1, 6), 'fence'],
    ]);
    const floors = new Map<number, string>([
      [key(5, 1, 5), 'path'],
      [key(7, 1, 7), 'field'],
    ]);
    const { cover: c, tone } = coverOf(16, kinds, floors, new Map([[key(3, 2, 4), 'house@1']]));
    expect(c[3 + 4 * 16]).toBe(COVER.roof);
    expect(c[5 + 5 * 16]).toBe(COVER.tree);
    expect(c[6 + 6 * 16]).toBe(COVER.none);
    expect(c[7 + 7 * 16]).toBe(COVER.field);
    expect(tone[3 + 4 * 16]).toBeLessThan(5);
  });

});
