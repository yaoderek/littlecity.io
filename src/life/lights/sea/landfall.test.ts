// Landfall's small rules (Sea, order 04): a click on ground under the mist is answered "Light it first".

import { describe, expect, it } from 'vitest';
import { CELL_H } from '@/core/grid';
import { addLines } from '@/i18n';
import { groundUnder, underMist } from './landfall';
import lines from './landfall.lines';

addLines(lines.byLang);

// A 6 by 6 world: water but for a hill two cells high at (2, 3) and a beach one cell high at (4, 1).
const size = 6;
const height = new Uint8Array(size * size);
height[2 + 3 * size] = 2;
height[4 + 1 * size] = 1;
const ground = { size, height };
// (The mist as the finds' host reads it: 0 unknown, 1 seen, 2 clear. Here the beach is lit, the hill is not.)
const mist = (x: number, z: number): number => (x === 4 && z === 1 ? 2 : x === 2 && z === 3 ? 1 : 0);
const down = { x: 0, y: -1, z: 0 };

describe('the tag on misted ground', () => {
  it('a click comes down on the land column under it, at its top', () => {
    expect(groundUnder({ x: 2.5, y: 20, z: 3.5 }, down, ground)).toMatchObject({ x: 2, z: 3, y: 2 * CELL_H });
    expect(groundUnder({ x: 4.5, y: 20, z: 1.5 }, down, ground)).toMatchObject({ x: 4, z: 1, y: CELL_H });
    // A slanting ray meets the hill's top, not the column behind it.
    const d = { x: 0.6, y: -0.8, z: 0 };
    const o = { x: 2.5 - 0.6 * 10, y: 2 * CELL_H + 8, z: 3.5 };
    expect(groundUnder(o, d, ground)).toMatchObject({ x: 2, z: 3 });
  });

  it('the sea, the sky and what lies off the world are no ground', () => {
    expect(groundUnder({ x: 0.5, y: 20, z: 0.5 }, down, ground)).toBeNull();
    expect(groundUnder({ x: 2.5, y: 20, z: 3.5 }, { x: 0, y: 1, z: 0 }, ground)).toBeNull();
    expect(groundUnder({ x: 40, y: 20, z: 40 }, down, ground)).toBeNull();
  });

  it('misted ground (unknown or only seen) is answered "Light it first"; lit ground is not', () => {
    const said = (x: number, z: number): string | null => {
      const g = groundUnder({ x: x + 0.5, y: 20, z: z + 0.5 }, down, ground);
      return g && underMist(mist(g.x, g.z)) ? lines.line('landfall.light-first') : null;
    };
    expect(said(2, 3)).toBe('Light it first');
    expect(said(4, 1)).toBeNull();
    expect(said(0, 0)).toBeNull();
    expect(underMist(0)).toBe(true);
    expect(underMist(1)).toBe(true);
    expect(underMist(2)).toBe(false);
  });
});
