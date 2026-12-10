// Big days on the town's own scenes (the seams in src/life/town/chains): with Empire's clock given, a
// wedding comes only when the rules' big day says, and once; the market is open only while it is on.

import { describe, expect, test } from 'vitest';
import weddingTown from '../../../../scenarios/life/L57.wedding.scenario';
import { clock, scenarioTown } from '../../people/testing';
import type { WeddingChain } from '../../town/chains/wedding';
import type { MarketChain } from '../../town/chains/market-day';
import { createLivingTown } from '../../town/index';
import { setBigDayClock, type BigDayClock, type BigDayKind } from './hooks';

function clockOf(): BigDayClock & { give(kind: BigDayKind, lasts: number): void; tick(dt: number): void } {
  const days: { kind: BigDayKind; left: number; taken: boolean }[] = [];
  return {
    give: (kind, lasts) => void days.push({ kind, left: lasts, taken: false }),
    tick: (dt) => days.forEach((d) => (d.left -= dt)),
    on: (kind) => days.some((d) => d.kind === kind && d.left > 0),
    left: (kind) => Math.max(0, ...days.filter((d) => d.kind === kind).map((d) => d.left)),
    take(kind) {
      const d = days.find((q) => q.kind === kind && !q.taken && q.left > 0);
      if (d) d.taken = true;
      return !!d;
    },
  };
}

describe('big days start the town\'s scenes', () => {
  test('a wedding only when the rules\' big day comes, and once', () => {
    const where = scenarioTown(weddingTown);
    const c = clock(where.world.seed, 'day');
    const t = createLivingTown({ seed: where.world.seed });
    const days = clockOf();
    setBigDayClock(t.crowd, days);
    t.sync(where.shape, where.dressing, c.time);
    const wed = t.board.chains.find((x) => x.id === 'wedding') as WeddingChain;
    const market = t.board.chains.find((x) => x.id === 'market') as MarketChain;
    let begun = 0, was = wed.phase;
    const step = (seconds: number): void => {
      for (let i = 0; i < seconds * 30; i++) {
        t.step(c.tick(1 / 30), c.time);
        days.tick(1 / 30);
        if (was === 'none' && wed.phase !== 'none') begun++;
        was = wed.phase;
      }
    };
    // Free build would have had its first wedding 25–45 s in: here none comes, nor a market.
    step(60);
    expect(begun).toBe(0);
    expect(market.open).toBe(false);
    days.give('wedding', 120);
    step(5);
    expect(begun).toBe(1);
    step(55);
    expect(begun).toBe(1);
  });
});
