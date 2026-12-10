// Round A (docs/lights/discovery-a.md; docs/lights/CONTRACTS.md, Round A): the mends and proposals the first
// play-through of chapters 1 and 2 asked for.

import { describe, expect, test } from 'vitest';
import { ENTRIES } from '@/guide/entries';
import { createEmpire, type EmpireEvents } from '../lights-api';
import { findProducers } from './gold';
import { countWants, wantsOf } from './happiness';
import { play, played, town } from './testing';
import { BLOCK_EASE, BLOCK_PRICE, BOAT_SIGHTED, FIRE_LEVELS, FIRST_BOAT, FUN_SERVES, MARKET_BONUS, PRIZE_BLOCKS_MIN, PRIZE_GOLD_PER_BLOCK, RATE, RIPEN, SWELL } from './tuning';

const entry = (id: string) => ENTRIES.find((e) => e.id === id)!;

describe('mend 1: a discovery pays by what the player built', () => {
  test('a thing made only of free ground pays the least prize (2 blocks, 8 gold)', () => {
    const e = createEmpire(1, null, 0);
    const found: EmpireEvents['discovered'][] = [];
    e.on('discovered', (p) => found.push(p));
    played((b) => entry('kickabout-green').build(b), e, entry('kickabout-green').seed);
    const green = found.find((f) => f.entry === 'kickabout-green')!;
    expect(green).toMatchObject({ blocks: PRIZE_BLOCKS_MIN, gold: PRIZE_BLOCKS_MIN * PRIZE_GOLD_PER_BLOCK });
    expect(PRIZE_BLOCKS_MIN * PRIZE_GOLD_PER_BLOCK).toBe(8);
    for (const f of found) expect(f.blocks).toBe(PRIZE_BLOCKS_MIN);
  });

  test('a building of many blocks pays more', () => {
    const e = createEmpire(1, null, 0);
    const found: EmpireEvents['discovered'][] = [];
    e.on('discovered', (p) => found.push(p));
    played((b) => entry('town-hall').build(b), e, entry('town-hall').seed);
    expect(found.find((f) => f.entry === 'town-hall')!.blocks).toBeGreaterThan(PRIZE_BLOCKS_MIN);
  });
});

describe('mend 5: the bought blocks ease back', () => {
  test('one step back for each minute of play without buying, never below the first price', () => {
    const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
    const e = createEmpire(1, { ...base, gold: 10_000 }, 0);
    expect(e.buyBlocks(5)).toBe(true);
    const dear = e.blockPrice(1);
    const t = play(e, BLOCK_EASE + 1);
    expect(e.blockPrice(1)).toBeLessThan(dear);
    play(e, BLOCK_EASE * 10, t);
    expect(e.blockPrice(1)).toBe(BLOCK_PRICE.first);
  });
});

describe('mend 6: a playing field serves the 20 people nearest it', () => {
  test('one green in a big town meets only the share of it that it serves', () => {
    const t = town((b) => {
      b.house(6, 6, { w: 5, d: 4, floors: 2 }).house(14, 6, { w: 5, d: 4, floors: 2 }).house(22, 6, { w: 5, d: 4, floors: 2 });
      entry('kickabout-green').build(b);
    });
    const c = countWants(t.shape, null, new Set());
    expect(c.homeCap).toBeGreaterThanOrEqual(60);
    expect(c.fun).toBe(FUN_SERVES);
    expect(wantsOf(c, c.homeCap!, 0, false).fun).toBeCloseTo(FUN_SERVES / c.homeCap!);
  });
});

describe('mend 7: the stall and the shop need each other', () => {
  test('a shop on a plaza with a stall earns half as much again; the stall out-earns a plain shop', () => {
    const plain = town((b) => entry('shop').build(b));
    const shop = findProducers(plain.shape, plain.dressing, null).find((p) => p.kind === 'shop' || p.kind === 'bakery')!;
    const market = town((b) => {
      entry('shop').build(b);
      b.put('stall', 20, 21);
    });
    const withStall = findProducers(market.shape, market.dressing, null).find((p) => p.key === shop.key)!;
    expect(withStall.base).toBeCloseTo(shop.base * MARKET_BONUS);
    expect(RATE.stall).toBeGreaterThan(RATE.shop);
  });
});

