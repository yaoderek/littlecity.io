// Sea order 15: a pier before the mend, and the first boat's steps said once by the rules.
import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import type { TerrainBuilder, TownBuilder } from '@/scenario/builder';
import { createEmpire, type BoatStep, type Empire } from '../../lights-api';
import { town } from '../testing';
import { BOAT_REPAIR, KIT } from './tuning';
import { HULL as FIRST_HULL, headingOf } from '@/empire/voyage/sailing';
import { afloat, boatSteps, HAND, homeBerth, homePier, liesAt, pierFrame, type BoatFacts } from './steps';
import { pierHead, type Found } from '../home/gold';

/** Land, and the sea from z = 36 (x 4 to 43). */
const SEA = (t: TerrainBuilder) => void t.flat(1).water(4, 36, 43, 43);
const isSea = (x: number, z: number): boolean => x >= 4 && x <= 43 && z >= 36 && z <= 43;
/** The almanac's Pier: a straight line of docks out from the shore (here five, z 36 to 40: room for her alongside its end). */
const pier = (b: TownBuilder) => {
  for (let z = 36; z <= 40; z++) b.block('dock', 20, 0, z);
  b.path(20, 33, 20, 35);
};
const house = (b: TownBuilder) => void b.house(14, 20, { w: 2, d: 2 });

/** An Empire in chapter 3 with `gold`, told where the sea is, that has looked at a town of `build` on the coast. */
function coast(gold: number, build: (b: TownBuilder) => void, water: (x: number, z: number) => boolean = isSea, saved?: Record<string, unknown>): Empire {
  const base = saved ?? (createEmpire(1, null, 0).snapshot() as Record<string, unknown>);
  const e = createEmpire(1, { ...base, chapter: saved ? base.chapter : 3, gold }, 0);
  e.setWater(water);
  const empty = town(() => {}, 1, SEA);
  e.see(empty.world, empty.shape, empty.dressing, null);
  const t = town(build, 1, SEA);
  e.see(t.world, t.shape, t.dressing, null);
  return e;
}

const facts = (f: Partial<BoatFacts>): BoatFacts => ({ chapter: 3, gold: 0, repaired: false, pier: false, oil: false, sailed: false, mendGold: BOAT_REPAIR, oilGold: KIT.oil, ...f });
const at = (steps: BoatStep[], name: BoatStep['step']) => steps.find((s) => s.step === name)!;

describe('the steps, said once (pure)', () => {
  test('(Slice 04, 04b) in order: the mend, her pier, casting off; none before chapter 2', () => {
    expect(boatSteps(facts({ chapter: 1 }))).toEqual([]);
    expect(boatSteps(facts({})).map((s) => s.step)).toEqual(['mend', 'pier', 'cast-off']);
  });

  test('unmended: the mend first, at the wreck, no pier needed; her pier and casting off wait for it', () => {
    expect(boatSteps(facts({ gold: 1000 }))).toEqual([
      { step: 'mend', done: false, gold: 150, stop: null, short: 0 },
      { step: 'pier', done: false, gold: 0, stop: 'unmended', short: 0 },
      { step: 'cast-off', done: false, gold: 0, stop: 'unmended', short: 0 },
    ]);
  });

  test('gold short: the mend says by how much', () => {
    expect(at(boatSteps(facts({ gold: 110 })), 'mend')).toEqual({ step: 'mend', done: false, gold: 150, stop: 'gold', short: 40 });
  });

  test('mended, no pier: the pier is next, casting off waits for it; then free', () => {
    const s = boatSteps(facts({ repaired: true, oil: true }));
    expect(at(s, 'pier')).toMatchObject({ done: false, stop: null });
    expect(at(s, 'cast-off').stop).toBe('no-pier');
    expect(at(boatSteps(facts({ repaired: true, oil: true, pier: true })), 'cast-off').stop).toBeNull();
  });

  test('once she has cast off the call gives nothing more', () => {
    expect(boatSteps(facts({ repaired: true, pier: true, oil: true, sailed: true }))).toEqual([]);
  });
});

