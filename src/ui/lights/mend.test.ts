// Mend's price at the cursor (mend.ts): blocks when held, else gold, red when it cannot be paid.

import { describe, expect, test } from 'vitest';
import { mendPill } from './mend';

const q = (o: Partial<{ blocks: number; gold: number; paid: boolean; with: 'blocks' | 'gold' | null }>) => ({ squares: 9, blocks: 3, gold: 90, paid: false, with: 'blocks' as const, ...o });

describe("Mend's price", () => {
  test('paid in blocks when enough are held, else in gold', () => {
    expect(mendPill(q({}))).toEqual({ blocks: true, text: '3 blocks', short: false });
    expect(mendPill(q({ blocks: 1 }))?.text).toBe('1 block');
    expect(mendPill(q({ with: 'gold' }))).toEqual({ blocks: false, text: '90 gold', short: false });
  });
  test('red when it cannot be paid; nothing over a whole building or one already paid for', () => {
    expect(mendPill(q({ with: null }))).toEqual({ blocks: false, text: '90 gold', short: true });
    expect(mendPill(null)).toBeNull();
    expect(mendPill(q({ paid: true, with: null }))).toBeNull();
  });
});
