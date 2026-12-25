// Round A (docs/lights/discovery-a.md; docs/lights/CONTRACTS.md, Round A): the mends and proposals the first
// play-through of chapters 1 and 2 asked for.

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { ENTRIES } from '@/guide/entries';
import { createEmpire, type EmpireEvents } from '../lights-api';
import { findProducers } from './home/gold';
import { knowingGold, play, played, town } from './testing';
import { PENCIL, BLOCK_EASE, BLOCK_PRICE, BOAT_SIGHTED, FIRE_LEVELS, FIRST_BOAT, PRIZE_BLOCKS_MIN, PRIZE_GOLD_PER_BLOCK, RATE, RIPEN, SWELL } from './tuning';

const entry = (id: string) => ENTRIES.find((e) => e.id === id)!;

describe('mend 1: a discovery pays by what the player built', () => {
  test('a thing made only of free ground pays the least prize (2 blocks, 8 gold)', () => {
    const e = knowingGold();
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
    expect(e.blockPrice(1)).toBe(Math.ceil(BLOCK_PRICE.first * BLOCK_PRICE.ease.from)); // the first bought, eased in (Home 06a3)
  });
});

describe('(Platform 29) no plaza bonus: a shop pays its own rate, stall or no stall beside it', () => {
  test('a shop on a plaza with a stall is worth the same as one alone', () => {
    const plain = town((b) => entry('shop').build(b));
    const shop = findProducers(plain.shape, plain.dressing, null).find((p) => p.kind === 'shop' || p.kind === 'bakery')!;
    const market = town((b) => {
      entry('shop').build(b);
      b.put('stall', 20, 21);
    });
    const withStall = findProducers(market.shape, market.dressing, null).find((p) => p.key === shop.key)!;
    expect(withStall.base).toBe(shop.base);
    expect(shop.base).toBe(RATE[shop.kind]);
  });
});

describe('proposal 10: swelling bubbles', () => {
  const orchard = (b: Parameters<Parameters<typeof played>[0]>[0]) => {
    for (let x = 10; x <= 14; x += 2) for (let z = 10; z <= 12; z += 2) b.put('tree', x, z);
    b.house(20, 20, { w: 2, d: 1 });
  };

  test('a ripe bubble left alone swells: plain, plump, heavy, bursting; worth half its rate a second more; crew by size', () => {
    const e = knowingGold();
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

  test('(Home 33) it swells through time away too, a quarter of twenty minutes at most', () => {
    const e = createEmpire(1, null, 0);
    const { t: town_ } = played(orchard, e);
    const t = play(e, RIPEN + 20);
    const back = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), t.now + 3600_000);
    back.see(town_.world, town_.shape, town_.dressing, null);
    back.tick(t.now + 3600_000, 0);
    back.tick(t.now + 3600_000 + 16, 0.016);
    expect(back.ripe()[0]!.size).toBe(2);
  });
});

describe('proposal 1: build up the fire', () => {
  // (Slice 04) The first fire lights 20 columns round it (FIRE_START_REACH), built up to 23, 26, 29.
  test('60, 160, 360 gold for reach 23, 26, 29 from 20; each answers the landing\'s great light; kept in lights() after a restore', () => {
    const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
    const e = createEmpire(1, { ...base, gold: 1000 }, 0);
    expect(e.fire).toEqual({ level: 0, reach: 20, price: FIRE_LEVELS[0].price });
    expect(e.feedFire()).toBeNull(); // where the fire stands is not known yet
    e.setFire(40, 50);
    expect(e.feedFire()).toEqual({ id: 'fire', x: 40, z: 50, great: true, reach: 23 });
    expect(e.feedFire()!.reach).toBe(26);
    expect(e.feedFire()!.reach).toBe(29);
    expect(e.fire).toEqual({ level: 3, reach: 29, price: null });
    expect(e.feedFire()).toBeNull();
    expect(e.gold).toBe(1000 - 60 - 160 - 360);
    const back = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), 0);
    expect(back.lights()).toContainEqual({ id: 'fire', x: 40, z: 50, great: true, reach: 29 });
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

describe('pencil on the ground', () => {
  const shopPrize = (pen: ((e: ReturnType<typeof createEmpire>) => void) | null, wait = 0) => {
    const e = createEmpire(1, null, 0);
    const empty = town(() => {});
    e.see(empty.world, empty.shape, empty.dressing, null);
    pen?.(e);
    if (wait) play(e, wait);
    const t = town((b) => entry('shop').build(b), entry('shop').seed);
    let got: EmpireEvents['discovered'] | null = null;
    e.on('discovered', (p) => p.entry === 'shop' && (got = p));
    e.see(t.world, t.shape, t.dressing, null);
    return got as EmpireEvents['discovered'] | null;
  };

  test('built inside the pencil within 300 s: the prize ×1.5, rounded up; too far, too late or cleared: as usual', () => {
    const plain = shopPrize(null)!;
    const pencilled = shopPrize((e) => e.pencil({ entry: 'shop', at: key(19, 1, 19) }))!;
    expect(pencilled.blocks).toBe(Math.ceil(plain.blocks * PENCIL.bonus));
    expect(pencilled.gold).toBe(Math.ceil(plain.gold * PENCIL.bonus));
    expect(shopPrize((e) => e.pencil({ entry: 'shop', at: key(30, 1, 30) }))!.blocks).toBe(plain.blocks);
    expect(shopPrize((e) => e.pencil({ entry: 'shop', at: key(19, 1, 19) }), PENCIL.within + 5)!.blocks).toBe(plain.blocks);
    expect(
      shopPrize((e) => {
        e.pencil({ entry: 'shop', at: key(19, 1, 19) });
        e.pencil(null);
      })!.blocks,
    ).toBe(plain.blocks);
  });
});

describe('(Platform 29) felling leaves what is not hers to fell', () => {
  test("never an orchard's tree, nor the good timber's", () => {
    const e = createEmpire(1, null, 0);
    e.setFinds([{ id: 't', kind: 'timber', x: 30, z: 12, landmass: 0 }]);
    played((b) => {
      b.house(20, 10, { w: 2, d: 2 });
      for (let x = 14; x <= 18; x += 2) for (let z = 10; z <= 12; z += 2) b.put('tree', x, z); // an orchard by the house
      for (let x = 28; x <= 32; x += 2) b.put('tree', x, 12); // the good timber
      b.put('tree', 24, 16); // a wild tree
    }, e);
    play(e, FIRST_BOAT + 2);
    expect(e.fellable()).toEqual([key(24, 1, 16)]);
    expect(e.fell(key(16, 1, 10))).toBeNull();
    expect(e.fell(key(30, 1, 12))).toBeNull();
  });
});
