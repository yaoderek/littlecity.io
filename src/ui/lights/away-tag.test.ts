import { describe, expect, test } from 'vitest';
import { AWAY_ROWS, awayRows } from './cards';

describe('(Home 06c) While you were away names the tills', () => {
  const producers = [
    { at: 1, kind: 'stall' },
    { at: 2, kind: 'stall' },
    { at: 3, kind: 'bakery' },
    { at: 4, kind: 'pier' },
    { at: 5, kind: 'orchard' },
    { at: 6, kind: 'hives' },
  ];

  test('a row a kind of till, its tills counted, biggest first', () => {
    const rows = awayRows([{ at: 3, gold: 90 }, { at: 1, gold: 60 }, { at: 2, gold: 50 }], producers);
    expect(rows).toEqual([
      { kind: 'stall', n: 2, gold: 110 },
      { kind: 'bakery', n: 1, gold: 90 },
    ]);
  });

  test('past the most rows, the smallest tills share The rest, and nothing is lost', () => {
    const by = [1, 3, 4, 5, 6].map((at, i) => ({ at, gold: 100 - i * 10 }));
    const rows = awayRows(by, producers);
    expect(rows.length).toBe(AWAY_ROWS);
    expect(rows.map((r) => r.kind)).toEqual(['stall', 'bakery', 'pier', '']);
    expect(rows.reduce((a, r) => a + r.gold, 0)).toBe(by.reduce((a, b) => a + b.gold, 0));
  });

  test('a till gone since (no producer at its door) still counts, under The rest', () => {
    expect(awayRows([{ at: 1, gold: 5 }, { at: 99, gold: 7 }], producers)).toEqual([
      { kind: 'stall', n: 1, gold: 5 },
      { kind: '', n: 1, gold: 7 },
    ]);
  });

  test('nothing earned: no rows', () => {
    expect(awayRows([], producers)).toEqual([]);
    expect(awayRows([{ at: 1, gold: 0 }], producers)).toEqual([]);
  });
});
