// (World 13b) A wonder's own ground is never hers: its floors are no pieces of hers, and nothing of the dressing
// beside them counts for them, though her light (the wonder's own, once lit) lies on it.
import { describe, expect, it } from 'vitest';
import { key, keyX } from '@/core/grid';
import { emptyWorld } from '@/world/world';
import { ownerOf } from './own';

describe('whose a thing is', () => {
  const inWonder = key(5, 1, 5), atHome = key(20, 1, 5);
  const world = { ...emptyWorld(1, 2), floors: new Map([[inWonder, 'plaza' as const], [atHome, 'plaza' as const]]) };

  it('ground only is hers on her land', () => {
    const own = ownerOf(world, null, 0, []);
    expect(own.owns([inWonder])).toBe(true);
    expect(own.near(key(6, 1, 5))).toBe(true);
  });

  it('but never a wonder’s own ground, nor what stands beside it', () => {
    const own = ownerOf(world, null, 0, [], [], (c) => keyX(c) < 10);
    expect(own.owns([inWonder])).toBe(false);
    expect(own.mine([inWonder])).toBe(false);
    expect(own.near(key(6, 1, 5))).toBe(false);
    // Her own ground elsewhere is hers as ever.
    expect(own.owns([atHome])).toBe(true);
    expect(own.near(key(21, 1, 5))).toBe(true);
  });

  it('and a wonder taken (a joined place) is hers all the same', () => {
    const own = ownerOf(world, null, 0, [], [{ x: 5, z: 5 }], (c) => keyX(c) < 10);
    expect(own.owns([inWonder])).toBe(true);
  });
});
