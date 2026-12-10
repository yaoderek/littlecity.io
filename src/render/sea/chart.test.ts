import { describe, expect, test } from 'vitest';
import { REGION, SEA_REGIONS } from '@/empire/api';
import { MASK_TEXELS, MIST_DEPTH, mistField } from './chart';
import { CHART_COLS, CHART_MARGIN } from './chart-space';

describe('the mist on the water', () => {
  const home = 12 + 12 * SEA_REGIONS;
  const inked = new Set([home, home + 1]);
  const field = mistField((id) => inked.has(id));
  const at = (sx: number, sz: number): number => {
    const n = MASK_TEXELS, cols = CHART_COLS / n;
    const i = Math.floor((sx + CHART_MARGIN) / cols), j = Math.floor((sz + CHART_MARGIN) / cols);
    return field[j * n + i]!;
  };

  test('nothing of a known region is under it, to its very edge', () => {
    for (const id of inked) {
      const x0 = (id % SEA_REGIONS) * REGION, z0 = Math.floor(id / SEA_REGIONS) * REGION;
      for (let z = 0; z < REGION; z += 3) for (let x = 0; x < REGION; x += 3) expect(at(x0 + x + 0.5, z0 + z + 0.5)).toBe(1);
    }
  });

  test('one soft gradient: it thickens away from the known sea and is whole a little way past it', () => {
    const x0 = 12 * REGION, z = 12 * REGION + 24;
    let last = 1;
    for (let d = 0; d < MIST_DEPTH * 1.6; d += 4) {
      const v = at(x0 - d - 0.5, z);
      expect(v).toBeLessThanOrEqual(last + 1e-6);
      last = v;
    }
    expect(at(x0 - MIST_DEPTH * 1.5, z)).toBe(0);
  });
});
