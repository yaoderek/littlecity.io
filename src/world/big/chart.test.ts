// (World 06) The wide chart: every wonder's slot, with its margin of water, lies inside one block, and never in the
// near sea's.
import { describe, expect, test } from 'vitest';
import { BLOCK, blockOf, CHART_SIZE, EDGE, NEAR_SIZE, SLOT_MARGIN, SLOTS, slotBox } from './chart';

describe('the chart', () => {
  test('is 1024 a side, sixteen blocks, the near sea the first', () => {
    expect(CHART_SIZE).toBe(1024);
    expect(NEAR_SIZE).toBe(BLOCK);
    expect(blockOf(0, 0)).toEqual([0, 0]);
    expect(blockOf(255, 256)).toEqual([0, 1]);
    expect(blockOf(1023, 1023)).toEqual([3, 3]);
  });

  test('every slot box plus its margin lies inside one block, none in block (0,0), one wonder a block', () => {
    const blocks = new Set<string>();
    for (const s of SLOTS) {
      const [x0, z0, x1, z1] = slotBox(s);
      const a = blockOf(x0 - SLOT_MARGIN, z0 - SLOT_MARGIN), b = blockOf(x1 - 1 + SLOT_MARGIN, z1 - 1 + SLOT_MARGIN);
      expect(a, s.id).toEqual(b);
      expect(a, s.id).not.toEqual([0, 0]);
      expect(x0 - SLOT_MARGIN, s.id).toBeGreaterThanOrEqual(EDGE);
      expect(x1 + SLOT_MARGIN, s.id).toBeLessThanOrEqual(CHART_SIZE - EDGE);
      blocks.add(a.join());
      // Its ring is how many blocks out it lies; the Great's is its own.
      expect(s.ring, s.id).toBe(s.id === 'great-lighthouse' ? 'great' : Math.max(...a));
    }
    expect(blocks.size).toBe(SLOTS.length);
  });
});
