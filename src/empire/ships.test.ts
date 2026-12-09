import { describe, expect, test } from 'vitest';
import { HOME, type EmpireState, type PurseState, type RegionId } from './api';
import { makeChart, middleOf, neighbours, ringOf } from './chart';
import { addShip, advanceShips, callPay, CHEST_HOURS, chooseRoute, cycleSeconds, directionOf, fitFor, flagshipOf, headingOf, inkFrom, LOADING_S, routeSquares, SHIP_KINDS, skiffDue, traderAt } from './ships';
import { SHIPS } from './tuning';

const chart = makeChart(5);
const HOUR = 3_600_000;

/** A bare empire record: the ledger's own maker is not needed for the ships' sums. */
function fake(): EmpireState {
  return {
    v: 1, id: 't', name: 't', seed: 5, chartGen: 1, created: 0, updated: 0, play: 0, calendar: 0, coins: 0,
    owned: {} as EmpireState['owned'], rank: 3, giftDue: null, at: HOME, regions: {}, ships: [], keels: [], inked: [HOME],
    requests: { open: [], made: 0, nextAt: 0 }, raids: { nextAt: Infinity, count: 0, held: 0 }, built: [], fish: {},
    lightning: { charges: 3, nextAt: 0 }, colour: 0,
  };
}
function withQuay(s: EmpireState, region: RegionId, rate = 30): void {
  const quay: PurseState = { key: `quay@${100 + region}`, amount: 0, t: 0, rate, cap: 60, since: 0 };
  s.regions[region] = { id: region, world: null, natural: {}, placed: {}, purses: [quay], harvested: {}, people: 0 };
}
const chest = (s: EmpireState, region: RegionId) => s.regions[region]!.purses.find((p) => p.key.startsWith('chest@'));
const plainNear = (ring: number) => chart.regions.find((r) => r.ring === ring && r.bounty === 'island')!.id;

describe('the ships', () => {
  test('speeds, waters and sight are the design\'s', () => {
    expect([SHIP_KINDS.skiff.speed, SHIP_KINDS.cog.speed, SHIP_KINDS.galleon.speed]).toEqual([5, 8, 11]);
    expect(fitFor('skiff', 2)).toBe(true);
    expect(fitFor('skiff', 3)).toBe(false);
    expect(fitFor('cog', 6)).toBe(true);
    expect(fitFor('cog', 7)).toBe(false);
    expect(fitFor('galleon', 12)).toBe(true);
  });

  test('the first ship is the flagship; a bigger one replaces it and the old one trades', () => {
    const s = fake();
    const skiff = addShip(s, 'skiff', HOME, middleOf(HOME), 0);
    expect(skiff.role).toBe('flagship');
    const cog = addShip(s, 'cog', HOME, middleOf(HOME), 0);
    expect(cog.role).toBe('flagship');
    expect(skiff.role).toBe('trader');
    const cog2 = addShip(s, 'cog', HOME, middleOf(HOME), 0);
    expect(cog2.role).toBe('trader');
    expect(flagshipOf(s)).toBe(cog);
    expect(new Set(s.ships.map((x) => x.id)).size).toBe(3);
  });

  test('a skiff is due once there is a boathouse at Hamlet, and only once', () => {
    const s = fake();
    s.rank = 0;
    expect(skiffDue(s, true)).toBe(false);
    s.rank = 1;
    expect(skiffDue(s, false)).toBe(false);
    expect(skiffDue(s, true)).toBe(true);
    addShip(s, 'skiff', HOME, middleOf(HOME), 0);
    expect(skiffDue(s, true)).toBe(false);
  });

  test('headings match the camera\'s yaw: 0 north, 90 west', () => {
    expect(headingOf(0, -1)).toBeCloseTo(0);
    expect(headingOf(-1, 0)).toBeCloseTo(90);
    expect(headingOf(0, 1)).toBeCloseTo(180);
    expect(headingOf(1, 0)).toBeCloseTo(270);
    const [dx, dz] = directionOf(90);
    expect(dx).toBeCloseTo(-1);
    expect(dz).toBeCloseTo(0);
  });

  test('a ship inks the regions within its sight, nearest first', () => {
    const s = fake();
    const fresh = inkFrom(s, 'skiff', middleOf(HOME));
    expect(fresh.length).toBe(8);
    expect(new Set(s.inked)).toEqual(new Set([HOME, ...neighbours(HOME)]));
    expect(inkFrom(s, 'skiff', middleOf(HOME))).toEqual([]);
    const far = inkFrom(s, 'galleon', middleOf(HOME));
    expect(far.length).toBe(49 - 9);
    expect(ringOf(far[0]!)).toBe(2);
  });
});

