// The chart's wonders (World 03): each built whole for its slot, its light a lantern at the top of a lighthouse,
// within the sky, and standing as built (nothing grows a post to the sea it was not built with).
import { describe, expect, test } from 'vitest';
import { key, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { placedInfo } from '@/core/kinds';
import { slotOf } from '@/world/big/chart';
import type { Wonder } from '@/world/big/wonders';
import { onOwnMap } from './kit';
import { makeSkyVillage } from './sky-village';
import { makeUpsideDown } from './upside-down';

/**
 * The solid pieces (not arches, not docks) that stand on nothing and hang from nothing that stands: the game
 * would draw a post under each, down to the sea or the ground (src/resolve/supports.ts S3). A step of a stair
 * (a block with stairs on it) may: a winding stair stands on its posts.
 */
export function posts(w: Wonder): { x: number; y: number; z: number; kind: string }[] {
  return onOwnMap(w.across, () => {
    const blocks = new Map<CellKey, string>(w.blocks.map(([c, b]) => [c, b.kind]));
    const ground = (x: number, z: number): number => (x < 0 || z < 0 || x >= w.across || z >= w.across ? 0 : w.height[x + z * w.across]!);
    const solidAt = (x: number, y: number, z: number): boolean => {
      const k = blocks.get(key(x, y, z));
      return k !== undefined && placedInfo(k as never).solid;
    };
    const grounded = (x: number, y: number, z: number): boolean => y <= ground(x, z) || solidAt(x, y - 1, z) || (blocks.get(key(x, y, z)) === 'windmill' && blocks.get(key(x, y - 1, z)) === 'windmill');
    const out: { x: number; y: number; z: number; kind: string }[] = [];
    for (const [c, kind] of blocks) {
      if (kind === 'arch' || kind === 'dock' || !placedInfo(kind as never).solid) continue;
      const x = keyX(c), y = keyY(c), z = keyZ(c);
      if (grounded(x, y, z) || blocks.get(key(x, y + 1, z)) === 'stairs') continue;
      if ([[0, -1], [1, 0], [0, 1], [-1, 0]].some(([dx, dz]) => solidAt(x + dx!, y, z + dz!) && grounded(x + dx!, y, z + dz!))) continue;
      out.push({ x, y, z, kind });
    }
    return out;
  });
}

const kindAt = (w: Wonder, x: number, y: number, z: number): string | undefined =>
  onOwnMap(w.across, () => w.blocks.find(([c]) => c === key(x, y, z))?.[1].kind);

describe.each([
  ['upside-down', makeUpsideDown],
  ['sky-village', makeSkyVillage],
] as const)('%s', (id, make) => {
  const w = make();
  test('is built for its slot, its light at its top, under the sky', () => {
    expect(w.across).toBe(slotOf(id)!.across);
    expect(kindAt(w, w.light.x, w.light.y, w.light.z)).toBe('lighthouse');
    expect(w.top).toBeLessThan(64);
    expect(w.top).toBeGreaterThanOrEqual(w.light.y);
    expect(w.top - w.light.y).toBeLessThanOrEqual(2);
    console.log(`${id}: ${w.blocks.length} blocks, top ${w.top}, light at level ${w.light.y}`);
  });
  test('stands as built: no post the game would draw under a piece', () => {
    expect(posts(w)).toEqual([]);
  });
});
