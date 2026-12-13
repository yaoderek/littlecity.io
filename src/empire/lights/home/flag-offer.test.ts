// (Home 06d) The Flag's offer said by the rules: `Empire.flagOffer()`, the rules' own offer (./offer.ts) with
// what is missing, and once offered it stays offered (kept in Home's bag; an older save without it loads).

import { describe, expect, test } from 'vitest';
import { resolveScenario, scenario } from '@/scenario';
import type { TerrainBuilder, TownBuilder } from '@/scenario/builder';
import { createEmpire, type Good } from '../../lights-api';
import { flagOffer, type OfferFacts } from './offer';
import { knowingGold, play } from '../testing';

const facts = (people: number, has: Good[], o: Partial<OfferFacts> = {}): OfferFacts => ({
  knows: () => false,
  people,
  bestGoods: has.length,
  bestHas: has,
  built: new Set(),
  flags: 0,
  ...o,
});

describe('the Flag offer, pure', () => {
  // (Home 06e) Twelve people and two finished goods at one home.
  test('12 people with apples only: not offered, one good short', () => {
    expect(flagOffer(facts(12, ['apples']), false)).toEqual({
      offered: false,
      people: 12,
      peopleShort: 0,
      goods: ['apples'],
      goodsShort: 1,
      need: { people: 12, goods: 2 },
    });
  });
  test('12 people with apples and loaves: offered', () => {
    expect(flagOffer(facts(12, ['apples', 'loaves']), false)).toMatchObject({ offered: true, peopleShort: 0, goodsShort: 0, goods: ['apples', 'loaves'], need: { goods: 2 } });
  });
  test('11 people with apples and loaves: not offered, one person short', () => {
    expect(flagOffer(facts(11, ['apples', 'loaves']), false)).toMatchObject({ offered: false, peopleShort: 1, goodsShort: 0 });
  });
  test('once offered (latched) it stays offered with fewer people and goods; a planted Flag or the idea also offers it', () => {
    expect(flagOffer(facts(3, []), true)).toMatchObject({ offered: true, peopleShort: 9, goodsShort: 2 });
    expect(flagOffer(facts(3, [], { flags: 1 }), false).offered).toBe(true);
    expect(flagOffer(facts(3, [], { knows: (i) => i === 'flag' }), false).offered).toBe(true);
  });
});

/** Flat land with the sea along the south. */
const shore = (t: TerrainBuilder) => {
  t.flat(1);
  t.water(0, 32, 47, 47);
};
const onShore = (build: (b: TownBuilder) => void) => resolveScenario(scenario({ name: 'lights.goods', seed: 1, terrain: shore, build }));
/** A square with a stall and an inn, a windmill with its field and two houses that bake, an orchard, homes beside it (goods.test's core set, near). */
const goodTown = (b: TownBuilder) => {
  b.plaza(29, 19, 35, 25);
  b.put('stall', 31, 21).put('stall', 31, 24);
  b.put('fountain', 34, 23);
  b.house(30, 17, { w: 3, d: 2, floors: 2, color: 1 });
  b.path(36, 22, 39, 23);
  b.put('windmill', 40, 22).put('windmill', 40, 22);
  b.house(37, 18, { floors: 2, w: 2, d: 2 }).house(40, 18, { floors: 2, w: 2, d: 2 }).path(37, 20, 41, 20);
  b.garden(39, 24, 42, 27);
  for (let x = 34; x <= 42; x += 2) for (let z = 12; z <= 14; z += 2) b.put('tree', x, z);
  for (let i = 0; i < 8; i++) b.house(16 + (i % 4) * 3, 17 + Math.floor(i / 4) * 5, { floors: 2, w: 2, d: 2, color: i });
  b.path(16, 20, 28, 21).path(16, 25, 28, 26);
};

describe('Empire.flagOffer()', () => {
  test('a new game: not offered, short of twelve people and two goods', () => {
    const e = createEmpire(1, null, 0);
    expect(e.flagOffer()).toMatchObject({ offered: false, peopleShort: 12, goodsShort: 2, goods: [], need: { people: 12, goods: 2 } });
  });

  test('a town of many with goods at its doors is offered the Flag; it stays offered when the town is gone, and after a reload', () => {
    const e = knowingGold();
    const empty = onShore(() => {});
    e.see(empty.world, empty.shape, empty.dressing, null);
    const t = onShore(goodTown);
    e.see(t.world, t.shape, t.dressing, null);
    const at = play(e, 1200);
    const o = e.flagOffer();
    expect(o.people, JSON.stringify(o)).toBeGreaterThanOrEqual(12);
    expect(o.goods.length).toBeGreaterThanOrEqual(2);
    // (Home 06e) Only finished goods are listed, though a field and a Windmill stand by these homes.
    expect(o.goods.filter((g) => g === 'grain' || g === 'flour')).toEqual([]);
    expect(o).toMatchObject({ offered: true, peopleShort: 0, goodsShort: 0 });
    // The town pulled down: nobody counted, nothing reaching a home; still offered.
    e.see(empty.world, empty.shape, empty.dressing, null);
    play(e, 5, at);
    expect(e.flagOffer()).toMatchObject({ offered: true, people: 0, peopleShort: 12, goodsShort: 2 });
    expect(e.specials().some((x) => x.piece === 'flag')).toBe(true);
    // Kept in the save.
    const again = createEmpire(1, e.snapshot(), 0);
    again.see(empty.world, empty.shape, empty.dressing, null);
    play(again, 1);
    expect(again.flagOffer().offered).toBe(true);
  });

  test('an older save, with no mark and a Home bag of its own day, loads and plays, and is not offered with nobody', () => {
    const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
    for (const bag of [undefined, { once: ['gold'] }, { once: ['gold'], sold: true }, 'broken']) {
      const e = createEmpire(1, { ...base, content: bag === undefined ? {} : { '@home': bag } }, 0);
      const empty = onShore(() => {});
      e.see(empty.world, empty.shape, empty.dressing, null);
      play(e, 2);
      expect(e.flagOffer()).toMatchObject({ offered: false, peopleShort: 12 });
    }
  });
});
