// (Home 06e, line 3) Hands in the order built, hives last: a worker goes to the oldest unstaffed piece first; a
// hive is staffed only when every other piece is; a piece that has a worker keeps it when a newer piece goes up.
// Staffing is not kept in a save (it is worked out each look), so an old town re-staffs by this order on load.

import { describe, expect, test } from 'vitest';
import { key, type CellKey } from '@/core/grid';
import type { TownBuilder } from '@/scenario/builder';
import { createEmpire, type ProducerKind } from '../../lights-api';
import type { Found } from './gold';
import { staff, staffOrder, type Home, type Walks } from './staff';
import { play, town } from '../testing';

const at = (x: number, z: number): CellKey => key(x, 1, z);
const piece = (kind: ProducerKind, x: number, z: number, age: number): Found => ({ key: kind, kind, anchor: at(x, z), at: at(x, z), base: 1, age, cells: [at(x, z)], structure: null });
const noWalks: Walks = { nav: null, at: new Map(), door: new Map() };
const homes: Home[] = [{ id: 1, door: at(10, 10), cap: 30 }];
/** The first town's pieces, oldest first, and the hives the orchard brings (as old as the orchard). */
const first = [piece('orchard', 14, 10, 0), piece('stall', 12, 12, 1), piece('wheat-field', 11, 10, 2), piece('windmill', 11, 11, 3), piece('bakery', 10, 12, 4), piece('hives', 14, 11, 0)];
const staffedWith = (people: number, found = first) => [...staff(found, homes, noWalks, people).keys()].sort();

describe('hands in the order built, hives last', () => {
  test('the order: built, hives last', () => {
    expect(staffOrder(first).map((p) => p.kind)).toEqual(['orchard', 'stall', 'wheat-field', 'windmill', 'bakery', 'hives']);
  });

  test('twelve people (four workers): the oldest four; the newest piece and the hive wait', () => {
    expect(staffedWith(12)).toEqual(['orchard', 'stall', 'wheat-field', 'windmill']);
  });

  test('thirteen people (five workers): the bakery too; the hive waits for every other piece', () => {
    expect(staffedWith(13)).toEqual(['bakery', 'orchard', 'stall', 'wheat-field', 'windmill']);
    expect(staffedWith(16)).toHaveLength(6);
  });

  test('a piece that has a worker keeps it when a newer piece goes up nearer the worker', () => {
    const old = piece('orchard', 40, 10, 0);
    expect(staffedWith(1, [old])).toEqual(['orchard']);
    expect(staffedWith(1, [old, piece('stall', 10, 11, 5)])).toEqual(['orchard']);
  });

  test('an older piece nobody can walk to stays shut, and the next takes the worker', () => {
    expect(staffedWith(1, [piece('orchard', 90, 10, 0), piece('stall', 10, 11, 5)])).toEqual(['stall']);
  });
});

/** The first town laid in the order a player builds it: orchard, Stall, wheat field, Windmill, bakery, houses. */
const firstTown = (b: TownBuilder) => {
  for (let x = 14; x <= 18; x += 2) for (let z = 24; z <= 26; z += 2) b.put('tree', x, z);
  b.plaza(22, 23, 25, 25);
  b.put('stall', 25, 24);
  b.garden(20, 20, 22, 21);
  b.put('windmill', 23, 20).put('windmill', 23, 20);
  b.path(18, 22, 28, 22);
  b.house(22, 26, { w: 2, d: 1, floors: 2, color: 5 });
  b.house(18, 18, { w: 2, d: 1, floors: 2, color: 1 }).house(21, 18, { w: 2, d: 1, floors: 2, color: 2 }).house(24, 18, { w: 2, d: 1, floors: 2, color: 3 });
  b.house(27, 19, { w: 2, d: 1, floors: 2, color: 4 }).house(27, 24, { w: 2, d: 1, floors: 2, color: 6 }).house(19, 28, { w: 2, d: 1, floors: 2, color: 7 });
  b.house(30, 21, { w: 2, d: 1, floors: 2, color: 1 }).house(30, 25, { w: 2, d: 1, floors: 2, color: 2 });
  b.house(33, 19, { w: 2, d: 1, floors: 2, color: 3 }).house(33, 23, { w: 2, d: 1, floors: 2, color: 4 }).house(33, 27, { w: 2, d: 1, floors: 2, color: 5 });
};

describe('an old town loads and re-staffs by the new order', () => {
  test('a town of 24 played full, saved and loaded: the same pieces staffed, oldest first, hives last', () => {
    const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
    const e = createEmpire(1, { ...base, chapter: 2, content: { '@home': { once: ['gold', 'buying'], sold: true } } }, 0);
    const empty = town(() => {});
    e.see(empty.world, empty.shape, empty.dressing, null);
    const t = town(firstTown);
    e.see(t.world, t.shape, t.dressing, null);
    play(e, 600);
    const staffed = (x: typeof e) => x.producers().filter((p) => p.kind !== 'route').map((p) => `${p.kind}${p.staffed ? '' : ' (shut)'}`);
    const before = staffed(e);
    // A town of 24 (eight workers): its seven pieces all staffed, the two hives with the last two hands.
    expect(before).toEqual(['orchard', 'stall', 'wheat-field', 'windmill', 'bakery', 'hives', 'hives']);
    expect(e.people).toBe(24);
    const again = createEmpire(1, e.snapshot(), 0);
    again.see(t.world, t.shape, t.dressing, null);
    play(again, 1);
    expect(again.people).toBe(e.people);
    expect(staffed(again)).toEqual(before);
    // Every piece but the hives is staffed before any hive is.
    const ps = again.producers().filter((p) => p.kind !== 'route');
    if (ps.some((p) => p.kind === 'hives' && p.staffed)) expect(ps.filter((p) => p.kind !== 'hives' && !p.staffed)).toEqual([]);
    expect(ps.filter((p) => p.kind !== 'hives').every((p) => p.staffed)).toBe(true);
  });
});
