import { describe, expect, it } from 'vitest';
import { key } from '@/core/grid';
import type { Block } from '@/core/world';
import { findPieceYards } from '@/empire/lights/sea/yard';
import { nextPart, planYard, type YardGround } from './yard-plan';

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
  it('plans four touching parts the rules recognise as a shipyard', () => {
    const g = shore();
    const plan = planYard({ ...g, free: () => true }, { x: 20, z: 18 })!;
    expect(plan).not.toBeNull();
    const blocks = new Map<number, Block>();
    let seq = 1;
    for (const c of [...plan.parts.slip.cols, ...plan.parts.quay.cols]) blocks.set(key(c.x, 0, c.z), { kind: 'dock', color: 0, rot: 0, seq: seq++ } as Block);
    for (const part of ['shed', 'loft'] as const)
      for (const c of plan.parts[part].cols) for (let y = 0; y < (part === 'shed' ? 1 : 2); y++) blocks.set(key(c.x, plan.parts[part].y + y, c.z), { kind: 'house', color: 0, rot: 0, seq: seq++ } as Block);
    const yards = findPieceYards({ blocks }, (x, z) => g.water(x, z));
    expect(yards).toHaveLength(1);
    expect(yards[0]!.slip).toBe(6);
    // Out to sea: the slip runs +z here.
    expect([plan.dx, plan.dz]).toEqual([0, 1]);
  });

  it('asks the parts in turn', () => {
    const plan = planYard({ ...shore(), free: () => true }, { x: 20, z: 18 })!;
    const done = new Set<string>(['slip']);
    expect(nextPart(plan, (p) => done.has(p))).toBe('quay');
    done.add('quay').add('shed').add('loft');
    expect(nextPart(plan, (p) => done.has(p))).toBeNull();
  });

  it('finds nothing where the light does not reach the shore', () => {
    expect(planYard({ ...shore(), free: () => true, may: (x, z) => z < 15 }, { x: 20, z: 10 })).toBeNull();
  });
});