describe('proposal 10: swelling bubbles', () => {
  const orchard = (b: Parameters<Parameters<typeof played>[0]>[0]) => {
    for (let x = 10; x <= 14; x += 2) for (let z = 10; z <= 12; z += 2) b.put('tree', x, z);
    b.house(20, 20, { w: 2, d: 1 });
  };

  test('a ripe bubble left alone swells: plain, plump, heavy, bursting; worth half its rate a second more; crew by size', () => {
    const e = createEmpire(1, null, 0);
    played(orchard, e);
    let t = play(e, RIPEN + 20);
    const r = () => e.ripe()[0]!;
    expect(r().size).toBe(0);
    const rate = e.producers().find((p) => p.key === r().key)!.rate;
    t = play(e, SWELL.sizes[1], t);
    expect(r().size).toBe(1);
    t = play(e, SWELL.sizes[2] - SWELL.sizes[1], t);
    expect(r().size).toBe(2);
    t = play(e, SWELL.sizes[3] - SWELL.sizes[2], t);
    expect(r().size).toBe(3);
    const g = e.gather(r().key, 'tap')!;
    expect(g.crew).toBe(4);
    // Tapping seldom earns about what tapping often would have: half the rate for every second waited.
    expect(g.gold).toBeGreaterThan(0.5 * rate * SWELL.sizes[3]);
    void t;
  });

  test('it swells through time away too, up to the away limit', () => {
    const e = createEmpire(1, null, 0);
    const { t: town_ } = played(orchard, e);
    const t = play(e, RIPEN + 20);
    const back = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), t.now + 3600_000);
    back.see(town_.world, town_.shape, town_.dressing, null);
    back.tick(t.now + 3600_000, 0);
    back.tick(t.now + 3600_000 + 16, 0.016);
    expect(back.ripe()[0]!.size).toBe(3);
  });
});

describe('proposal 1: build up the fire', () => {
  test('60, 160, 360 gold for reach 13, 16, 19; each answers the landing\'s great light; kept in lights() after a restore', () => {
    const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
    const e = createEmpire(1, { ...base, gold: 1000 }, 0);
    expect(e.fire).toEqual({ level: 0, reach: 10, price: FIRE_LEVELS[0].price });
    expect(e.feedFire()).toBeNull(); // where the fire stands is not known yet
    e.setFire(40, 50);
    expect(e.feedFire()).toEqual({ id: 'fire', x: 40, z: 50, great: true, reach: 13 });
    expect(e.feedFire()!.reach).toBe(16);
    expect(e.feedFire()!.reach).toBe(19);
    expect(e.fire).toEqual({ level: 3, reach: 19, price: null });
    expect(e.feedFire()).toBeNull();
    expect(e.gold).toBe(1000 - 60 - 160 - 360);
    const back = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), 0);
    expect(back.lights()).toContainEqual({ id: 'fire', x: 40, z: 50, great: true, reach: 19 });
    const poor = createEmpire(1, { ...base, gold: 59 }, 0);
    poor.setFire(40, 50);
    expect(poor.feedFire()).toBeNull();
  });
});

describe('proposal 7(a): the sail shows before she lands', () => {
  test('the boat event 12 s out with who is aboard; people go up only when they step ashore', () => {
    const e = createEmpire(1, null, 0);
    const log: string[] = [];
    e.on('boat', (p) => log.push(`sail ${p.n} in ${Math.round(p.landsIn)}`));
    e.on('settlers', (p) => log.push(`ashore ${p.n}`));
    played((b) => b.house(10, 10, { w: 4, d: 2 }), e);
    let t = play(e, FIRST_BOAT - BOAT_SIGHTED + 1);
    expect(log).toEqual([`sail 4 in ${BOAT_SIGHTED}`]);
    expect(e.people).toBe(0);
    t = play(e, BOAT_SIGHTED, t);
    expect(log).toEqual([`sail 4 in ${BOAT_SIGHTED}`, 'ashore 4']);
    expect(e.people).toBe(4);
    void t;
  });
});
