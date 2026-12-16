// (Platform 17) What is near each column, worked out with the open sea skipped, is what the whole look round gave.
import { describe, expect, test } from 'vitest';
import { chartWorld, COVER, type WorldMapInput } from './worldmap';

/** The look round every column, as it was before Platform 17 (the reference). */
function nearBefore(input: WorldMapInput): Uint8Array {
  const { size, height, cover } = input;
  const near = new Uint8Array(size * size);
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      let f = 0;
      const l0 = height[x + z * size]! > 0, h0 = height[x + z * size]!;
      for (let dz = -2; dz <= 2; dz++) {
        for (let dx = -2; dx <= 2; dx++) {
          const xx = x + dx, zz = z + dz;
          if (xx < 0 || zz < 0 || xx >= size || zz >= size) {
            if (l0) f |= 1;
            continue;
          }
          const i = xx + zz * size;
          if (height[i]! > 0 !== l0) f |= 1;
          if (Math.abs(dx) > 1 || Math.abs(dz) > 1) continue;
          if (height[i] !== h0 && height[i]! > 0 && h0 > 0) f |= 2;
          const k = cover ? cover[i]! : 0;
          if (k === COVER.roof) f |= 4;
          else if (k === COVER.path) f |= 8;
          else if (k === COVER.field) f |= 16;
          else if (k === COVER.tree) f |= 32;
        }
      }
      near[x + z * size] = f;
    }
  }
  return near;
}

function world(size: number, seed: number, withCover: boolean): WorldMapInput {
  let s = seed;
  const r = (): number => ((s = (Math.imul(s, 1103515245) + 12345) | 0) >>> 8) / 16777216;
  const height = new Uint8Array(size * size), cover = new Uint8Array(size * size);
  // Islands of every size, some on the map's edge; things standing on land and a few over the water (piers).
  for (let n = 0; n < 12; n++) {
    const cx = r() * size, cz = r() * size, rad = 1 + r() * 9, h = 1 + Math.floor(r() * 5);
    for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) if (Math.hypot(x - cx, z - cz) < rad) height[x + z * size] = h + (Math.hypot(x - cx, z - cz) < rad / 2 ? 1 : 0);
  }
  if (withCover) for (let i = 0; i < size * size; i++) if (r() < 0.04) cover[i] = Math.floor(r() * 6);
  return { size, height, ...(withCover ? { cover } : {}) };
}

describe('what is near each column', () => {
  test('the same as the whole look round, with and without cover, on several worlds', () => {
    for (const seed of [1, 2, 3, 7, 11]) for (const withCover of [false, true]) {
      const input = world(96, seed, withCover);
      expect(chartWorld(input).near).toEqual(nearBefore(input));
    }
  });
  test('the same where a change is worked out in its rect only', () => {
    const a = world(96, 5, true);
    const b = { ...a, height: Uint8Array.from(a.height as Uint8Array), cover: Uint8Array.from(a.cover as Uint8Array) };
    for (let z = 40; z < 47; z++) for (let x = 0; x < 6; x++) b.height[x + z * 96] = 3;
    b.cover[50 + 50 * 96] = COVER.roof;
    expect(chartWorld(b, chartWorld(a)).near).toEqual(nearBefore(b));
  });
});
