// Chapter 4, "Not alone" (design 10; docs/lights/CONTRACTS.md, Stage 3): survivor towns' standing, the
// trader's calls and deals, a friendly town's route, chapter 4's goal.

import { describe, expect, test } from 'vitest';
import { createEmpire, type EmpireEvents } from '../lights-api';
import { neighboursOf } from './neighbours/rules';
import { drawDeals, stanceOf } from './neighbours/towns';
import { inChapter4, orchardTown, play, town, TOWNS } from './testing';
import { BLOCK_PRICE, BOAT_EVERY, RATE, STANDING, TRADE } from './tuning';

describe('standing', () => {
  test('starts at 30 (neutral); wary under 25, friendly from 50; meeting a town adds nothing (hailing her does)', () => {
    const { e } = inChapter4();
    expect(e.towns().map((t) => [t.id, t.standing, t.stance, t.met])).toEqual([
      ['hale', 30, 'neutral', false],
      ['far', 30, 'neutral', false],
    ]);
    expect([stanceOf(24), stanceOf(25), stanceOf(49), stanceOf(50)]).toEqual(['wary', 'neutral', 'neutral', 'friendly']);
    const met: string[] = [];
    e.on('met', (p) => met.push(p.town));
    expect(e.meet('hale')).toBe(true);
    expect(e.meet('hale')).toBe(false);
    expect(e.meet('nowhere')).toBe(false);
    expect(met).toEqual(['hale']);
    expect(e.towns()[0]).toMatchObject({ met: true, standing: STANDING.start });
  });
});

