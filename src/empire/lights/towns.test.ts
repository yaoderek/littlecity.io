// Chapter 4, "Not alone" (design 10; docs/lights/CONTRACTS.md, Stage 3): survivor towns' standing, the
// trader's calls, a friendly town's route, chapter 4's goal.

import { describe, expect, test } from 'vitest';
import { createEmpire } from '../lights-api';
import { neighboursOf } from './neighbours/rules';
import { stanceOf } from './neighbours/towns';
import { inChapter4, orchardTown, play, town, TOWNS } from './testing';
import { RATE, STANDING, TRADE } from './tuning';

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
  test('the first town\'s trader lands 45 s after chapter 4 begins, met or not; waits 5 minutes; calls again 3 after', () => {
    const { e, at } = inChapter4();
    const log: string[] = [];
    e.on('trader', (p) => log.push(`in ${p.town}`));
    e.on('traderLeft', (p) => log.push(`out ${p.town}`));
    expect(e.towns()[0]!.visitDue).toBeGreaterThan(TRADE.firstCall - 1);
    expect(e.towns()[0]!.visitDue).toBeLessThanOrEqual(TRADE.firstCall);
    expect(e.towns()[1]!.visitDue).toBeNull();
    let t = play(e, TRADE.firstCall, at);
    expect(log).toEqual(['in hale']);
    expect(e.traderHere()?.town).toBe('hale');
    expect(e.traderHere()!.leaves).toBeGreaterThan(TRADE.waits - 2);
    expect(e.towns()[0]!.visitDue).toBeNull();
    t = play(e, TRADE.waits, t);
    expect(log).toEqual(['in hale', 'out hale']);
    expect(e.traderHere()).toBeNull();
    play(e, TRADE.every - TRADE.waits + 1, t);
    expect(log).toEqual(['in hale', 'out hale', 'in hale']);
  });

  test('a friendly town: its route pays while she builds, and it warns', () => {
    // WRITTEN: Hale friendly, as its hail and a few trades leave it.
    const first = inChapter4(1000);
    const e = createEmpire(1, { ...(first.e.snapshot() as object), towns: { hale: { met: true, standing: STANDING.friendly + 5 } } }, 0);
    e.setTowns(TOWNS);
    const t2 = town(orchardTown);
    e.see(t2.world, t2.shape, t2.dressing, null);
    let t = play(e, 1, first.at);
    const route = e.producers().find((p) => p.kind === 'route')!;
    expect(route).toMatchObject({ key: 'route@hale', staffed: true });
    expect(route.rate).toBeGreaterThanOrEqual(RATE.route * 0.6);
    expect(e.towns()[0]!.route).toBe(true);
    // (Platform 37) And it pays while she builds: what a route has half made is not lost each time her town is looked at anew.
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
    // (Sea 54) A save of before with a trader in, her two deals and a load of fish owed: she is here still, with her stall.
    const was = JSON.parse(JSON.stringify(e.snapshot())) as { trader: Record<string, unknown> & { here: object } };
    was.trader = { ...was.trader, here: { ...was.trader.here, deals: [{ kind: 'sell-blocks', blocks: 12, price: 60, done: false }] }, fish: { town: 'hale', index: 1 } };
    const before = createEmpire(1, was, 0);
    before.setTowns(TOWNS);
    expect(before.traderHere()).toEqual(e.traderHere());
    const old = createEmpire(1, { ...(createEmpire(1, null, 0).snapshot() as object), towns: undefined, trader: undefined, raid: undefined, powers: undefined }, 0);
    old.setTowns(TOWNS);
    expect(old.towns()[0]!.standing).toBe(STANDING.start);
    expect(old.raidDue).toBeNull();
    expect(old.powers().every((p) => p.held === 0)).toBe(true);
  });
});