describe('her pier as the rules find it', () => {
  test('the frame runs from the land end out to the head, whichever way it points', () => {
    const cells = [36, 37, 38, 39].map((z) => key(20, 0, z));
    expect(pierFrame(cells, key(20, 1, 39))).toEqual({ x: 20.5, z: 36, dx: 0, dz: 1, n: 4, w: 1 });
    expect(pierFrame(cells, key(20, 1, 36))).toEqual({ x: 20.5, z: 40, dx: 0, dz: -1, n: 4, w: 1 });
    const east = [10, 11, 12].map((x) => key(x, 0, 5));
    expect(pierFrame(east, key(12, 1, 5))).toEqual({ x: 10, z: 5.5, dx: 1, dz: 0, n: 3, w: 1 });
  });

  test("(Sea 16) a pier counts whichever end its producer's head was put at (its structure's last cell)", () => {
    const cells = [36, 37, 38, 39, 40].map((z) => key(20, 0, z));
    const found = (at: number) => [{ key: 'pier@x', kind: 'pier', anchor: cells[0]!, at, base: 0, age: 0, cells, structure: null }] as unknown as Found[];
    const home = new Map([['pier@x', 0]]);
    // The head at the seaward end, as before; and at the shore end (a pier laid the other way round): the same pier.
    expect(homePier(found(key(20, 1, 40)), home, isSea, () => false)).toMatchObject({ z: 36, dz: 1, n: 5 });
    expect(homePier(found(key(20, 1, 36)), home, isSea, () => false)).toMatchObject({ z: 36, dz: 1, n: 5 });
    // Its end running dry (the sea only to z 38): still no pier, either way round.
    expect(homePier(found(key(20, 1, 36)), home, (x, z) => isSea(x, z) && z < 39, () => false)).toBeNull();
  });

  test("(Sea 16b) she lies alongside its head, a hand's width off, either side; never off its end, and three Docks are enough", () => {
    const [length, beam] = FIRST_HULL;
    const docks = [36, 37, 38].map((z) => key(20, 0, z));
    const built = (c: number): boolean => docks.includes(c);
    const three = pierFrame(docks, key(20, 1, 38))!;
    const lies = liesAt(three);
    for (const l of lies) {
      // Her side to the pier's side, a hand's width of water between; her bow out to sea, at most a column past its end.
      expect(Math.abs(l.x - 20.5)).toBeCloseTo(0.5 + HAND + beam / 2, 9);
      expect(l.x - 20.5 > 0 ? -1 : 1).toBe(l.side);
      expect([l.dx, l.dz]).toEqual([0, 1]);
      expect(l.z + length / 2).toBeGreaterThanOrEqual(39 - 1e-9);
      expect(l.z + length / 2).toBeLessThanOrEqual(39 + 1 + 1e-9);
    }
    // Her stern over the shore's shallows with her bow level with its end: a quarter column further out, she floats.
    expect(afloat(lies[0]!, isSea, built)).toBe(false);
    expect(afloat(lies[1]!, isSea, built)).toBe(true);
    expect(afloat(lies[1]!, isSea, (c) => built(c) || c === key(Math.floor(lies[1]!.x), 0, 38))).toBe(false); // a block in her way
    // As the rules find her pier: three Docks, a lie alongside, her heading her bow's way out to sea.
    const home = new Map([['pier@x', 0]]);
    const found = [{ key: 'pier@x', kind: 'pier', anchor: docks[0]!, at: key(20, 1, 36), base: 0, age: 0, cells: docks, structure: null }] as unknown as Found[];
    const b = homeBerth(found, home, isSea, built)!;
    expect(b.pier).toMatchObject({ z: 36, dz: 1, n: 3 });
    expect(b.lie.z + length / 2).toBeGreaterThan(39);
    expect(b.heading).toBeCloseTo(headingOf(0, 1), 9);
    // The side with open water: land two columns off the pier on one side, she lies on the other.
    const narrowWest = (x: number, z: number): boolean => isSea(x, z) && x >= 18;
    expect(homeBerth(found, home, narrowWest, built)!.lie.side).toBe(-1);
    const narrowEast = (x: number, z: number): boolean => isSea(x, z) && x <= 22;
    expect(homeBerth(found, home, narrowEast, built)!.lie.side).toBe(1);
    // A side she cannot lie on (a block alongside): the other.
    const westBlock = (c: number): boolean => built(c) || c === key(19, 0, 37);
    expect(homeBerth(found, home, isSea, westBlock)!.lie.side).toBe(-1);
  });

  test("(Sea 16b) a pier's head is Home's pierHead: the end that leads away from the land, whichever way round its cells are", () => {
    const land = (x: number, z: number): boolean => !isSea(x, z);
    const out = [36, 37, 38].map((z) => key(20, 0, z));
    expect(pierHead(out, land)).toBe(key(20, 1, 38));
    expect(pierHead([...out].reverse(), land)).toBe(key(20, 1, 38));
    // Along x: land west of x 10, the head at its east end, stored either way.
    const east = [10, 11, 12].map((x) => key(x, 0, 5));
    const westLand = (x: number): boolean => x < 10;
    expect(pierHead(east, westLand)).toBe(key(12, 1, 5));
    expect(pierHead([...east].reverse(), westLand)).toBe(key(12, 1, 5));
    // Land at both ends (a span) or at neither: its last cell, as before.
    expect(pierHead([...east].reverse(), (x) => x < 10 || x > 12)).toBe(key(10, 1, 5));
    expect(pierHead(east, () => false)).toBe(key(12, 1, 5));
  });

  test("(Sea 16b) the rules' pier producer has its head at its sea end, and the Empire says where she lies alongside", () => {
    const e = coast(0, pier);
    expect(e.producers().find((p) => p.kind === 'pier')?.at).toBe(key(20, 1, 40));
    const b = e.pierBerth()!;
    expect(Math.abs(b.x - 20.5)).toBeCloseTo(0.5 + HAND + FIRST_HULL[1] / 2, 9);
    expect(b.z + FIRST_HULL[0] / 2).toBeGreaterThan(41 - 1e-9);
    expect(b.z + FIRST_HULL[0] / 2).toBeLessThanOrEqual(42 + 1e-9);
    expect(coast(0, house).pierBerth()).toBeNull();
  });
});

