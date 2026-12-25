// Away (design 7.2): the town rests (Home 33): twenty minutes of its gold and Blocks at a quarter, at the most; the `away` event with a sum per building; a hidden tab is time away too; a pause is not.

import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { ENTRIES } from '@/guide/entries';
import type { TownBuilder } from '@/scenario/builder';
import { createEmpire, type EmpireEvents } from '../lights-api';
import { awayEarnings, awayHours, TILL_SECONDS } from './shared/away';
import { fedStalls, play, played, town, TOWNS } from './testing';
import { AWAY_MAX_HOURS, BOAT_EVERY, IDLE } from './tuning';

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
  test('back after an hour: each building pays a quarter of twenty minutes of its rate, biggest first', () => {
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
    expect(got[0]!.gold).toBeGreaterThanOrEqual(Math.floor(rate * TILL_SECONDS * IDLE.share) - got[0]!.by.length);
    expect(got[0]!.gold).toBeLessThanOrEqual(Math.ceil(rate * TILL_SECONDS * IDLE.share));
    expect(got[0]!.by.length).toBe(e.producers().filter((p) => p.rate > 0).length);
    expect(got[0]!.by[0]!.gold).toBeGreaterThanOrEqual(got[0]!.by[1]!.gold);
    expect(r.gold).toBe(e.gold + got[0]!.gold);
  });

  test('the hours counted: 2; a town hall makes it 4, each warehouse one more, to 8 at most', () => {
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
    expect(paid).toBeCloseTo(e.rate * 900 * IDLE.share, -1);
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

  test('twenty minutes at a quarter at the most: a building, her ship’s route and a town’s own trader alike', () => {
    const stall = { key: 's', kind: 'stall' as const, at: 1, rate: 0.5, staffed: true, worker: null };
    const route = { key: 'route@t1', kind: 'route' as const, at: 2, rate: 0.5, staffed: true, worker: null };
    const ship = { key: 'ship@1', kind: 'route' as const, at: 2, rate: 0.5, staffed: true, worker: null };
    for (const p of [stall, route, ship]) {
      expect(awayEarnings([p], 600, 2).gold).toBe(75);
      expect(awayEarnings([p], 2 * 3600, 2).gold).toBe(150);
      expect(awayEarnings([p], 8 * 3600, 8).gold).toBe(150);
    }
  });

  test('an old save with a cog on her route opens with her route and its gold; back after 8 hours it pays a quarter of 20 minutes', () => {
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
    expect(got[0]!.gold).toBe(Math.floor((ship.rate + trader.rate) * TILL_SECONDS * IDLE.share));
    expect(r.gold).toBe(old.gold + got[0]!.gold);
  });

  test('(Home 33) nobody at the game for three minutes: a quarter of the gold, said by the shown rate, whole again at the first touch', () => {
    const { e, at } = working();
    let { now, play: p } = at;
    const run = (seconds: number): number => {
      const g = e.gold;
      for (let i = 0; i < seconds; i++) e.tick((now += 1000), (p += 1));
      return e.gold - g;
    };
    e.touched(p);
    expect(e.resting).toBe(false);
    const awake = run(170);
    expect(awake).toBeGreaterThan(e.rate * 170 * 0.8);
    run(12);
    expect(e.resting).toBe(true);
    expect(e.shownRate).toBeLessThan(e.rate * 0.6);
    const asleep = run(680);
    expect(asleep).toBeGreaterThan(e.rate * 170 * 0.8);
    expect(asleep).toBeLessThan(e.rate * 680 * 0.45);
    e.touched(p);
    expect(e.resting).toBe(false);
    expect(run(170)).toBeGreaterThan(e.rate * 170 * 0.8);
  });
});
