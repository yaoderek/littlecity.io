// (Home 12) Every place works: no worker mechanic. A Mill built with one House pays; ten places with three
// people all pay; a new town's places pay; no place is ever shut (`isShut`), and each place's drawn worker
// comes from the nearest lived-in home of its town (else its own spot). Staffing is not kept in a save (it is
// worked out each look), so a town saved with shut places opens with every one of them working.

import { describe, expect, test } from 'vitest';
import { key, type CellKey } from '@/core/grid';
import type { TownBuilder } from '@/scenario/builder';
import { isShut } from '@/life/lights/work/shut';
import { createEmpire, type Empire } from '../../lights-api';
import saved from '../sea/fixtures/save-2026-12-13.json';
import type { Found } from './gold';
import { workDoors, type Home, type Walks } from './staff';
import { play, town } from '../testing';
import { BOAT_EVERY, JOIN, STANDING } from '../tuning';

const at = (x: number, z: number): CellKey => key(x, 1, z);
const piece = (kind: Found['kind'], x: number, z: number, age: number): Found => ({ key: `${kind}@${x}`, kind, anchor: at(x, z), at: at(x, z), base: 1, age, cells: [at(x, z)], structure: null });
const noWalks: Walks = { nav: null, at: new Map(), door: new Map() };

describe('work doors: every place, whatever the people', () => {
  const homes: Home[] = [
    { id: 1, door: at(10, 10), cap: 4 },
    { id: 2, door: at(60, 10), cap: 4 },
  ];
  const first = [piece('orchard', 14, 10, 0), piece('stall', 12, 12, 1), piece('wheat-field', 11, 10, 2), piece('windmill', 11, 11, 3), piece('bakery', 10, 12, 4), piece('hives', 14, 11, 0)];

  test('every piece gets a door, the hives too, a piece 90 steps off too', () => {
    const far = piece('orchard', 150, 10, 5);
    const doors = workDoors([...first, far], homes, noWalks);
    expect(doors.size).toBe(first.length + 1);
    for (const p of first) expect(doors.get(p.key)).toBe(at(10, 10));
    expect(doors.get(far.key)).toBe(at(60, 10)); // the nearest home, at any distance
  });

  test('the nearest lived-in home is preferred to a nearer empty one; with none lived in, the nearest home', () => {
    const p = piece('stall', 58, 10, 0);
    expect(workDoors([p], homes, noWalks, new Set([1])).get(p.key)).toBe(at(10, 10));
    expect(workDoors([p], homes, noWalks, new Set()).get(p.key)).toBe(at(60, 10));
  });

  test('a town with no home: the worker is at the place itself', () => {
    const p = piece('stall', 40, 40, 0);
    expect(workDoors([p], [], noWalks).get(p.key)).toBe(p.at);
  });
});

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

/** The places of the player's (not a route or a rock fisher). */
const places = (e: Empire) => e.producers().filter((p) => p.kind !== 'route' && p.kind !== 'fisher');
const why = (e: Empire) => JSON.stringify({ people: e.people, homes: e.homes, places: places(e).map((p) => `${p.kind}:${p.staffed ? 'on' : 'shut'}:${p.worker}:${p.rate.toFixed(3)}`) });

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
    expect(mill!.worker, why(e)).not.toBeNull();
    expect(mill!.rate, why(e)).toBeGreaterThan(0);
    expect(isShut(mill!)).toBe(false);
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
      expect(p.worker, why(e)).not.toBeNull();
      expect(isShut(p), why(e)).toBe(false);
      expect(p.rate, `${p.kind} ${why(e)}`).toBeGreaterThan(0);
    }
  });

  test("a new town's places pay, with nobody living there yet; its worker stands at its own place", () => {
    // The player's second town is one that joined the empire (asked and paid for, Neighbours 02) more than
    // FLAG_TOWN.apart from the landing; the Flag that once founded one is cut (Slice 03b).
    const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
    const towns0 = { kin: { met: true, standing: STANDING.friendly } };
    const e = createEmpire(1, { ...base, chapter: 5, baseSeq: 1, gold: JOIN.prices[0], towns: towns0, content: { '@home': { once: ['gold', 'buying'], sold: true } } }, 0);
    e.setFire(6, 6);
    e.setTowns([{ id: 'kin', name: 'Kin', x: 42, z: 42, landmass: 0, seed: 5, makes: 'wool', wants: 'apples' }]);
    const t = town((b) => {
      b.house(6, 8, { w: 4, d: 2 }); // the landing: 4 people
      b.put('stall', 8, 12);
      b.put('stall', 40, 40); // the new town has a stall and nobody yet
    });
    e.see(t.world, t.shape, t.dressing, null);
    expect(e.homeTowns().length).toBe(1); // not joined yet: one town, the landing
    expect(e.askToJoin('kin')).toBe(true);
    e.see(t.world, t.shape, t.dressing, null);
    play(e, BOAT_EVERY);
    const towns = e.homeTowns();
    expect(towns.length).toBe(2);
    expect(towns[1]).toMatchObject({ people: 0, homes: 0 });
    const stalls = places(e).filter((p) => p.kind === 'stall');
    expect(stalls.length).toBe(2);
    for (const s of stalls) {
      expect(s.staffed, why(e)).toBe(true);
      expect(s.rate, why(e)).toBeGreaterThan(0);
    }
    const theirs = stalls.find((s) => s.key.endsWith(`@${key(40, 1, 40)}`)) ?? stalls[1]!;
    expect(theirs.worker).toBe(theirs.at);
  });

  test('a hand is still lent with every place at work: the places take nobody from home', () => {
    const e = known(0);
    see(e, tenPlaces);
    play(e, 240);
    const hs = e.hands();
    expect(hs.length, why(e)).toBeGreaterThan(0);
    expect(e.lend(hs[0]!.key), why(e)).not.toBeNull();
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
    expect(again.blocks).toBe(e.blocks);
    expect(places(again).map((p) => p.key)).toEqual(places(e).map((p) => p.key));
    expect(places(again).every((p) => p.staffed && p.worker !== null && p.rate > 0), why(again)).toBe(true);
  });

  test("the 2026-12-13 player's save opens over a town of ten places: every one at work", () => {
    const e = known(0, 4, structuredClone(saved) as Record<string, unknown>);
    see(e, tenPlaces);
    play(e, 240);
    expect(places(e).length).toBeGreaterThanOrEqual(10);
    expect(places(e).every((p) => p.staffed && p.worker !== null && !isShut(p)), why(e)).toBe(true);
  });
});
