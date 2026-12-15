// Stage 4, chapter 5 "The town works": the shipyard and its ships, routes, sawpits and quarries, a second town
// by Flag, chapter 5's goal.

import { describe, expect, test } from 'vitest';
import { ENTRIES, guideScenario } from '@/guide/entries';
import { resolveScenario } from '@/scenario';
import { createEmpire, type EmpireEvents } from '../lights-api';
import { goalOf } from './shared/chapters';
import { play, played, town, TOWNS } from './testing';
import { BLOCK_WORKS, BOAT_EVERY, CH5, SHIP_ROUTE, SHIPS } from './tuning';

const yardTown = () => resolveScenario(guideScenario(ENTRIES.find((e) => e.id === 'shipyard')!));

describe('the shipyard', () => {
  test("lists the slip's ships with prices; a cog builds on clock time, also while away, and is launched", () => {
    const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
    const e = createEmpire(1, { ...base, gold: 5000, chapter: 5, baseSeq: 1 }, 0);
    const t = yardTown();
    e.see(t.world, t.shape, t.dressing, null);
    e.tick(0, 0);
    const [yard] = e.yards();
    expect(yard).toBeDefined();
    expect(yard!.slip).toBe(SHIPS.cog.slip); // the way itself: six (not the two side decks)
    expect(yard!.offers.find((o) => o.kind === 'galleon')!.can).toBe(false);
    expect(yard!.offers.find((o) => o.kind === 'cog')).toMatchObject({ price: SHIPS.cog.price, minutes: SHIPS.cog.minutes, can: true });
    const gold = e.gold;
    expect(e.buildShip(yard!.key, 'cog')).toBe(true);
    expect(e.gold).toBe(gold - SHIPS.cog.price);
    expect(e.buildShip(yard!.key, 'cog')).toBe(false); // the slip is taken
    e.tick(SHIPS.cog.minutes * 30_000, 1); // half her time on the slip
    expect(e.ships()[0]).toMatchObject({ kind: 'cog', state: 'building' });
    expect(e.ships()[0]!.progress).toBeCloseTo(0.5, 1);
    // Away for an hour: she is launched on return.
    const back = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), 3_600_000);
    const launched: EmpireEvents['launched'][] = [];
    back.on('launched', (p) => launched.push(p));
    back.see(t.world, t.shape, t.dressing, null);
    back.tick(3_600_000, 0);
    expect(launched.map((l) => l.kind)).toEqual(['cog']);
    expect(back.ships()[0]).toMatchObject({ state: 'idle', progress: 1 });
  });

  test('a cog on a route to a friendly town pays about two good stalls, growing with standing; one route per town; recalled', () => {
    const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
    const ship = { id: 1, kind: 'cog', state: 'idle', startedAt: 0, yard: 'y', route: null };
    const e = createEmpire(1, { ...base, chapter: 5, baseSeq: 1, ships: [ship, { ...ship, id: 2 }], towns: { hale: { met: true, standing: 50, giftDay: 0, given: 0 } } }, 0);
    e.setTowns(TOWNS);
    const t = town((b) => b.house(10, 10, { w: 2, d: 2 }));
    e.see(t.world, t.shape, t.dressing, null);
    expect(e.sendTrader(1, 'far')).toBe(false); // not friendly
    expect(e.sendTrader(1, 'hale')).toBe(true);
    expect(e.sendTrader(2, 'hale')).toBe(false); // one route per town
    const route = e.producers().find((p) => p.key === 'ship@1')!;
    expect(route).toMatchObject({ kind: 'route', staffed: true });
    expect(route.rate).toBeGreaterThan(SHIP_ROUTE.rate * 0.6);
    expect(e.ships()[0]).toMatchObject({ state: 'route', route: 'hale' });
    expect(e.recall(1)).toBe(true);
    expect(e.producers().some((p) => p.key === 'ship@1')).toBe(false);
  });
});

describe('sawpits and quarries', () => {
  test('a staffed sawpit cuts a block a minute: the blocks event with why sawpit', () => {
    const e = createEmpire(1, null, 0);
    const empty = town(() => {});
    e.see(empty.world, empty.shape, empty.dressing, null);
    const t = town((b) => b.house(10, 10, { w: 4, d: 2 }).house(20, 10, { w: 2, d: 2 }));
    // The Pieces owner recognises the sawpit; here a building is given its role by hand.
    const pit = [...t.shape.structures.values()].find((s) => s.kind === 'house' && s.cells.some((c) => c % 64 === 20))!;
    (t.shape.roles as unknown as Map<number, { role: string; rule: string }>).set(pit.id, { role: 'sawpit', rule: 'test' });
    e.see(t.world, t.shape, t.dressing, null);
    const cut: EmpireEvents['blocks'][] = [];
    e.on('blocks', (p) => p.why === 'sawpit' && cut.push(p));
    play(e, BOAT_EVERY + BLOCK_WORKS.every * 3);
    expect(e.producers().find((p) => p.kind === 'sawpit')!.staffed).toBe(true);
    expect(cut.length).toBeGreaterThanOrEqual(2);
    expect(cut.length).toBeLessThanOrEqual(4);
  });
});

describe('a second town by Flag', () => {
  test('a flag more than 40 columns from the landing founds a town: its people are its own, and its places work at once', () => {
    const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
    const e = createEmpire(1, { ...base, chapter: 5, baseSeq: 1 }, 0);
    e.setFire(6, 6);
    const t = town((b) => {
      b.house(6, 8, { w: 4, d: 2 }); // the landing: 4 people
      b.put('stall', 8, 12);
      b.put('flag', 42, 42);
      b.put('stall', 40, 40); // the new town has a stall and nobody yet
    });
    e.see(t.world, t.shape, t.dressing, null);
    play(e, BOAT_EVERY * 3);
    const towns = e.homeTowns();
    expect(towns.map((x) => x.id)).toEqual(['landing', expect.stringMatching(/^flag@/)]);
    expect(towns[0]).toMatchObject({ people: 4, homes: 4 });
    expect(towns[1]).toMatchObject({ people: 0, homes: 0 });
    const stalls = e.producers().filter((p) => p.kind === 'stall');
    // (Home 12) Every place works: the new town's stall too, with nobody living there yet (its worker at the stall).
    expect(stalls.filter((p) => p.staffed).length).toBe(2);
    const theirs = stalls.find((p) => p.worker === p.at);
    expect(theirs).toBeDefined();
  });
});

describe("chapter 5's goal", () => {
  test('80 people, a shipyard, a ship launched (no happiness); then chapter 6', () => {
    const f = { houseBuilt: true, nightPassed: true, people: 0, stallEarning: true, flags: 1, boatRepaired: true, beaconsRelit: 1 };
    expect(goalOf(5, f)).toMatchObject({ done: 0, of: 3 });
    expect(goalOf(5, { ...f, people: CH5.people, shipyard: true, launched: true })).toMatchObject({ done: 3, of: 3 });
    expect(goalOf(6, f).line).toMatch(/Red Sails/);
    void played;
  });
});
