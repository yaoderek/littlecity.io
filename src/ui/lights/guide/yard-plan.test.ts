import { describe, expect, it } from 'vitest';
import { key } from '@/core/grid';
import type { Block } from '@/core/world';
import { findPieceYards } from '@/empire/lights/sea/yard';
import { nextPart, planYard, YARD_PARTS, type YardGround } from './yard-plan';

/** A straight shore: land (level 1) for z < 20, sea beyond; a few blocks in the way where asked. */
function shore(taken: Set<string> = new Set(), lit = (x: number, z: number) => Math.hypot(x - 20, z - 18) <= 16): YardGround & { blocks: Map<number, Block> } {
  const blocks = new Map<number, Block>();
  return {
    blocks,
    water: (x, z) => z >= 20 && x >= 0 && x < 60 && z < 60,
    level: (x, z) => (z >= 20 ? 0 : 1),
    free: (x, z) => !taken.has(`${x},${z}`) && ![...blocks.keys()].some((c) => (c & 0x3ff) === x),
    may: (x, z) => lit(x, z),
    dock: () => false,
  };
}

describe('planYard', () => {
  it('(Sea 24) plans a yard the rules see at every tier: four Docks, then each part built onto it', () => {
    const g = shore();
    const plan = planYard({ ...g, free: () => true }, { x: 20, z: 18 })!;
    expect(plan).not.toBeNull();
    expect(plan.parts.slip.cols).toHaveLength(4);
    const blocks = new Map<number, Block>();
    let seq = 1;
    YARD_PARTS.forEach((part, i) => {
      for (const c of plan.parts[part].cols)
        if (part === 'shed' || part === 'loft') for (let y = 0; y < (part === 'shed' ? 1 : 2); y++) blocks.set(key(c.x, plan.parts[part].y + y, c.z), { kind: 'house', color: 0, rot: 0, seq: seq++ } as Block);
        else blocks.set(key(c.x, 0, c.z), { kind: 'dock', color: 0, rot: 0, seq: seq++ } as Block);
      const yards = findPieceYards({ blocks }, (x, z) => g.water(x, z));
      expect(yards.map((y) => y.tier)).toEqual([i + 1]);
    });
    // Out to sea: the slip runs +z here.
    expect([plan.dx, plan.dz]).toEqual([0, 1]);
  });

  it('asks the parts in turn', () => {
    const plan = planYard({ ...shore(), free: () => true }, { x: 20, z: 18 })!;
    const done = new Set<string>(['slip']);
    expect(nextPart(plan, (p) => done.has(p))).toBe('shed');
    done.add('shed').add('long').add('quay').add('loft');
    expect(nextPart(plan, (p) => done.has(p))).toBeNull();
  });

  it('never lays the slip beside a dock of hers (her pier)', () => {
    const pier = (x: number, z: number) => x === 20 && z >= 20 && z <= 22;
    const plan = planYard({ ...shore(), free: (x, z) => !pier(x, z), dock: pier }, { x: 20, z: 18 })!;
    expect(plan).not.toBeNull();
    for (const c of [...plan.parts.slip.cols, ...plan.parts.long.cols]) expect(Math.abs(c.x - 20)).toBeGreaterThan(1);
  });

  it('finds nothing where the light does not reach the shore', () => {
    expect(planYard({ ...shore(), free: () => true, may: (x, z) => z < 15 }, { x: 20, z: 10 })).toBeNull();
  });
});
