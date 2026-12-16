// Away (design 7.2): producers go on earning for up to 2 hours, lengthened by a town hall and warehouses to
// 8; the `away` event with a sum per building; a hidden tab is time away too; a pause is not.

import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { ENTRIES } from '@/guide/entries';
import type { TownBuilder } from '@/scenario/builder';
import { createEmpire, type EmpireEvents } from '../lights-api';
import { awayEarnings, awayHours, TILL_SECONDS } from './shared/away';
import { fedStalls, play, played, town, TOWNS } from './testing';
import { AWAY_MAX_HOURS, BOAT_EVERY } from './tuning';

const HOUR = 3600_000;
/** (Slice 04) Two Stalls fed by an orchard: a Stall with nothing reaching it sells nothing. */
const stalls = fedStalls(true);

/** An empire with a working town, saved at clock `now`. */
function working(build = stalls) {
  const e = createEmpire(1, null, 0);
  const { t } = played(build, e);
  const at = play(e, BOAT_EVERY * 3); // settled: both stalls staffed
  return { e, t, at };
}

describe('away', () => {
  test('back after an hour: each building has filled its till (forty loads, twenty minutes of its rate), biggest first', () => {
    const { e, t, at } = working();
    const rate = e.rate;
    const snap = JSON.parse(JSON.stringify(e.snapshot()));
    const r = createEmpire(1, snap, at.now + HOUR);
    const got: EmpireEvents['away'][] = [];
    r.on('away', (p) => got.push(p));
    r.tick(at.now + HOUR, 0); // before the town is seen: nothing yet
    expect(got).toEqual([]);
    r.see(t.world, t.shape, t.dressing, null);
    r.tick(at.now + HOUR + 16, 0.016);
    expect(got.length).toBe(1);
    expect(got[0]!.hours).toBeCloseTo(1, 2);
    expect(TILL_SECONDS).toBe(1200);
    // Each building's till is counted in whole gold: a gold short at most for each.
    expect(got[0]!.gold).toBeGreaterThanOrEqual(Math.floor(rate * TILL_SECONDS) - got[0]!.by.length);
    expect(got[0]!.gold).toBeLessThanOrEqual(Math.ceil(rate * TILL_SECONDS));
    expect(got[0]!.by.length).toBe(e.producers().filter((p) => p.rate > 0).length);
    expect(got[0]!.by[0]!.gold).toBeGreaterThanOrEqual(got[0]!.by[1]!.gold);
    expect(r.gold).toBe(e.gold + got[0]!.gold);
  });

  test('earnings stop at 2 hours; a town hall makes it 4, each warehouse one more, to 8 at most', () => {
    expect(awayHours(0, 0)).toBe(2);
    expect(awayHours(1, 0)).toBe(4);
    expect(awayHours(2, 0)).toBe(4);
    expect(awayHours(1, 3)).toBe(7);
    expect(awayHours(1, 30)).toBe(AWAY_MAX_HOURS);
    const { e, t, at } = working();
    const r = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), at.now + 24 * HOUR);
    let hours = 0;
    r.on('away', (p) => (hours = p.hours));
    r.see(t.world, t.shape, t.dressing, null);
    r.tick(at.now + 24 * HOUR, 0);
    expect(hours).toBe(2);
    const withHall = working((b) => {
      stalls(b);
      ENTRIES.find((x) => x.id === 'town-hall')!.build(b);
    });
    const r2 = createEmpire(1, JSON.parse(JSON.stringify(withHall.e.snapshot())), withHall.at.now + 24 * HOUR);
    r2.on('away', (p) => (hours = p.hours));
    r2.see(withHall.t.world, withHall.t.shape, withHall.t.dressing, null);
    r2.tick(withHall.at.now + 24 * HOUR, 0);
    expect(hours).toBe(4);
  });

  test('a hidden tab is time away; a pause of seconds is not', () => {
    const { e, at } = working();
    let paid = 0;
    e.on('away', (p) => (paid += p.gold));
    e.tick(at.now + 30_000, at.play); // 30 s with the play stopped: a pause
    expect(paid).toBe(0);
    e.tick(at.now + 30_000 + 900_000, at.play); // a quarter of an hour hidden: the tills not yet full
    expect(paid).toBeGreaterThan(0);
    expect(paid).toBeCloseTo(e.rate * 900, -1);
  });

  test('nothing else moves while away: no settlers, nothing ripens', () => {
    const e = createEmpire(1, null, 0);
    const orchard = (b: TownBuilder) => {
      for (let x = 10; x <= 14; x += 2) for (let z = 10; z <= 12; z += 2) b.put('tree', x, z);
      b.house(20, 20, { w: 4, d: 2 });
    };
    played(orchard, e);
    const at = play(e, 1);
    const people = e.people;
    const snap = JSON.parse(JSON.stringify(e.snapshot()));
    const r = createEmpire(1, snap, at.now + HOUR);
    const t = town(orchard);
    r.see(t.world, t.shape, t.dressing, null);
    r.tick(at.now + HOUR, 0);
    r.tick(at.now + HOUR + 16, 0.016);
    expect(r.people).toBe(people);
    expect(r.ripe().length).toBe(0);
  });

  test("the till: a seller away fills its till and stops; a ship's route fills its quay the same; a town's trader sails on; each pays once", () => {
    const stall = { key: 's', kind: 'stall' as const, at: 1, rate: 0.5, staffed: true, worker: null };
    const route = { key: 'route@t1', kind: 'route' as const, at: 2, rate: 0.5, staffed: true, worker: null };
    const ship = { key: 'ship@1', kind: 'route' as const, at: 2, rate: 0.5, staffed: true, worker: null };
    expect(awayEarnings([stall], 600, 2).gold).toBe(300);
    expect(awayEarnings([stall], 2 * 3600, 2).gold).toBe(0.5 * TILL_SECONDS);
    expect(awayEarnings([stall, route], 2 * 3600, 2).gold).toBe(0.5 * TILL_SECONDS + 3600);
    expect(awayEarnings([ship], 600, 2).gold).toBe(300);
    expect(awayEarnings([stall, ship], 8 * 3600, 8).gold).toBe(0.5 * TILL_SECONDS + 0.5 * TILL_SECONDS);
  });

  test('an old save with a cog on her route opens with her route and its gold; back after 8 hours her quay pays 20 minutes of her route', () => {
    // Saved on 2026-12-13, before a route's quay was capped (Platform 05b): a cog on her route to Hale.
    const old = JSON.parse(readFileSync(new URL('./sea/fixtures/save-route-2026-12-13.json', import.meta.url), 'utf8')) as { gold: number; now: number };
    const r = createEmpire(1, old, old.now + 8 * HOUR);
    expect(r.gold).toBe(old.gold);
    expect(r.ships()).toMatchObject([{ id: 1, kind: 'cog', state: 'route', route: 'hale' }]);
    const got: EmpireEvents['away'][] = [];
    r.on('away', (p) => got.push(p));
    r.setTowns(TOWNS);
    const t = town((b) => b.house(10, 10, { w: 2, d: 2 }));
    r.see(t.world, t.shape, t.dressing, null);
    r.tick(old.now + 8 * HOUR, 0);
    expect(r.ships()).toMatchObject([{ id: 1, state: 'route', route: 'hale' }]);
    const ship = r.producers().find((p) => p.key === 'ship@1')!;
    const trader = r.producers().find((p) => p.key === 'route@hale')!;
    expect(ship.rate).toBeGreaterThan(0);
    expect(got.length).toBe(1);
    expect(got[0]!.hours).toBe(2);
    // Her quay holds TILL_SECONDS of her route; Hale's own trader sails the whole two hours (Home's).
    expect(got[0]!.gold).toBe(Math.floor(ship.rate * TILL_SECONDS + trader.rate * 2 * 3600));
    expect(r.gold).toBe(old.gold + got[0]!.gold);
  });
});
