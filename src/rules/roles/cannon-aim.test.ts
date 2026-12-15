// (World 06) A cannon's rest aim: the nearest open water found ring by ring outward gives exactly what scanning
// every column gave (the free build's guns point as they always did), on random sea and land.
import { afterAll, describe, expect, test } from 'vitest';
import { columnIndex, key, keyX, keyZ, setMapSize, SIZE_X, SIZE_Z, type CellKey } from '@/core/grid';
import type { Terrain } from '@/core/world';
import { aimOf, headingOf, seaAim } from './cannon-aim';

afterAll(() => setMapSize(48));

/** A small seeded stream of numbers in [0, 1). */
function stream(seed: number): () => number {
  let s = seed * 2654435761 >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

/** seaAim as it was before World 06: the nearest open column by scanning the whole map. */
function fullScan(t: Terrain, cell: CellKey): number {
  const cx = keyX(cell), cz = keyZ(cell);
  const open = (x: number, z: number): boolean => t.height[columnIndex(x, z)] === 0;
  let best = Infinity;
  for (let z = 0; z < SIZE_Z; z++) for (let x = 0; x < SIZE_X; x++) if (open(x, z)) best = Math.min(best, Math.hypot(x - cx, z - cz));
  if (best === Infinity) return 8;
  const reach = best + 3, r = Math.ceil(reach);
  let sx = 0, sz = 0;
  for (let z = Math.max(0, cz - r); z <= Math.min(SIZE_Z - 1, cz + r); z++)
    for (let x = Math.max(0, cx - r); x <= Math.min(SIZE_X - 1, cx + r); x++) {
      const d = Math.hypot(x - cx, z - cz);
      if (d === 0 || d > reach || !open(x, z)) continue;
      const w = 1 / (d * d * d);
      sx += ((x - cx) / d) * w;
      sz += ((z - cz) / d) * w;
    }
  return Math.hypot(sx, sz) < 1e-9 ? 8 : aimOf(headingOf(sx, sz));
}

describe('a cannon aims at the nearest open water', () => {
  test.each([48, 96])('ring by ring gives what a full scan gave (%i map)', (n) => {
    setMapSize(n);
    for (let seed = 1; seed <= 12; seed++) {
      const r = stream(seed);
      const land = 0.5 + seed / 26;
      const height = new Uint8Array(n * n).map(() => (r() < land ? 1 + Math.floor(r() * 3) : 0));
      if (seed === 12) height.fill(2);
      const t: Terrain = { seed, height, material: new Uint8Array(n * n) };
      for (let i = 0; i < 30; i++) {
        const c = key(Math.floor(r() * n), 2, Math.floor(r() * n));
        expect(seaAim(t, c), `seed ${seed} at ${keyX(c)},${keyZ(c)}`).toBe(fullScan(t, c));
      }
    }
  });
});