describe('trading routes', () => {
  test('no quay at home, or none to go to: it stays moored', () => {
    const s = fake();
    addShip(s, 'skiff', HOME, middleOf(HOME), 0);
    const cog = addShip(s, 'cog', HOME, middleOf(HOME), 0);
    const trader = addShip(s, 'cog', HOME, middleOf(HOME), 0);
    expect(cog.role).toBe('flagship');
    expect(chooseRoute(s, chart, trader)).toBeNull();
    withQuay(s, HOME);
    expect(chooseRoute(s, chart, trader)).toBeNull();
    advanceShips(s, chart, HOUR);
    expect(trader.route).toBeUndefined();
  });

  test('the richest quay in its waters; a foreign port once it is inked', () => {
    const s = fake();
    withQuay(s, HOME);
    const near = plainNear(2), richer = plainNear(4);
    withQuay(s, near, 30);
    withQuay(s, richer, 80);
    const galleon = addShip(s, 'galleon', HOME, middleOf(HOME), 0);
    const trader = addShip(s, 'cog', HOME, middleOf(HOME), 0);
    expect(galleon.role).toBe('flagship');
    expect(chooseRoute(s, chart, trader)).toBe(richer);
    // A skiff carries nothing.
    const skiff = addShip(s, 'skiff', HOME, middleOf(HOME), 0);
    expect(chooseRoute(s, chart, skiff)).toBeNull();
    const port = chart.regions.find((r) => r.bounty === 'port' && r.waters === 'middle')!.id;
    s.inked.push(port);
    expect(chooseRoute(s, chart, trader)).toBe(port);
  });

  test('calls pay squares ÷ 100 × cargo, half again between different bounties', () => {
    const plain = plainNear(3);
    // Cargo is the ledger's tuning (SHIPS): read here rather than copied, since the ledger retuned it.
    expect(callPay(chart, 'cog', HOME, plain)).toBeCloseTo((routeSquares(HOME, plain) / 100) * SHIPS.cog.cargo);
    const forest = chart.regions.find((r) => r.ring === 1 && r.bounty === 'forest')!.id;
    expect(callPay(chart, 'galleon', HOME, forest)).toBeCloseTo((routeSquares(HOME, forest) / 100) * SHIPS.galleon.cargo * 1.5);
  });

  test('a voyage over clock time pays each call into the chests; time away counts', () => {
    const s = fake();
    withQuay(s, HOME);
    const other = plainNear(3);
    withQuay(s, other);
    addShip(s, 'galleon', HOME, middleOf(HOME), 0);
    const trader = addShip(s, 'cog', HOME, middleOf(HOME), 0);
    const t0 = 1_000_000;
    advanceShips(s, chart, t0);
    expect(trader.route).toMatchObject({ to: other, leg: 0 });
    const cycle = cycleSeconds('cog', HOME, other) * 1000;
    const sail = (routeSquares(HOME, other) / 8) * 1000;
    // Half way out: no call yet, the ship is between the islands.
    expect(advanceShips(s, chart, t0 + sail / 2)).toEqual([]);
    // Under way it keeps to the channels: on a line of them, where no land or dock ever is.
    expect(trader.at.sx % 48 === 0 || trader.at.sz % 48 === 0).toBe(true);
    // Arrives out: one call, at the other island.
    const out = advanceShips(s, chart, t0 + sail + 1);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ region: other, foreign: false });
    expect(out[0]!.coins).toBeCloseTo(callPay(chart, 'cog', HOME, other));
    // Ten round trips later (time away): twenty calls in all, every one paid.
    const calls = advanceShips(s, chart, t0 + 10 * cycle + 1);
    expect(calls.length).toBe(19);
    const paid = chest(s, HOME)!.amount + chest(s, other)!.amount;
    expect(paid).toBeCloseTo(20 * callPay(chart, 'cog', HOME, other));
    expect(traderAt(trader).sailing || trader.route!.leg > 0).toBe(true);
  });

  test('a trader keeps to the channels the whole way, out and back', () => {
    const s = fake();
    withQuay(s, HOME);
    const other = plainNear(3);
    withQuay(s, other);
    addShip(s, 'galleon', HOME, middleOf(HOME), 0);
    const trader = addShip(s, 'cog', HOME, middleOf(HOME), 0);
    advanceShips(s, chart, 0);
    const cycle = cycleSeconds('cog', HOME, other) * 1000;
    for (let t = 0; t < cycle; t += cycle / 97) {
      advanceShips(s, chart, t);
      const p = traderAt(trader).at;
      expect(Math.abs(p.sx - Math.round(p.sx / 48) * 48) < 1e-6 || Math.abs(p.sz - Math.round(p.sz / 48) * 48) < 1e-6, `${p.sx},${p.sz}`).toBe(true);
    }
  });

  test('a clock gone backwards is no time', () => {
    const s = fake();
    withQuay(s, HOME);
    withQuay(s, plainNear(3));
    addShip(s, 'galleon', HOME, middleOf(HOME), 0);
    const trader = addShip(s, 'cog', HOME, middleOf(HOME), 0);
    advanceShips(s, chart, 10 * HOUR);
    advanceShips(s, chart, 10 * HOUR + 60_000);
    const leg = trader.route!.leg;
    expect(advanceShips(s, chart, 5 * HOUR)).toEqual([]);
    expect(trader.route!.leg).toBe(leg);
  });

  test('chests hold eight hours of their routes\' pay; then the ship waits', () => {
    const s = fake();
    withQuay(s, HOME);
    const other = plainNear(2);
    withQuay(s, other);
    addShip(s, 'galleon', HOME, middleOf(HOME), 0);
    addShip(s, 'cog', HOME, middleOf(HOME), 0);
    advanceShips(s, chart, 0);
    advanceShips(s, chart, 7 * 24 * HOUR);
    const pay = callPay(chart, 'cog', HOME, other);
    const perHour = (pay * 3600) / cycleSeconds('cog', HOME, other);
    // The first chest to fill holds the ship there.
    const full = [HOME, other].map((r) => chest(s, r)!).filter((c) => c.amount >= c.cap - 1e-6);
    expect(full.length).toBeGreaterThanOrEqual(1);
    for (const c of full) expect(c.cap).toBeCloseTo(CHEST_HOURS * perHour);
    // Waiting: nothing more is paid however long the player is away…
    expect(advanceShips(s, chart, 14 * 24 * HOUR)).toEqual([]);
    // …until a chest is emptied.
    chest(s, HOME)!.amount = 0;
    chest(s, other)!.amount = 0;
    expect(advanceShips(s, chart, 14 * 24 * HOUR + (LOADING_S + 1) * 1000).length).toBeGreaterThan(0);
  });

  test('a call at a foreign port pays nothing there; the next call home pays double', () => {
    const s = fake();
    withQuay(s, HOME);
    const port = chart.regions.find((r) => r.bounty === 'port' && r.waters === 'middle')!.id;
    s.inked.push(port);
    addShip(s, 'galleon', HOME, middleOf(HOME), 0);
    const trader = addShip(s, 'cog', HOME, middleOf(HOME), 0);
    advanceShips(s, chart, 0);
    expect(trader.route!.to).toBe(port);
    const calls = advanceShips(s, chart, cycleSeconds('cog', HOME, port) * 1000 - 1);
    expect(calls.map((c) => c.foreign)).toEqual([true, false]);
    expect(calls[0]!.coins).toBe(0);
    expect(calls[1]!.coins).toBeCloseTo(2 * callPay(chart, 'cog', HOME, port));
  });
});
