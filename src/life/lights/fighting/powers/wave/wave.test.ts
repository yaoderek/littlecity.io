// The wave (Fighting, order 08a): 400 gold, a line on the water of at most 16 columns. Every vessel within 2 columns
// of it, hers too, takes one hit and is carried 8 columns along it, never onto land; a longship caught lands 20 s
// later; where the line ends on her shore her Docks and Stalls within 2 columns are ruins.
import { describe, expect, it } from 'vitest';
import { key } from '@/core/grid';
import type { Block, World } from '@/core/world';
import { tellHer } from '@/empire/lights/fighting/foes';
import { carryAlong } from '../powers';
import { powersTown } from '../town';
import wave from './wave.rules';

describe('the wave', () => {
  it('costs 1,000 gold: a line of at most 16 columns, 2 either side, one hit and 8 columns carried, hers too', () => {
    expect(wave).toMatchObject({ name: 'wave', price: 1000, mark: { kind: 'line', most: 16, width: 2, on: 'water' }, foe: { hits: 1, carry: 8, late: 20 }, own: { hits: 1, carry: 8, ruins: 2 } });
  });

  it('hits every vessel within 2 columns of its line once and carries it 8 columns along; others are untouched', () => {
    const { p, boats, ctx } = powersTown({ boats: [{ id: 'raider-1', x: 12, z: 21.5 }, { id: 'raider-2', x: 20, z: 18 }, { id: 'raider-3', x: 15, z: 25 }] });
    tellHer(ctx, { x: 14, z: 20, heading: 0 });
    p.buyPower('wave');
    const use = p.usePower('wave', { x: 10, z: 20, to: { x: 26, z: 20 } })!;
    expect(use.foes.map((f) => f.id)).toEqual(['raider-1', 'raider-2']);
    expect(boats.map((b) => [b.taken, b.x, b.z])).toEqual([
      [1, 20, 21.5],
      [1, 28, 18],
      [0, 15, 25],
    ]);
    expect(use.own).toEqual([{ key: 'first', hits: 1, to: { x: 22, z: 20 } }]);
    expect(p.late('raider-1')).toBe(20);
    expect(p.late('raider-3')).toBe(0);
  });

  it('is cut to 16 columns: a vessel beyond its end is untouched', () => {
    const { p, boats } = powersTown({ boats: [{ id: 'raider-1', x: 29, z: 20 }, { id: 'raider-2', x: 27.5, z: 20 }] });
    p.buyPower('wave');
    p.usePower('wave', { x: 10, z: 20, to: { x: 40, z: 20 } });
    expect(boats.map((b) => b.taken)).toEqual([0, 1]);
  });

  it('never puts a vessel on land: carried up to the shore and no further', () => {
    const { p, boats, ctx } = powersTown({ shore: 30, boats: [{ id: 'raider-1', x: 25, z: 20 }, { id: 'raider-2', x: 12, z: 21 }] });
    p.buyPower('wave');
    p.usePower('wave', { x: 10, z: 20, to: { x: 29, z: 20 } });
    for (const b of boats) expect(ctx.isWater!(Math.round(b.x), Math.round(b.z)), b.id).toBe(true);
    expect(boats[0]!.x).toBeLessThan(30);
    expect(boats[1]!.x).toBe(20);
    // Every start, every way, every shore: never on land.
    const wet = (x: number, z: number): boolean => Math.hypot(Math.round(x) - 30, Math.round(z) - 30) > 7 && Math.round(x) < 52;
    for (let i = 0; i < 400; i++) {
      const from = { x: 10 + ((i * 37) % 40), z: 10 + ((i * 53) % 40) };
      if (!wet(from.x, from.z)) continue;
      const a = (i * 0.61) % (2 * Math.PI);
      const to = carryAlong(from, Math.cos(a), Math.sin(a), 8, wet);
      expect(wet(to.x, to.z)).toBe(true);
    }
  });

  it('where its line ends on her shore, her Docks and Stalls within 2 columns are ruins; nothing else', () => {
    const { p, ctx } = powersTown({ shore: 30, saved: { baseSeq: 10 } });
    const block = (kind: Block['kind'], seq: number): Block => ({ kind, color: 0, rot: 0, seq }) as Block;
    const blocks = new Map([
      [key(31, 1, 20), block('dock', 11)],
      [key(32, 1, 21), block('stall', 12)],
      [key(31, 1, 21), block('house', 13)],
      [key(31, 1, 19), block('dock', 4)],
      [key(34, 1, 20), block('dock', 14)],
    ]);
    ctx.world = { blocks } as unknown as World;
    p.buyPower('wave');
    p.buyPower('wave');
    expect(p.usePower('wave', { x: 20, z: 20, to: { x: 30.5, z: 20 } })!.ruins).toEqual([key(31, 1, 20), key(32, 1, 21)].sort((a, b) => a - b));
    // Ending on the water it ruins nothing.
    expect(p.usePower('wave', { x: 10, z: 20, to: { x: 25, z: 20 } })!.ruins).toEqual([]);
  });
});
