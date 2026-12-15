// The sea stack and arch (World card K2): sheer land up to 10 (the highest the ground is drawn), the arch's passage open water a hull sails under,
// nothing grown under the arch (no post the game would draw), the birds' white on the tops.

import { describe, expect, it } from 'vitest';
import { key, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { placedInfo } from '@/core/kinds';
import { OVERHEAD } from '@/empire/voyage/solid';
import { onOwnMap } from '../../wonders/kit';
import { make, PASSAGE } from './stack.place';

/** Solid pieces (not arches, not docks) standing on nothing and beside nothing that stands (src/resolve/supports.ts S3). */
function posts(p: ReturnType<typeof make>): { x: number; y: number; z: number }[] {
  return onOwnMap(p.across, () => {
    const blocks = new Map<CellKey, string>(p.blocks.map(([c, b]) => [c, b.kind]));
    const ground = (x: number, z: number): number => (x < 0 || z < 0 || x >= p.across || z >= p.across ? 0 : p.height[x + z * p.across]!);
    const solidAt = (x: number, y: number, z: number): boolean => y < ground(x, z) || placedInfo((blocks.get(key(x, y, z)) ?? 'tree') as never).solid;
    const grounded = (x: number, y: number, z: number): boolean => y <= ground(x, z) || solidAt(x, y - 1, z);
    const out: { x: number; y: number; z: number }[] = [];
    for (const [c, kind] of blocks) {
      if (!placedInfo(kind as never).solid) continue;
      const x = keyX(c), y = keyY(c), z = keyZ(c);
      if (grounded(x, y, z)) continue;
      if ([[0, -1], [1, 0], [0, 1], [-1, 0]].some(([dx, dz]) => solidAt(x + dx!, y, z + dz!) && grounded(x + dx!, y, z + dz!))) continue;
      out.push({ x, y, z });
    }
    return out;
  });
}

describe('the sea stack', () => {
  for (const v of [0, 1]) {
    const p = make(v, 1234);
    it(`variant ${v}: sheer land up to 10, 6 to 14 across a stack, birds' white on top, no post`, () => {
      expect(Math.max(...p.height)).toBe(PASSAGE.land);
      expect(p.blocks.some(([, b]) => b.kind === 'marble' && b.color === 0)).toBe(true);
      expect(p.marks.some((m) => m.kind === 'pier')).toBe(true);
      expect(posts(p)).toEqual([]);
      // Each stack's widest row of high land is 6 to 14.
      let widest = 0;
      for (let z = 0; z < p.across; z++) {
        let run = 0;
        for (let x = 0; x < p.across; x++) {
          run = p.height[x + z * p.across]! >= PASSAGE.land - 1 ? run + 1 : 0;
          widest = Math.max(widest, run);
        }
      }
      expect(widest).toBeGreaterThanOrEqual(6);
      expect(widest).toBeLessThanOrEqual(14);
    });
  }

  it('variant 1: an arch over open water, its passage clear the whole way, nothing under OVERHEAD over it', () => {
    const p = make(1, 1234);
    for (let z = 0; z < p.across; z++) for (let x = PASSAGE.x0; x <= PASSAGE.x1; x++) expect(p.height[x + z * p.across], `${x},${z}`).toBe(0);
    const over = onOwnMap(p.across, () =>
      p.blocks.filter(([c]) => keyX(c) >= PASSAGE.x0 && keyX(c) <= PASSAGE.x1).map(([c]) => ({ y: keyY(c), z: keyZ(c) })),
    );
    expect(over.length).toBeGreaterThan(40);
    expect(Math.min(...over.map((b) => b.y))).toBeGreaterThanOrEqual(OVERHEAD);
    // Joined: the crown's column holds stone over the passage's middle.
    expect(over.some((b) => b.y === PASSAGE.top - 1)).toBe(true);
  });
});
