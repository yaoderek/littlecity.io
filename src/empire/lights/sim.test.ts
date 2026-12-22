// The pacing simulator on 20 seeds (plan, Stage 1's Rules row; Review Focus 3): three kinds of player raise
// the flag in 7 to 10 minutes of play; never stuck; an hour away is worth coming back for.
//
// (Platform 20, 2026-12-16) The model player still plays the old chapter 3 (a beacon relit), and since Slice 04
// chapter 3 ends only with a ship launched from a shipyard, so it never reaches chapter 4. The pacing cases of
// chapters 4 to 6 (the trader and the raid, 80 people, the Red Sails beaten with squads, eight hours away in 5
// and 6) measured a campaign FIRST-PRINCIPLES.md replaced: they are removed until the new loop's pacing is set.

import { beforeAll, describe, expect, test } from 'vitest';
import { simulateAll, type SimResult } from './sim';

let results: SimResult[] = [];
beforeAll(() => {
  results = simulateAll(20);
}, 120_000);

describe('pacing, chapters 1 and 2', () => {
  // The model player knows every recipe; a newcomer following the guide takes about twice as long (measured
  // 2026-12-11), so the model's flag sits at the quick end on purpose.
  // (Slice 04) The roof ends chapter 1 and the Stall is on the bar from the start for a Block: chapter 2 is quicker
  // on purpose (3.4 minutes at the quickest), so only the upper bound stands.
  test('every player has a stall earning (chapter 3 begins) within 10 minutes of play', () => {
    for (const r of results) {
      expect(r.flag, `${r.kind} seed ${r.seed}`).not.toBeNull();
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

describe('pacing, chapter 3', () => {
  let ch3: SimResult[] = [];
  beforeAll(() => {
    ch3 = simulateAll(20, 3);
  }, 300_000);

  // (Lighthouses 10) Lighting is free: the earliest is 12 minutes, where it waited for its gold till 14.
  test('the boat repaired, a wreck salvaged and the first light lit by 10 to 24 minutes of play (sooner with a sitting away)', () => {
    for (const r of ch3) {
      const who = `${r.kind} seed ${r.seed}`;
      expect(r.boatAt, who).not.toBeNull();
      expect(r.wreckAt, who).not.toBeNull();
      expect(r.relitAt, who).not.toBeNull();
      expect(r.relitAt!, who).toBeLessThanOrEqual(24);
      if (r.kind !== 'sittings') expect(r.relitAt!, who).toBeGreaterThanOrEqual(10);
    }
  });

  // (Platform 29) Six minutes, was five: the model player's chapter 3 gold came partly from the taught rock fisher's
  // doubled hand fishing and the first night's barrel and chest, all cut (it waited 3.6 minutes on seeds 1 to 8).
  test('a Lighthouse is affordable within six minutes of the beacon', () => {
    for (const r of ch3) expect(r.lighthouseAt! - r.relitAt!, `${r.kind} seed ${r.seed}`).toBeLessThanOrEqual(6);
  });

  test('never stuck through chapter 3', () => {
    for (const r of ch3) expect(r.brokeFelled, `${r.kind} seed ${r.seed}`).toBe(r.broke);
  });
});

describe('pacing, chapter 4', () => {
  let ch4: SimResult[] = [];
  beforeAll(() => {
    ch4 = simulateAll(20, 4);
  }, 600_000);

  test('the first fifteen minutes have something done in every minute (Round A: the night, the gold, the sag)', () => {
    for (const r of ch4) expect(r.activeMinutes, `${r.kind} seed ${r.seed}`).toBe(15);
  });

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
