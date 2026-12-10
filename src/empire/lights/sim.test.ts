// The pacing simulator on 20 seeds (plan, Stage 1's Rules row; Review Focus 3): three kinds of player raise
// the flag in 7 to 10 minutes of play; never stuck; an hour away is worth coming back for.

import { beforeAll, describe, expect, test } from 'vitest';
import { simulateAll, type SimResult } from './sim';

let results: SimResult[] = [];
beforeAll(() => {
  results = simulateAll(20);
}, 120_000);

describe('pacing, chapters 1 and 2', () => {
  test('every player raises the flag in 7 to 10 minutes of play', () => {
    for (const r of results) {
      expect(r.flag, `${r.kind} seed ${r.seed}`).not.toBeNull();
      expect(r.flag!, `${r.kind} seed ${r.seed}`).toBeGreaterThanOrEqual(7);
      expect(r.flag!, `${r.kind} seed ${r.seed}`).toBeLessThanOrEqual(10);
    }
  });

  test('never waiting: no stretch over 30 seconds with nothing affordable to do and no boat on its way', () => {
    for (const r of results) expect(r.longestIdle, `${r.kind} seed ${r.seed}`).toBeLessThanOrEqual(30);
  });

  test('The town asks always suggests something the player can make with what it holds', () => {
    for (const r of results) expect(r.unmakeable, `${r.kind} seed ${r.seed}`).toBe(0);
  });

  test('never stuck: with no blocks and no gold, a tree can always be felled for blocks', () => {
    for (const r of results) expect(r.brokeFelled, `${r.kind} seed ${r.seed}`).toBe(r.broke);
  });

  test('an hour away is worth coming back for: more than five minutes of active play at the flag', () => {
    for (const r of results) expect(r.awayHour, `${r.kind} seed ${r.seed}`).toBeGreaterThan(r.activeFive);
  });
});
