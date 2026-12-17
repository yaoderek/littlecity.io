// (World 12) The harbour home on seeds 1 to 12, the landing a new Empire gets (landing 6), read from the ground alone:
//
//   the bay      a big bay of calm water off the wreck's shore, wrapped round by the island (a C: land on most bearings
//                from its middle), room inside for a fleet at anchor, and a way out to the open sea a galleon fits
//                (seven columns clear all the way)
//   its shore    sand at the lowest level round its inner curve
//   the island   flat by the fire (the first fire's light, FIRE_START_REACH: the lowest two levels only, mostly the
//                lowest), every column of it within a tethered house's light of the fire
//   the wreck    on the bay's sand, the fire on grass, a sound landing for the first ten minutes (`goodLanding`)
//   the yard     a shipyard of every tier (Sea 24: slip, shed, long slip, quay, loft) fits in the first fire's light,
//                its slip out into the bay
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { keyX, keyZ, setMapSize } from '@/core/grid';
import { MAT } from '@/core/world';
import { SMALL_REACH, TETHER } from '@/empire/light';
import { FIRE_START_REACH } from '@/empire/lights/home/tuning';
import { goodLanding } from '@/app/lights';
import { lies, layBeach } from '@/life/lights/beach';
import { planYard } from '@/ui/lights/guide/yard-plan';
import { MAT_RIVER } from '@/terrain/terrain2';
import { NEAR_SIZE } from './chart';
import { generateLanding, LANDING } from './empire-world';

afterAll(() => setMapSize(48));

const N = NEAR_SIZE;
const SEEDS = Array.from({ length: 12 }, (_, i) => i + 1);

function read(seed: number) {
  const land = generateLanding(seed, { landing: LANDING });
  const h = land.terrain.height, m = land.terrain.material;
  const { fire, cove } = land.landing;
  const H = (x: number, z: number): number => (x < 0 || z < 0 || x >= N || z >= N ? 0 : h[x + z * N]!);
  const sea = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < N && z < N && H(x, z) === 0 && m[x + z * N] !== MAT_RIVER;
  // The home island: the land joined to the fire.
  const home = new Set<number>([fire.x + fire.z * N]);
  for (const q = [fire.x + fire.z * N]; q.length; ) {
    const c = q.pop()!;
    for (const d of [-1, 1, -N, N]) {
      if (h[c + d]! === 0 || home.has(c + d)) continue;
      home.add(c + d);
      q.push(c + d);
    }
  }
  const homeAt = (x: number, z: number): boolean => home.has(x + z * N);
  /** Of 16 bearings from a column, how many meet the home island within `r`. */
  const wrapped = (x: number, z: number, r: number, k = 16): number => {
    let n = 0;
    for (let i = 0; i < k; i++) {
      const a = (i / k) * Math.PI * 2;
      for (let t = 1; t <= r; t += 0.5)
        if (homeAt(Math.floor(x + 0.5 + Math.cos(a) * t), Math.floor(z + 0.5 + Math.sin(a) * t))) {
          n++;
          break;
        }
    }
    return n;
  };
  // The bay: water joined to the cove that the island wraps (land on 11 of 16 bearings within 34).
  const bay = new Set<number>();
  for (const q = [cove.x + cove.z * N]; q.length; ) {
    const c = q.pop()!;
    if (bay.has(c)) continue;
    const x = c % N, z = (c - x) / N;
    if (!sea(x, z) || wrapped(x, z, 34) < 11) continue;
    bay.add(c);
    q.push(c - 1, c + 1, c - N, c + N);
  }
  return { land, h, m, fire, cove, H, sea, home, homeAt, wrapped, bay };
}

