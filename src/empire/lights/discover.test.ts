// Discovery (design 7.5): the first of each almanac building pays blocks (2 to 12 by size) and gold, once;
// The town asks suggests three that could be made now.

import { describe, expect, test } from 'vitest';
import { COLLECTION } from '@/guide/collection';
import { ENTRIES } from '@/guide/entries';
import { createEmpire, type EmpireEvents } from '../lights-api';
import { heightBy, LOOKOUT, prizeOf, recipeOf, suggest } from './home/discover';
import { played, town } from './testing';
import { PRIZE_BLOCKS_MAX, PRIZE_BLOCKS_MIN } from './tuning';

const entry = (id: string) => ENTRIES.find((e) => e.id === id)!;

describe('discovery pays', () => {
  test('the first shop pays its prize in blocks, once, and no gold before the first sale', () => {
    const e = createEmpire(1, null, 0);
    const found: EmpireEvents['discovered'][] = [];
    e.on('discovered', (p) => found.push(p));
    const blocksBefore = e.blocks;
    const { t } = played((b) => entry('shop').build(b), e);
    const shop = found.find((f) => f.entry === 'shop')!;
    expect(shop).toBeDefined();
    expect(shop).toMatchObject({ blocks: prizeOf(entry('shop')).blocks, gold: 0 });
    const prizes = found.reduce((a, f) => a + f.blocks, 0);
    expect(e.blocks).toBe(blocksBefore + prizes - recipeOf(entry('shop')).blocks);
    expect(e.gold).toBe(found.reduce((a, f) => a + f.gold, 0));
    // Seen again: nothing more.
    e.see(t.world, t.shape, t.dressing, null);
    expect(found.filter((f) => f.entry === 'shop').length).toBe(1);
  });

  test("buildings that were in the world before the empire saw it are not the player's discoveries", () => {
    const e = createEmpire(1, null, 0);
    let n = 0;
    e.on('discovered', () => n++);
    const t = town((b) => entry('shop').build(b));
    e.see(t.world, t.shape, t.dressing, null);
    expect(n).toBe(0);
  });

  test('prizes run from 2 to 12 blocks by size', () => {
    const prizes = COLLECTION.map((e) => prizeOf(e).blocks);
    expect(Math.min(...prizes)).toBe(PRIZE_BLOCKS_MIN);
    expect(Math.max(...prizes)).toBe(PRIZE_BLOCKS_MAX);
    const small = COLLECTION.reduce((a, b) => (recipeOf(a).size < recipeOf(b).size ? a : b));
    const big = COLLECTION.reduce((a, b) => (recipeOf(a).size > recipeOf(b).size ? a : b));
    expect(prizeOf(big).blocks).toBeGreaterThan(prizeOf(small).blocks);
    for (const c of COLLECTION) expect(prizeOf(c).gold).toBeGreaterThan(0);
  });
});

describe('suggestions', () => {
  test('three, not yet made, made with what is held first, cheapest first', () => {
    const none = new Set<string>();
    const ids = suggest(none, 8, (p) => p === 'stall');
    expect(ids.length).toBe(3);
    const costs = ids.map((id) => recipeOf(entry(id)).blocks);
    expect(costs).toEqual([...costs].sort((a, b) => a - b));
    for (const c of costs) expect(c).toBeLessThanOrEqual(8);
    // Made ones are not suggested again.
    const next = suggest(new Set([ids[0]!]), 8, (p) => p === 'stall');
    expect(next).not.toContain(ids[0]);
  });

  test('never a recipe with a special piece not on the tray', () => {
    const ids = suggest(new Set(), 1000, () => false, 200);
    for (const id of ids) expect(recipeOf(entry(id)).specials).toEqual([]);
  });

  test('with nothing held there are still three to aim for', () => {
    expect(suggest(new Set(), 0, () => false).length).toBe(3);
  });

  test("the empire's suggestions follow what it holds and has made", () => {
    const e = createEmpire(1, null, 0);
    const before = e.suggestions().map((s) => s.entry);
    expect(before.length).toBe(3);
    // (Slice 04d: the first ones may want water, as the Boathouse does: one of the three made on flat land leaves.)
    const left = before.map((id) => {
      const f = createEmpire(1, null, 0);
      played((b) => entry(id).build(b), f, entry(id).seed); // its own seed: some proofs are the dressing's chance
      return !f.suggestions().map((s) => s.entry).includes(id);
    });
    expect(left).toContain(true);
  });
});

// Home 05c's ruling, held in suggest() since Home 06a3.
describe('the Lookout cottage is offered only when a height lies by her town', () => {
  test('suggest leaves it out without a height', () => {
    expect(suggest(new Set(), 1000, () => true, Infinity)).toContain(LOOKOUT);
    expect(suggest(new Set(), 1000, () => true, Infinity, undefined, false)).not.toContain(LOOKOUT);
  });

  test('a flat island has no height; a hill of two levels is one', () => {
    expect(heightBy(town(() => {}).shape)).toBe(false);
    const hill = town(() => {}, 1, (t) => {
      t.flat(1);
      t.disc(20, 20, 3, 2);
    });
    expect(heightBy(hill.shape)).toBe(true);
  });
});