describe('the trader', () => {
  test('the first town\'s trader lands 45 s after chapter 4 begins, met or not; waits 120 s; calls again every 4 minutes', () => {
    const { e, at } = inChapter4();
    const log: string[] = [];
    e.on('trader', (p) => log.push(`in ${p.town}`));
    e.on('traderLeft', (p) => log.push(`out ${p.town}`));
    expect(e.towns()[0]!.visitDue).toBeGreaterThan(TRADE.firstCall - 1);
    expect(e.towns()[0]!.visitDue).toBeLessThanOrEqual(TRADE.firstCall);
    expect(e.towns()[1]!.visitDue).toBeNull();
    let t = play(e, TRADE.firstCall, at);
    expect(log).toEqual(['in hale']);
    expect(e.traderHere()!.deals.length).toBe(2);
    expect(e.towns()[0]!.visitDue).toBeNull();
    t = play(e, TRADE.waits, t);
    expect(log).toEqual(['in hale', 'out hale']);
    expect(e.traderHere()).toBeNull();
    play(e, TRADE.every - TRADE.waits + 1, t);
    expect(log).toEqual(['in hale', 'out hale', 'in hale']);
  });

  test('her blocks are the cheapest in the game: 10 to 20 at 60% of the player\'s price', () => {
    for (let call = 0; call < 30; call++) {
      const [sell] = drawDeals(77, call, 'apples', [], (n) => n * BLOCK_PRICE.first);
      if (sell!.kind !== 'sell-blocks') throw new Error('sell first');
      expect(sell!.blocks).toBeGreaterThanOrEqual(TRADE.blocksMin);
      expect(sell!.blocks).toBeLessThanOrEqual(TRADE.blocksMax);
      expect(sell!.price / sell!.blocks).toBeLessThan(BLOCK_PRICE.first);
    }
  });

  test('a load of what they want is worth a minute of that producer, never under the least, carried aboard crate by crate', () => {
    const { e, at } = inChapter4(0);
    const t = play(e, BOAT_EVERY * 2, at); // settled; the trader lands meanwhile
    void t;
    const call = e.traderHere()!;
    const load = call.deals[1]!;
    expect(load).toMatchObject({ kind: 'buy-load', good: 'apples' });
    if (load.kind !== 'buy-load') return;
    const orchard = e.producers().find((p) => p.key === load.producer)!;
    expect(load.gold).toBeCloseTo(Math.max(TRADE.loadMin, TRADE.loadSeconds * TRADE.wantedBonus * orchard.rate), -1);
    const traded: EmpireEvents['traded'][] = [];
    e.on('traded', (p) => traded.push(p));
    const r = e.deal('hale', 1);
    if (!r.ok || !r.gathering) throw new Error('a gathering');
    expect(e.deal('hale', 1)).toEqual({ ok: false, why: 'done' });
    const before = e.gold;
    e.carried(r.gathering.id, r.gathering.stops.length - 1);
    expect(e.gold).toBe(before + load.gold);
    expect(traded).toEqual([{ town: 'hale', index: 1, standing: STANDING.start + STANDING.deal }]);
  });

  test('with nothing the town wants made, the load is fish caught by hand: the next fishing job', () => {
    const { e, at } = inChapter4(0, (b) => b.house(20, 20, { w: 4, d: 2 }));
    play(e, TRADE.firstCall + 1, at);
    const load = e.traderHere()!.deals[1]!;
    expect(load).toMatchObject({ kind: 'buy-load', good: 'fish', producer: null, gold: TRADE.fishLoad });
    expect(e.deal('hale', 1)).toEqual({ ok: true, gathering: null, fish: true });
    const g = e.gold;
    const paid = e.jobPaid('fishing', 1, 0).gold;
    expect(e.gold).toBe(g + paid + TRADE.fishLoad);
    expect(e.traderHere()!.deals[1]!.done).toBe(true);
  });

  test('(Home 31) the building a load was to come from is another by now: the load is sold all the same', () => {
    const { e, at } = inChapter4(0);
    play(e, BOAT_EVERY * 2, at);
    const saved = JSON.parse(JSON.stringify(e.snapshot())) as { trader: { here: { deals: { kind: string; producer?: string }[] } } };
    saved.trader.here.deals[1]!.producer = 'orchard@999999';
    const again = createEmpire(1, saved, 0);
    again.setTowns(TOWNS);
    const t = town(orchardTown);
    again.see(t.world, t.shape, t.dressing, null);
    const load = again.traderHere()!.deals[1]!;
    if (load.kind !== 'buy-load') throw new Error('a load');
    const r = again.deal('hale', 1);
    if (!r.ok || !r.gathering) throw new Error('a gathering');
    const before = again.gold;
    again.carried(r.gathering.id, r.gathering.stops.length - 1);
    expect(again.gold).toBe(before + load.gold);
    expect(again.traderHere()!.deals[1]!.done).toBe(true);
  });

  test('buying her blocks: gold for blocks at once; refused without the gold; gone when she has left', () => {
    const { e, at } = inChapter4(0);
    const t = play(e, TRADE.firstCall + 1, at);
    const sell = e.traderHere()!.deals[0]!;
    if (sell.kind !== 'sell-blocks') throw new Error('sell first');
    expect(e.deal('hale', 0)).toEqual({ ok: false, why: 'gold' });
    const rich = createEmpire(1, { ...(e.snapshot() as object), gold: 1000 }, 0);
    rich.setTowns(TOWNS);
    const blocks = rich.blocks;
    expect(rich.deal('hale', 0)).toMatchObject({ ok: true });
    expect(rich.gold).toBe(1000 - sell.price);
    expect(rich.blocks).toBe(blocks + sell.blocks);
    play(e, TRADE.waits, t);
    expect(e.deal('hale', 0)).toEqual({ ok: false, why: 'gone' });
  });

  test('friendly after about three calls with both deals done; then a route pays and the town warns', () => {
    const { e, at } = inChapter4(100_000);
    let t = at;
    let calls = 0;
    while (e.towns()[0]!.stance !== 'friendly' && calls < 10) {
      const here = e.traderHere();
      if (here) t = play(e, here.leaves + 1, t);
      t = play(e, (e.towns()[0]!.visitDue ?? 0) + 1, t);
      const call = e.traderHere()!;
      calls++;
      for (let i = 0; i < 2; i++) {
        const r = e.deal(call.town, i);
        if (r.ok && r.gathering) e.carried(r.gathering.id, r.gathering.stops.length - 1);
        if (r.ok && r.fish) e.jobPaid('fishing', 1, 0);
      }
    }
    expect(calls).toBe(3);
    const route = e.producers().find((p) => p.kind === 'route')!;
    expect(route).toMatchObject({ key: 'route@hale', staffed: true });
    expect(route.rate).toBeGreaterThanOrEqual(RATE.route * 0.6);
    expect(e.towns()[0]!.route).toBe(true);
    // (Platform 37) And it pays while she builds: what a route has half made is not lost each time her town is looked at anew.
    const t2 = town(orchardTown);
    const due = e.producers().filter((p) => p.at === route.at).reduce((n, p) => n + p.rate, 0) * 120;
    let paid = 0;
    e.on('earned', (p) => void (p.at === route.at && (paid += p.gold)));
    for (let i = 0; i < 120; i++) {
      e.touched(t.play);
      t = play(e, 1, t);
      e.see(t2.world, t2.shape, t2.dressing, null);
    }
    expect(paid).toBeGreaterThan(due - 3);
  });
});

describe('saved', () => {
  test('standing, met, the trader\'s clock and her call come back; an old save opens with the defaults', () => {
    const { e, at } = inChapter4(500);
    e.meet('hale');
    neighboursOf(e).hail('hale');
    play(e, TRADE.firstCall + 1, at);
    const back = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), 0);
    back.setTowns(TOWNS);
    expect(back.towns()).toEqual(e.towns());
    expect(back.traderHere()).toEqual(e.traderHere());
    const old = createEmpire(1, { ...(createEmpire(1, null, 0).snapshot() as object), towns: undefined, trader: undefined, raid: undefined, powers: undefined }, 0);
    old.setTowns(TOWNS);
    expect(old.towns()[0]!.standing).toBe(STANDING.start);
    expect(old.raidDue).toBeNull();
    expect(old.powers().every((p) => p.held === 0)).toBe(true);
  });
});