describe('(Slice 04) the mend first (the rules on a real town)', () => {
  test('no pier at home: the mend is taken where she lies, with her lamp oil; her pier is next', () => {
    const e = coast(1000, house);
    expect(e.boat.pier).toBe(false);
    expect(e.repairBoat()).toBe(true);
    expect(e.boat.repaired).toBe(true);
    expect(e.kit.oil).toBe(true);
    expect(e.gold).toBe(1000 - BOAT_REPAIR);
    expect(e.boatSteps().find((s) => !s.done)?.step).toBe('pier');
  });

  test('gold short: the mend is refused', () => {
    const e = coast(BOAT_REPAIR - 1, house);
    expect(e.repairBoat()).toBe(false);
    expect(e.boat.repaired).toBe(false);
  });

  test('a pier at home with water at its end: her pier step is done; casting off is free', () => {
    const e = coast(1000, (b) => (house(b), pier(b)));
    expect(e.boat.pier).toBe(true);
    expect(e.repairBoat()).toBe(true);
    expect(e.boatSteps().find((s) => !s.done)?.step).toBe('cast-off');
    expect(e.castOff('first', true)).toBeNull();
    expect(e.boatSteps()).toEqual([]);
  });

  test('a pier whose end runs dry is no pier for her', () => {
    const e = coast(1000, (b) => (house(b), pier(b)), (x, z) => isSea(x, z) && z < 39);
    expect(e.boat.pier).toBe(false);
  });
});
