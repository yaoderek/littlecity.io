// (Home 12) Every place works: no worker mechanic. A Mill built with one House pays; ten places with three
// people all pay; a new town's places pay; no place is ever shut. (Platform 26: no worker is found for a place.) Staffing is not kept in a save (it is
// worked out each look), so a town saved with shut places opens with every one of them working.

import { describe, expect, test } from 'vitest';
import type { TownBuilder } from '@/scenario/builder';
import { createEmpire, type Empire } from '../../lights-api';
import saved from '../sea/fixtures/save-2026-12-13.json';
import { play, town } from '../testing';

/** An Empire in chapter 2 that knows gold and has sold, with `people` people (and the first night done). */
function known(people: number, chapter = 2, from: Record<string, unknown> | null = null): Empire {
  const base = (from ?? createEmpire(1, null, 0).snapshot()) as Record<string, unknown> & { night: object };
  return createEmpire(1, { ...base, chapter, people, night: { ...base.night, first: 'done' }, content: { ...(base.content as object), '@home': { once: ['gold', 'buying'], sold: true } } }, 0);
}

function see(e: Empire, build: (b: TownBuilder) => void) {
  const empty = town(() => {});
  e.see(empty.world, empty.shape, empty.dressing, null);
  const t = town(build);
  e.see(t.world, t.shape, t.dressing, null);
  return t;
}

/** The places of the player's (not a route). */
const places = (e: Empire) => e.producers().filter((p) => p.kind !== 'route');
const why = (e: Empire) => JSON.stringify({ people: e.people, homes: e.homes, places: places(e).map((p) => `${p.kind}:${p.staffed ? 'on' : 'shut'}:${p.rate.toFixed(3)}`) });

/** The first town laid in the order a player builds it, ten places and more: orchards, Stalls, fields, Windmills, a bakery. */
const tenPlaces = (b: TownBuilder) => {
  for (let x = 14; x <= 18; x += 2) for (let z = 24; z <= 26; z += 2) b.put('tree', x, z);
  for (let x = 36; x <= 40; x += 2) for (let z = 10; z <= 12; z += 2) b.put('tree', x, z);
  b.plaza(22, 23, 25, 25);
  b.put('stall', 25, 24);
  b.garden(20, 20, 22, 21);
  b.put('windmill', 23, 20).put('windmill', 23, 20);
  b.garden(30, 10, 32, 11);
  b.put('windmill', 33, 10).put('windmill', 33, 10);
  b.put('stall', 30, 14);
  b.path(18, 22, 28, 22);
  b.house(22, 26, { w: 2, d: 1, floors: 1, color: 5 });
  b.put('tree', 28, 28);
};

describe('every place works and pays the moment it stands (Home 12)', () => {
  test('a Mill built with one House pays', () => {
    const e = known(0);
    see(e, (b) => {
      b.house(18, 18, { w: 2, d: 1, color: 1 });
      b.garden(20, 20, 22, 21);
      b.put('windmill', 23, 20).put('windmill', 23, 20);
    });
    play(e, 240);
    expect(e.people, why(e)).toBeGreaterThan(0);
    const mill = places(e).find((p) => p.kind === 'windmill');
    expect(mill, why(e)).toBeDefined();
    expect(mill!.staffed, why(e)).toBe(true);
    expect(mill!.rate, why(e)).toBeGreaterThan(0);
  });

  test('ten places with three people all pay, none shut', () => {
    const e = known(0);
    see(e, tenPlaces);
    play(e, 240);
    const ps = places(e);
    expect(ps.length, why(e)).toBeGreaterThanOrEqual(10);
    expect(e.people, why(e)).toBeGreaterThan(0);
    expect(e.people, why(e)).toBeLessThanOrEqual(3);
    for (const p of ps) {
      expect(p.staffed, why(e)).toBe(true);
      expect(p.rate, `${p.kind} ${why(e)}`).toBeGreaterThan(0);
    }
  });


  test('(Platform 29) a tree is felled where she clicks, its Block at once, with every place at work', () => {
    const e = known(0);
    see(e, tenPlaces);
    play(e, 240);
    const trees = e.fellable();
    expect(trees.length, why(e)).toBeGreaterThan(0);
    const blocks = e.blocks;
    expect(e.fell(trees[0]!)).toEqual({ blocks: 1 });
    expect(e.blocks).toBe(blocks + 1);
    // A sapling now: not felled again until it is a tree.
    expect(e.fellable()).not.toContain(trees[0]);
    expect(e.fell(trees[0]!)).toBeNull();
  });
});

describe('old saves (Home 12, line 5)', () => {
  test('a town saved with shut places (a few people, ten places) opens with every one working, nothing lost', () => {
    const e = known(0);
    const t = see(e, tenPlaces);
    play(e, 240);
    const snap = e.snapshot() as Record<string, unknown>;
    const again = createEmpire(1, structuredClone(snap), 0);
    again.see(t.world, t.shape, t.dressing, null);
    play(again, 1);
    expect(again.people).toBe(e.people);
    expect(again.gold).toBeGreaterThanOrEqual(e.gold);
    // (Home 40: a town that stands with more than its Blocks paid for owes nothing once opened.)
    expect(again.blocks).toBe(Math.max(0, e.blocks));
    expect(places(again).map((p) => p.key)).toEqual(places(e).map((p) => p.key));
    expect(places(again).every((p) => p.staffed && p.rate > 0), why(again)).toBe(true);
  });

  test("the 2026-12-13 player's save opens over a town of ten places: every one at work", () => {
    const e = known(0, 4, structuredClone(saved) as Record<string, unknown>);
    see(e, tenPlaces);
    play(e, 240);
    expect(places(e).length).toBeGreaterThanOrEqual(10);
    expect(places(e).every((p) => p.staffed), why(e)).toBe(true);
  });
});
