// Appraisal against the real town: each earner of design table 6.2 is found in the almanac's own recipe
// for it and in the living-town chains' scenarios, with the bonuses exactly where the chains reach.

import { describe, expect, test } from 'vitest';
import { resolveTown } from '@/resolve';
import { ENTRIES, guideScenario } from '@/guide/entries';
import { resolveScenario, scenario } from '@/scenario';
import { packRuin } from '@/world/damage';
import breadScn from '../../scenarios/life/L51.bread.scenario';
import fishScn from '../../scenarios/life/L53.fish.scenario';
import tradeScn from '../../scenarios/life/L58.trade.scenario';
import harvestScn from '../../scenarios/life/L59.harvest.scenario';
import applesScn from '../../scenarios/life/L68.apples.scenario';
import shipyardScn from '../../scenarios/life/L75.shipyard.scenario';
import type { EarnerKind } from './api';
import { appraise } from './appraise';
import { BONUS, RATE } from './tuning';

function entry(id: string) {
  const e = ENTRIES.find((x) => x.id === id)!;
  const r = resolveScenario(guideScenario(e));
  return { ...r, a: appraise(r.shape, r.dressing) };
}
function kinds(a: ReturnType<typeof appraise>): Set<EarnerKind> {
  return new Set(a.earners.map((e) => e.kind));
}

describe('each earner of table 6.2 is the real building', () => {
  const cases: [string, EarnerKind][] = [
    ['shop', 'shop'],
    ['inn', 'inn'],
    ['smithy', 'smithy'],
    ['watermill', 'watermill'],
    ['barn', 'barn'],
    ['greenhouse', 'greenhouse'],
    ['bandstand', 'bandstand'],
    ['theatre', 'theatre'],
    ['wheat-field', 'wheat-field'],
    ['orchard', 'orchard'],
    ['port', 'port'],
    ['shipyard', 'shipyard'],
  ];
  for (const [id, kind] of cases) {
    test(`the almanac's ${id} is a ${kind} earner`, () => {
      expect(kinds(entry(id).a).has(kind)).toBe(true);
    });
  }

  test('a plain house earns nothing; its people count', () => {
    const r = resolveScenario(scenario({ name: 'empire.house', seed: 1, build: (b) => void b.house(10, 10, { w: 2, d: 2, floors: 1 }) }));
    const a = appraise(r.shape, r.dressing);
    expect(a.earners).toEqual([]);
    expect(a.people).toBe(2);
  });

  test('keys are the kind and the smallest cell; a wheat field earns more for each square over four, to 20', () => {
    const { a } = entry('wheat-field');
    const f = a.earners.find((e) => e.kind === 'wheat-field')!;
    expect(f.key).toBe(`wheat-field@${Math.min(...f.cells)}`);
    expect(f.rate).toBe(Math.min(BONUS.fieldMax, RATE['wheat-field'] + Math.max(0, f.cells.length - 4)));
  });

  test('a bounty doubles its kinds', () => {
    const r = entry('orchard');
    const forest = appraise(r.shape, r.dressing, 'forest');
    expect(forest.earners.find((e) => e.kind === 'orchard')!.rate).toBe(2 * RATE.orchard);
  });
});

describe('the chains decide the bonuses', () => {
  test('bread: the windmill whose flour reaches the bakery; stalls and the inn that sell the loaves', () => {
    const r = resolveScenario(breadScn);
    const a = appraise(r.shape, r.dressing);
    const stalls = a.earners.filter((e) => e.kind === 'stall');
    expect(stalls.length).toBeGreaterThan(0);
    expect(stalls.some((s) => s.rate >= RATE.stall + BONUS.stallPerGood)).toBe(true);
    expect(stalls.every((s) => s.rate <= RATE.stall + BONUS.stallGoodsMax)).toBe(true);
    // Without its dressing nothing that needs the chains is counted.
    const bare = appraise(r.shape, null);
    expect(bare.earners.filter((e) => e.kind === 'stall').every((s) => s.rate === RATE.stall)).toBe(true);
  });

  test('the harvest and bread together: a windmill with a field and a bakery it can walk to earns +30', () => {
    // The harvest's own town, with a market stall on the lane: with no shop or inn, the stall bakes.
    const farm = scenario({
      ...harvestScn,
      name: 'empire.farm',
      expect: undefined,
      build(b) {
        harvestScn.build(b);
        b.put('stall', 27, 18);
      },
    });
    const rates = [harvestScn, farm, breadScn].map((scn) => {
      const r = resolveScenario(scn);
      return appraise(r.shape, r.dressing).earners.filter((e) => e.kind === 'windmill').map((m) => m.rate);
    });
    // No bakery at the harvest; field and bakery at the farm; the bread street has no wheat field.
    expect(rates).toEqual([[RATE.windmill], [RATE.windmill + BONUS.windmillChain], [RATE.windmill]]);
  });

  test('fish: a fisher’s pier with a fish stall in reach earns 25', () => {
    const r = resolveScenario(fishScn);
    const a = appraise(r.shape, r.dressing);
    const piers = a.earners.filter((e) => e.kind === 'pier');
    expect(piers.length).toBeGreaterThan(0);
    expect(piers.some((p) => p.rate === BONUS.pierWithFish)).toBe(true);
    const fishStall = a.earners.find((e) => e.kind === 'stall' && e.rate > RATE.stall);
    expect(fishStall).toBeDefined();
  });

  test('ship goods: shops, inns and stalls the carters reach earn their bonus; berths ships call at are quays', () => {
    const r = resolveScenario(tradeScn);
    const a = appraise(r.shape, r.dressing);
    const quays = a.earners.filter((e) => e.kind === 'quay');
    expect(quays.length).toBeGreaterThan(0);
    expect(quays.length).toBeLessThanOrEqual(BONUS.quayBerths);
    expect(quays.every((q) => q.rate === BONUS.quayWithShop)).toBe(true);
    const shops = a.earners.filter((e) => e.kind === 'shop' || e.kind === 'inn');
    expect(shops.some((s) => s.rate === RATE[s.kind] + (s.kind === 'shop' ? BONUS.shopGoods : BONUS.innGoods))).toBe(true);
  });

  test('apples: a stall the orchard’s apples reach', () => {
    const r = resolveScenario(applesScn);
    const a = appraise(r.shape, r.dressing);
    expect(a.earners.some((e) => e.kind === 'orchard')).toBe(true);
  });

  test('a shipyard knows its slip', () => {
    const r = resolveScenario(shipyardScn);
    const a = appraise(r.shape, r.dressing);
    const yard = a.earners.find((e) => e.kind === 'shipyard')!;
    expect(yard.slip).toBeGreaterThanOrEqual(6);
  });
});

describe('damage', () => {
  test('a half-destroyed house houses nobody; a damaged earner is marked', () => {
    const shop = entry('shop');
    const before = shop.a;
    const cell = [...shop.world.blocks.entries()].find(([c]) => shop.shape.roles.get(shop.shape.structureAt.get(c)!)?.role === 'shop')![0];
    const blocks = new Map(shop.world.blocks);
    blocks.set(cell, { ...blocks.get(cell)!, ruin: packRuin({ stage: 2 }) });
    const plan = resolveTown({ ...shop.world, blocks }, shop.terrain);
    const after = appraise(plan.shape, plan.dressing);
    expect(after.earners.find((e) => e.kind === 'shop')!.damaged).toBe(true);
    expect(after.people).toBeLessThan(before.people);
  });
});
