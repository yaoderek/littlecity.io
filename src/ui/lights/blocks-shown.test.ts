// The tray's Blocks tile against the rules' count (blocks-shown.ts): it rises as the cards land, never lags
// behind once they have, and spending shows at once.

import { describe, expect, test } from 'vitest';
import { CATCH_UP_MS, createShownBlocks, WAIT_MOST_MS } from './blocks-shown';

describe('the Blocks tile', () => {
  test('her blocks (18) as her crew sets three crates down: the tile rises with each, and ends at the count', () => {
    const b = createShownBlocks(12, 0);
    // The rules count them at once; six cards are to come (two a crate), none flying yet.
    b.update(30, 0, { flying: 0, expected: 6 });
    expect(b.shown).toBe(12);
    b.update(30, 1500, { flying: 0, expected: 6 });
    expect(b.shown).toBe(12);
    // The first crate's two cards land.
    expect(b.landed(2, 30, 3000, { flying: 0, expected: 4 })).toBe(true);
    expect(b.shown).toBe(18);
    b.landed(2, 30, 6000, { flying: 0, expected: 2 });
    expect(b.shown).toBe(24);
    b.landed(2, 30, 9000, { flying: 0, expected: 0 });
    expect(b.shown).toBe(30);
  });

  test('an undo gives its block back on the tile at once; what the cards still owe waits for them', () => {
    const b = createShownBlocks(5, 0);
    b.update(9, 0, { flying: 0, expected: 4 });
    b.back(1, 10);
    expect(b.shown).toBe(6);
    b.update(10, 100, { flying: 0, expected: 4 });
    expect(b.shown).toBe(6);
    b.back(50, 10);
    expect(b.shown).toBe(10);
  });

  test('a discovery: its cards fly at once and the tile equals the count when the last lands', () => {
    const b = createShownBlocks(5, 0);
    b.update(9, 0, { flying: 3, expected: 0 });
    expect(b.shown).toBe(5);
    b.landed(1, 9, 1800, { flying: 2, expected: 0 });
    expect(b.shown).toBeGreaterThan(5);
    b.landed(2, 9, 1900, { flying: 0, expected: 0 });
    expect(b.shown).toBe(9);
  });

  test('blocks with no card (bought at the tag): equal within two seconds; a card that never comes holds it at most eight', () => {
    const b = createShownBlocks(0, 0);
    b.update(10, 0, { flying: 0, expected: 0 });
    b.update(10, CATCH_UP_MS - 1, { flying: 0, expected: 0 });
    expect(b.shown).toBe(0);
    b.update(10, CATCH_UP_MS, { flying: 0, expected: 0 });
    expect(b.shown).toBe(10);
    const c = createShownBlocks(0, 0);
    c.update(6, 0, { flying: 0, expected: 4 });
    c.update(6, WAIT_MOST_MS - 1, { flying: 0, expected: 4 });
    expect(c.shown).toBe(0);
    c.update(6, WAIT_MOST_MS, { flying: 0, expected: 4 });
    expect(c.shown).toBe(6);
  });

  test('bought at the tile\'s own tag: at once', () => {
    const b = createShownBlocks(3, 0);
    b.catchUp(13);
    expect(b.shown).toBe(13);
    expect(b.update(13, 10, { flying: 0, expected: 0 })).toBe(false);
  });

  test('spending shows at once, even while cards are on their way', () => {
    const b = createShownBlocks(20, 0);
    b.update(14, 100, { flying: 2, expected: 0 });
    expect(b.shown).toBe(14);
  });
});
