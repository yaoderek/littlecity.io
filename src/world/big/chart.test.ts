// (World 06) The wide chart: every wonder's slot, with its margin of water, lies inside one block, and never in the
// near sea's. (World 15) The near sea lies in block (1,1); the chart's blocks are a rearrangement of the design's.
import { describe, expect, test } from 'vitest';
import { ARRANGE, arranged, BLOCK, blockOf, CHART_SIZE, designed, EDGE, inNear, NEAR_AT, nearAt, NEAR_SIZE, SLOT_MARGIN, SLOTS, slotBox } from './chart';

const nearBlock = blockOf(NEAR_AT.x, NEAR_AT.z);

describe('the chart', () => {
  test('is 1024 a side, sixteen blocks, the near sea one of them, in (1,1)', () => {
    expect(CHART_SIZE).toBe(1024);
    expect(NEAR_SIZE).toBe(BLOCK);
    expect(blockOf(0, 0)).toEqual([0, 0]);
    expect(blockOf(255, 256)).toEqual([0, 1]);
    expect(blockOf(1023, 1023)).toEqual([3, 3]);
    expect(nearBlock).toEqual([1, 1]);
    expect(NEAR_AT.x % BLOCK).toBe(0);
    expect(NEAR_AT.z % BLOCK).toBe(0);
    expect(inNear(256, 256)).toBe(true);
    expect(inNear(511, 511)).toBe(true);
    expect(inNear(255, 300)).toBe(false);
    expect(inNear(300, 512)).toBe(false);
    // An Empire begun before the chart keeps its near sea in the first corner.
    expect(nearAt(3)).toEqual({ x: 0, z: 0 });
    expect(nearAt(7)).toEqual(NEAR_AT);
  });

  test('is the design rearranged: every block once, the near sea where NEAR_AT says, the far edge where it was', () => {
    const seen = new Set<string>();
    for (const row of ARRANGE) for (const [x, z] of row) seen.add(`${x},${z}`);
    expect(seen.size).toBe(16);
    for (const s of seen) expect(s.split(',').every((v) => Number(v) >= 0 && Number(v) < 4), s).toBe(true);
    // The design's near sea was its first corner.
    expect(arranged(0, 0)).toEqual([NEAR_AT.x, NEAR_AT.z]);
    expect(designed(NEAR_AT.x, NEAR_AT.z)).toEqual([0, 0]);
    // Every column there and back again.
    for (let z = 0; z < CHART_SIZE; z += 37) {
      for (let x = 0; x < CHART_SIZE; x += 41) {
        const [cx, cz] = arranged(x, z);
        expect(designed(cx, cz)).toEqual([x, z]);
        expect([cx % BLOCK, cz % BLOCK]).toEqual([x % BLOCK, z % BLOCK]);
      }
    }
    // The hard regions stay at the far edge, east and south (Derek: easy near, hard far).
    for (let i = 0; i < 4; i++) {
      expect(ARRANGE[3]![i]).toEqual([i, 3]);
      expect(ARRANGE[i]![3]).toEqual([3, i]);
    }
  });

  test('every slot box plus its margin lies inside one block, none in the near sea’s, one wonder a block', () => {
    const blocks = new Set<string>();
    for (const s of SLOTS) {
      const [x0, z0, x1, z1] = slotBox(s);
      const a = blockOf(x0 - SLOT_MARGIN, z0 - SLOT_MARGIN), b = blockOf(x1 - 1 + SLOT_MARGIN, z1 - 1 + SLOT_MARGIN);
      expect(a, s.id).toEqual(b);
      expect(a, s.id).not.toEqual(nearBlock);
      expect(x0 - SLOT_MARGIN, s.id).toBeGreaterThanOrEqual(EDGE);
      expect(z0 - SLOT_MARGIN, s.id).toBeGreaterThanOrEqual(EDGE);
      // (World 24: the Great Lighthouse's ring lies as near the far edge as may be; its margin is the way round it.)
      const margin = s.ring === 'great' ? 0 : SLOT_MARGIN;
      expect(x1 + margin, s.id).toBeLessThanOrEqual(CHART_SIZE - EDGE);
      expect(z1 + margin, s.id).toBeLessThanOrEqual(CHART_SIZE - EDGE);
      blocks.add(a.join());
      // Its ring is how many blocks out from the near sea it lies; the Great's is its own, and the farthest.
      const ring = Math.max(Math.abs(a[0] - nearBlock[0]), Math.abs(a[1] - nearBlock[1]));
      expect(s.ring, s.id).toBe(s.id === 'great-lighthouse' ? 'great' : ring);
    }
    expect(blocks.size).toBe(SLOTS.length);
    const far = (s: (typeof SLOTS)[number]): number => Math.hypot(s.x - NEAR_AT.x - BLOCK / 2, s.z - NEAR_AT.z - BLOCK / 2);
    const great = SLOTS.find((s) => s.ring === 'great')!;
    for (const s of SLOTS) if (s !== great) expect(far(s), s.id).toBeLessThan(far(great));
  });
});
