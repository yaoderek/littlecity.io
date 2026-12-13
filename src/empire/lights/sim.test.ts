// The pacing simulator on 20 seeds (plan, Stage 1's Rules row; Review Focus 3): three kinds of player raise
// the flag in 7 to 10 minutes of play; never stuck; an hour away is worth coming back for.

import { beforeAll, describe, expect, test } from 'vitest';
import { simulateAll, type SimResult } from './sim';

let results: SimResult[] = [];
beforeAll(() => {
  results = simulateAll(20);
}, 120_000);

describe('pacing, chapters 1 and 2', () => {
  // The model player knows every recipe; a newcomer following the guide takes about twice as long (measured
  // 2026-12-11), so the model's flag sits at the quick end on purpose.
  test('every player raises the flag in 4 to 10 minutes of play', () => {
    for (const r of results) {
      expect(r.flag, `${r.kind} seed ${r.seed}`).not.toBeNull();
      expect(r.flag!, `${r.kind} seed ${r.seed}`).toBeGreaterThanOrEqual(4);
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

  test('the boat repaired, a wreck salvaged and the beacon relit by 14 to 24 minutes of play (sooner with a sitting away)', () => {
    for (const r of ch3) {
      const who = `${r.kind} seed ${r.seed}`;
      expect(r.boatAt, who).not.toBeNull();
      expect(r.wreckAt, who).not.toBeNull();
      expect(r.relitAt, who).not.toBeNull();
      expect(r.relitAt!, who).toBeLessThanOrEqual(24);
      if (r.kind !== 'sittings') expect(r.relitAt!, who).toBeGreaterThanOrEqual(14);
    }
  });

  test('a Lighthouse is affordable within five minutes of the beacon', () => {
    for (const r of ch3) expect(r.lighthouseAt! - r.relitAt!, `${r.kind} seed ${r.seed}`).toBeLessThanOrEqual(5);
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

  test('the trader lands, a deal, then the first raid, in that order; chapter 4 done 12 to 20 minutes after chapter 3', () => {
    for (const r of ch4) {
      const who = `${r.kind} seed ${r.seed}`;
      expect(r.traderAt, who).not.toBeNull();
      expect(r.dealAt!, who).toBeGreaterThanOrEqual(r.traderAt!);
      expect(r.raidAt!, who).toBeGreaterThan(r.dealAt!);
      expect(r.ch4At, who).not.toBeNull();
      expect(r.ch4At! - r.relitAt!, who).toBeGreaterThanOrEqual(12);
      expect(r.ch4At! - r.relitAt!, who).toBeLessThanOrEqual(20);
    }
  });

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

  test('chapter 5 takes 40 to 70 minutes of play; the shipyard, a ship launched, a route and 80 people on the way', () => {
    for (const r of ch5) {
      const who = `${r.kind} seed ${r.seed}`;
      expect(r.ch5At, who).not.toBeNull();
      expect(r.ch5At! - r.ch4At!, who).toBeGreaterThanOrEqual(40);
      expect(r.ch5At! - r.ch4At!, who).toBeLessThanOrEqual(70);
      expect(r.yardAt, who).not.toBeNull();
      expect(r.launchAt!, who).toBeLessThanOrEqual(r.ch5At!);
      expect(r.routeAt, who).not.toBeNull();
      expect(r.cartAt, who).not.toBeNull();
    }
  });

  test('never stuck, never only waiting', () => {
    for (const r of ch5) {
      expect(r.brokeFelled, `${r.kind} seed ${r.seed}`).toBe(r.broke);
      expect(r.longestIdle, `${r.kind} seed ${r.seed}`).toBeLessThanOrEqual(30);
    }
  });

  // Home 03: time away pays what the tills hold, so the bound moved with the gold (5,000 on the old gold).
  test('coming back after 8 hours is worth it (more than 1,750) and does not finish the chapter by itself', () => {
    for (const r of ch5) {
      expect(r.away8, `${r.kind} seed ${r.seed}`).toBeGreaterThan(1750);
      expect(r.away8Chapter, `${r.kind} seed ${r.seed}`).toBe(5);
    }
  });
});

describe('pacing, chapter 6 (first half)', () => {
  let ch6: SimResult[] = [];
  beforeAll(() => {
    ch6 = simulateAll(20, 6);
  }, 900_000);

  test('the Red Sails beaten 50 to 90 minutes of play after chapter 5, by a few cogs with cannon and two squads, after an assault beaten off', () => {
    for (const r of ch6) {
      const who = `${r.kind} seed ${r.seed}`;
      expect(r.redAt, who).not.toBeNull();
      expect(r.redAt! - r.ch5At!, who).toBeGreaterThanOrEqual(50);
      expect(r.redAt! - r.ch5At!, who).toBeLessThanOrEqual(90);
      expect(r.fleetMade, who).toBe('3 cogs, 2 squads');
      expect(r.assaults, who).toBeGreaterThanOrEqual(1);
      expect(r.squadAt, who).not.toBeNull();
    }
  });

  // Platform 05b: a ship's quay holds 20 minutes of her route, like a till, so 8 hours away pays a full strongbox,
  // never a fortune (4,456 to 4,578 on 20 seeds; 30,283 while her route sailed on all night).
  test('never stuck; time away worth coming back for, never a fortune (3,500 to 8,000)', () => {
    for (const r of ch6) {
      expect(r.brokeFelled, `${r.kind} seed ${r.seed}`).toBe(r.broke);
      expect(r.away8ch6, `${r.kind} seed ${r.seed}`).toBeGreaterThan(3500);
      expect(r.away8ch6, `${r.kind} seed ${r.seed}`).toBeLessThan(8000);
    }
  });
});
