// The model players (./sim.ts) on 20 seeds: whatever they do, they are never stuck with nothing to spend or fell.

import { beforeAll, describe, expect, test } from 'vitest';
import { simulateAll, type SimResult } from './sim';

let results: SimResult[] = [];
beforeAll(() => {
  results = simulateAll(20);
}, 120_000);

describe('pacing, chapters 1 and 2', () => {
  test('never stuck: with no blocks and no gold, a tree can always be felled for blocks', () => {
    for (const r of results) expect(r.brokeFelled, `${r.kind} seed ${r.seed}`).toBe(r.broke);
  });
});

describe('pacing, chapter 3', () => {
  let ch3: SimResult[] = [];
  beforeAll(() => {
    ch3 = simulateAll(20, 3);
  }, 300_000);

  test('never stuck through chapter 3', () => {
    for (const r of ch3) expect(r.brokeFelled, `${r.kind} seed ${r.seed}`).toBe(r.broke);
  });
});

describe('pacing, chapter 4', () => {
  let ch4: SimResult[] = [];
  beforeAll(() => {
    ch4 = simulateAll(20, 4);
  }, 600_000);

  test('never stuck through chapter 4 (a town with no cannon mends what the raid burnt)', () => {
    for (const r of ch4) expect(r.brokeFelled, `${r.kind} seed ${r.seed}`).toBe(r.broke);
  });
});

describe('pacing, chapter 5', () => {
  let ch5: SimResult[] = [];
  beforeAll(() => {
    ch5 = simulateAll(20, 5);
  }, 900_000);

  test('never stuck, never only waiting', () => {
    for (const r of ch5) {
      expect(r.brokeFelled, `${r.kind} seed ${r.seed}`).toBe(r.broke);
      expect(r.longestIdle, `${r.kind} seed ${r.seed}`).toBeLessThanOrEqual(30);
    }
  });
});
