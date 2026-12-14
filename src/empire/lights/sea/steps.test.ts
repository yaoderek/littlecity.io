// Sea order 15: a pier before the mend, and the first boat's steps said once by the rules.
import { describe, expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { key } from '@/core/grid';
import type { TerrainBuilder, TownBuilder } from '@/scenario/builder';
import { createEmpire, type BoatStep, type Empire } from '../../lights-api';
import { town } from '../testing';
import { BOAT_REPAIR, KIT } from './tuning';
import { afloat, boatSteps, homePier, liesAt, pierFrame, type BoatFacts } from './steps';
import type { Found } from '../home/gold';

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
  test('in order: a pier, the mend, the lamp oil, casting off; none before chapter 3', () => {
    expect(boatSteps(facts({ chapter: 2 }))).toEqual([]);
    expect(boatSteps(facts({})).map((s) => s.step)).toEqual(['pier', 'mend', 'oil', 'cast-off']);
  });

  test('no pier: the pier is to build, the mend stopped by it, the oil and casting off by the mend', () => {
    expect(boatSteps(facts({ gold: 1000 }))).toEqual([
      { step: 'pier', done: false, gold: 0, stop: null, short: 0 },
      { step: 'mend', done: false, gold: 150, stop: 'no-pier', short: 0 },
      { step: 'oil', done: false, gold: 60, stop: 'unmended', short: 0 },
      { step: 'cast-off', done: false, gold: 0, stop: 'unmended', short: 0 },
    ]);
  });

  test('a pier, gold short: the mend says by how much', () => {
    const s = boatSteps(facts({ pier: true, gold: 110 }));
    expect(at(s, 'pier').done).toBe(true);
    expect(at(s, 'mend')).toEqual({ step: 'mend', done: false, gold: 150, stop: 'gold', short: 40 });
  });

  test('a pier and the gold: nothing stops the mend', () => {
    expect(at(boatSteps(facts({ pier: true, gold: 150 })), 'mend').stop).toBeNull();
  });

  test('mended: the oil short of gold, then bought; casting off wants the oil, then is free', () => {
    const short = boatSteps(facts({ pier: true, repaired: true, gold: 20 }));
    expect(at(short, 'mend').done).toBe(true);
    expect(at(short, 'oil')).toEqual({ step: 'oil', done: false, gold: 60, stop: 'gold', short: 40 });
    expect(at(short, 'cast-off').stop).toBe('no-oil');
    const oil = boatSteps(facts({ pier: true, repaired: true, oil: true }));
    expect(at(oil, 'oil').done).toBe(true);
    expect(at(oil, 'cast-off')).toEqual({ step: 'cast-off', done: false, gold: 0, stop: null, short: 0 });
  });

  test('once she has cast off the call gives nothing more', () => {
    expect(boatSteps(facts({ pier: true, repaired: true, oil: true, sailed: true }))).toEqual([]);
  });

  test("a mended boat's pier step is done with no pier standing", () => {
    expect(at(boatSteps(facts({ repaired: true })), 'pier').done).toBe(true);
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

  test('she lies afloat at its end only over water and clear of blocks', () => {
    const short = pierFrame([36, 37, 38, 39].map((z) => key(20, 0, z)), key(20, 1, 39))!;
    expect(liesAt(short)).toHaveLength(1); // four columns: no berth alongside with room, only the anchorage off its end
    const p = pierFrame([36, 37, 38, 39, 40].map((z) => key(20, 0, z)), key(20, 1, 40))!;
    const lies = liesAt(p);
    expect(lies).toHaveLength(3); // alongside its end either side, and the anchorage
    expect(lies[0]).toMatchObject({ z: 39 });
    expect(afloat(lies[0]!, isSea, () => false)).toBe(true);
    expect(afloat(lies[0]!, (x, z) => isSea(x, z) && z < 40, () => false)).toBe(false); // the shallows at her stern
    expect(afloat(lies[0]!, isSea, (c) => c === key(Math.floor(lies[0]!.x), 0, 39))).toBe(false); // a block in her way
  });
});

describe('a pier first (the rules on a real town)', () => {
  test('no pier at home: the mend is refused, `boat.pier` false, the steps say build a pier', () => {
    const e = coast(1000, house);
    expect(e.boat.pier).toBe(false);
    expect(e.repairBoat()).toBe(false);
    expect(e.boat.repaired).toBe(false);
    expect(e.gold).toBe(1000);
    const s = e.boatSteps();
    expect(at(s, 'pier').done).toBe(false);
    expect(at(s, 'mend').stop).toBe('no-pier');
  });

  test('a pier at home with water at its end: the mend is taken, the steps move on', () => {
    const e = coast(BOAT_REPAIR + 10, (b) => (house(b), pier(b)));
    expect(e.boat.pier).toBe(true);
    expect(at(e.boatSteps(), 'mend').stop).toBeNull();
    expect(e.repairBoat()).toBe(true);
    const s = e.boatSteps();
    expect(s.map((x) => x.done)).toEqual([true, true, false, false]);
    expect(e.gold).toBeLessThan(KIT.oil);
    expect(at(s, 'oil')).toMatchObject({ stop: 'gold', short: KIT.oil - e.gold });
  });

  test('a pier whose end runs dry is no pier for her', () => {
    const e = coast(1000, (b) => (house(b), pier(b)), (x, z) => isSea(x, z) && z < 39);
    expect(e.boat.pier).toBe(false);
    expect(e.repairBoat()).toBe(false);
  });

  test('the whole chain: pier, mend, oil, cast off, then nothing more', () => {
    const e = coast(BOAT_REPAIR + KIT.oil, (b) => (house(b), pier(b)));
    expect(e.castOff()).toBe('unmended');
    expect(e.repairBoat()).toBe(true);
    expect(e.castOff()).toBe('no-oil');
    expect(e.fitOut('oil')).toBe(true);
    expect(e.castOff()).toBeNull();
    expect(e.boatSteps().map((x) => x.done)).toEqual([true, true, true, false]); // asked, not gone
    expect(e.castOff('first', true)).toBeNull();
    expect(e.boatSteps()).toEqual([]);
    // Kept in the save.
    const again = createEmpire(1, e.snapshot(), 0);
    expect(again.boatSteps()).toEqual([]);
    expect(again.boat.repaired).toBe(true);
  });

  test('a rules-only Empire (not told where the sea is) has no pier to judge: the mend is not refused for one', () => {
    const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
    const e = createEmpire(1, { ...base, chapter: 3, gold: BOAT_REPAIR }, 0);
    expect(e.boat.pier).toBe(true);
    expect(e.repairBoat()).toBe(true);
  });
});

describe('no town is stranded', () => {
  const old = (): Record<string, unknown> => JSON.parse(readFileSync(new URL('./fixtures/save-2026-12-13.json', import.meta.url), 'utf8')) as Record<string, unknown>;

  test('a save mended before this order stays mended and sails with no pier standing; its steps read done', () => {
    const e = coast(500, house, isSea, old());
    expect(e.boat.pier).toBe(false);
    expect(e.boat.repaired).toBe(true);
    expect(e.repairBoat()).toBe(false); // already mended: nothing taken
    expect(e.castOff()).toBeNull();
    expect(e.castOff('first', true)).toBeNull();
    expect(e.boatSteps()).toEqual([]);
  });

  test('a mended save with no oil yet: the pier and the mend read done, the oil is next', () => {
    const o = old();
    const e = coast(500, house, isSea, { ...o, sea: { kit: { oil: false, glass: false, grapnel: false } } });
    expect(e.boat.repaired).toBe(true);
    expect(e.boatSteps().map((x) => [x.step, x.done])).toEqual([
      ['pier', true],
      ['mend', true],
      ['oil', false],
      ['cast-off', false],
    ]);
    expect(e.fitOut('oil')).toBe(true);
    expect(e.castOff('first', true)).toBeNull();
    expect(e.boatSteps()).toEqual([]);
  });

  test('a save not yet mended, with no pier: it gets the pier step', () => {
    const o = old();
    const e = coast(500, house, isSea, { ...o, boatRepaired: false, sea: undefined, chapter: 3 });
    expect(e.boat.repaired).toBe(false);
    const s = e.boatSteps();
    expect(at(s, 'pier').done).toBe(false);
    expect(at(s, 'mend').stop).toBe('no-pier');
    expect(e.repairBoat()).toBe(false);
  });
});