/** Chebyshev distance from a water column to the nearest land, up to `cap`. */
function clear(H: (x: number, z: number) => number, x: number, z: number, cap: number): number {
  for (let r = 1; r <= cap; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if ((Math.abs(dx) === r || Math.abs(dz) === r) && H(x + dx, z + dz) > 0) return r - 1;
  return cap;
}

describe('the harbour home (World 12)', () => {
  test.each(SEEDS)('seed %i: a big C-shaped bay, room for a fleet, a mouth a galleon sails out of', (seed) => {
    const { bay, H, sea, wrapped, fire } = read(seed);
    expect(bay.size, 'the bay').toBeGreaterThanOrEqual(550);
    let x0 = N, z0 = N, x1 = 0, z1 = 0, sx = 0, sz = 0;
    for (const c of bay) {
      const x = c % N, z = (c - x) / N;
      [x0, z0, x1, z1] = [Math.min(x0, x), Math.min(z0, z), Math.max(x1, x), Math.max(z1, z)];
      sx += x;
      sz += z;
    }
    expect(Math.min(x1 - x0, z1 - z0) + 1, 'across').toBeGreaterThanOrEqual(22);
    // A C: from the bay's middle the island lies on at least 21 of 32 bearings (about 240 degrees round).
    const mid = { x: Math.round(sx / bay.size), z: Math.round(sz / bay.size) };
    expect(wrapped(mid.x, mid.z, 40, 32), 'wrapped').toBeGreaterThanOrEqual(21);
    // Anchorage: water four columns clear of any shore, for four or five ships riding at anchor.
    let room = 0;
    for (const c of bay) if (clear(H, c % N, (c - (c % N)) / N, 4) >= 4) room++;
    expect(room, 'room at anchor').toBeGreaterThanOrEqual(150);
    // The way out: from the bay's middle to the open sea far off, every column three clear of land (seven wide).
    let deepest = -1, best = -1;
    for (const c of bay) {
      const d = clear(H, c % N, (c - (c % N)) / N, 8);
      if (d > best) [best, deepest] = [d, c];
    }
    const seen = new Set<number>([deepest]);
    let out = false;
    for (const q = [deepest]; q.length && !out; ) {
      const c = q.shift()!;
      const x = c % N, z = (c - x) / N;
      if (Math.hypot(x - fire.x, z - fire.z) > 60) out = true;
      for (const d of [-1, 1, -N, N]) {
        const e = c + d, ex = e % N, ez = (e - ex) / N;
        if (seen.has(e) || !sea(ex, ez) || clear(H, ex, ez, 3) < 3) continue;
        seen.add(e);
        q.push(e);
      }
    }
    expect(out, 'a galleon sails out').toBe(true);
  });

  test.each(SEEDS)('seed %i: flat by the fire, sand round the bay, the whole island within a town’s reach of the fire', (seed) => {
    const { home, h, m, bay, fire } = read(seed);
    let near = 0, low = 0, lowest = 0, far = 0;
    for (const c of home) {
      const x = c % N, z = (c - x) / N, d = Math.hypot(x - fire.x, z - fire.z);
      far = Math.max(far, d);
      if (d > FIRE_START_REACH) continue;
      near++;
      if (h[c]! <= 2) low++;
      if (h[c] === 1) lowest++;
    }
    expect(low / near, 'the lowest two levels by the fire').toBeGreaterThanOrEqual(0.97);
    expect(lowest / near, 'mostly the lowest').toBeGreaterThanOrEqual(0.6);
    expect(far, 'within a tethered house’s light').toBeLessThanOrEqual(TETHER + SMALL_REACH);
    let shore = 0, sand = 0;
    for (const c of home) {
      if (![c - 1, c + 1, c - N, c + N].some((n) => bay.has(n))) continue;
      shore++;
      if (h[c] === 1 && m[c] === MAT.sand) sand++;
    }
    expect(sand / shore, 'sand round the bay').toBeGreaterThanOrEqual(0.85);
  });

  test.each(SEEDS)('seed %i: the wreck on the bay’s sand, a sound landing, a shipyard of every tier in the first light', (seed) => {
    const { land, h, m, fire, bay, H, sea } = read(seed);
    expect(m[fire.x + fire.z * N]).toBe(MAT.grass);
    const wreck = layBeach(land.terrain, land.landing, seed).wreck;
    expect(lies(land.terrain, wreck)).toEqual({ grass: 0, wet: 0, river: 0 });
    // Beside the bay: bay water within three columns of the hull's middle.
    let byBay = false;
    for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) if (bay.has(Math.floor(wreck.x) + dx + (Math.floor(wreck.z) + dz) * N)) byBay = true;
    expect(byBay, 'the wreck by the bay').toBe(true);
    expect(goodLanding(seed)).toEqual([]);
    const trees = new Set<number>();
    for (const k of land.blocks.keys()) trees.add(keyX(k) + keyZ(k) * N);
    const yard = planYard(
      { water: sea, level: H, free: (x, z) => !trees.has(x + z * N), may: (x, z) => Math.hypot(x - fire.x, z - fire.z) <= FIRE_START_REACH, dock: () => false },
      fire,
    );
    expect(yard, 'a yard fits').not.toBeNull();
    for (const c of [...yard!.parts.slip.cols, ...yard!.parts.long.cols]) expect(bay.has(c.x + c.z * N), 'the slip runs into the bay').toBe(true);
    for (const part of ['shed', 'loft'] as const) expect(yard!.parts[part].y).toBe(h[yard!.parts[part].cols[0]!.x + yard!.parts[part].cols[0]!.z * N]);
  });
});
