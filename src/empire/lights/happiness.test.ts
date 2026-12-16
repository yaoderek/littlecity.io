// People and happiness (design 7.3, 7.4): arrival by boat, the five wants and when each counts, the
// multiplier on every producer, the lowest want.

import { describe, expect, test } from 'vitest';
import type { TownBuilder } from '@/scenario/builder';
import { createEmpire } from '../lights-api';
import { happinessFactor } from './empire';
import { countWants, happinessOf, lowestOf, wantsOf, type WantCounts } from './home/happiness';
import { play, played, town } from './testing';
import { ENTRIES } from '@/guide/entries';
import { BOAT_EVERY, FIRST_SETTLERS, HAPPY_TO_ARRIVE, RATE, WANT_FROM } from './tuning';

const none: WantCounts = { green: 0, fun: 0, pride: 0, guards: 0, ruins: 0 };
/** Two big houses for 24 people. */
const homes24 = (b: TownBuilder) => b.house(10, 10, { w: 4, d: 2, floors: 3 }).house(10, 16, { w: 4, d: 2, floors: 3 });
/** Trees close by the homes. */
const trees = (b: TownBuilder) => {
  for (let x = 10; x <= 19; x++) b.put('tree', x, 13);
  for (let x = 10; x <= 15; x++) b.put('tree', x, 19);
};

describe('people', () => {
  test('the first twelve come whatever the happiness; past them, only at 40 or more', () => {
    const e = createEmpire(1, null, 0);
    played(homes24, e); // no food, no green: an unhappy town
    play(e, BOAT_EVERY * 15);
    expect(e.homes).toBe(24);
    expect(e.happiness).toBeLessThan(HAPPY_TO_ARRIVE);
    expect(e.people).toBe(FIRST_SETTLERS);
  });

  test('a happy town fills its homes', () => {
    const e = createEmpire(1, null, 0);
    played((b) => {
      homes24(b);
      trees(b);
      b.put('stall', 20, 14);
    }, e);
    play(e, BOAT_EVERY * 15);
    expect(e.happiness).toBeGreaterThanOrEqual(HAPPY_TO_ARRIVE);
    expect(e.people).toBe(24);
  });
});

describe('the wants', () => {
  test('each begins to count only when the town is big enough: food 6, green 12, fun 20, pride 30, safety after a raid', () => {
    const counted = (people: number, raided = false) =>
      Object.entries(wantsOf(none, people, 0, raided))
        .filter(([, v]) => v !== null)
        .map(([k]) => k);
    expect(counted(WANT_FROM.food - 1)).toEqual([]);
    expect(counted(6)).toEqual(['food']);
    expect(counted(12)).toEqual(['food', 'green']);
    expect(counted(20)).toEqual(['food', 'green', 'fun']);
    expect(counted(30)).toEqual(['food', 'green', 'fun', 'pride']);
    expect(counted(30, true)).toEqual(['food', 'green', 'fun', 'pride', 'safety']);
  });

  test('each is judged per 20 people', () => {
    expect(wantsOf(none, 20, 1, false).food).toBe(1);
    expect(wantsOf(none, 40, 1, false).food).toBe(0.5);
    expect(wantsOf({ ...none, fun: 20, homeCap: 40 }, 40, 0, false).fun).toBe(0.5);
  });

  test('happiness is their average; 50 before any counts; the lowest is named', () => {
    expect(happinessOf({ food: null, green: null, fun: null, pride: null, safety: null }, 50)).toBe(50);
    const w = { food: 1, green: 0.5, fun: 0, pride: null, safety: null };
    expect(happinessOf(w, 50)).toBe(50);
    expect(lowestOf(w)).toBe('fun');
    expect(lowestOf({ food: null, green: null, fun: null, pride: null, safety: null })).toBeNull();
  });

  test('the empire counts them from its plans; safety only after the first raid', () => {
    const e = createEmpire(1, null, 0);
    played((b) => {
      homes24(b);
      trees(b);
      b.put('stall', 20, 14);
    }, e);
    play(e, BOAT_EVERY * 15);
    expect(e.wants.food).toBeGreaterThan(0);
    expect(e.wants.green).toBe(1);
    expect(e.wants.fun).toBe(0); // 24 people, nowhere to play
    expect(e.lowestWant).toBe('food'); // Home 03: read from the wishes (the stall holds nothing: every home lacks a good)
    expect(e.wants.safety).toBeNull();
    e.setRaided();
    expect(e.wants.safety).toBe(0);
  });
});

describe('the multiplier', () => {
  test('happiness multiplies every producer: ×0.6 at 0, ×1 at 50, ×1.5 at 100', () => {
    expect(happinessFactor(0)).toBeCloseTo(0.6);
    expect(happinessFactor(50)).toBeCloseTo(1);
    expect(happinessFactor(100)).toBeCloseTo(1.5);
    // (Slice 04) A Stall with nothing reaching it sells nothing: the shop (a bakery) earns its own rate.
    const e = createEmpire(1, null, 0);
    played((b) => {
      b.house(10, 10, { w: 4, d: 2 });
      ENTRIES.find((x) => x.id === 'shop')!.build(b);
    }, e);
    play(e, BOAT_EVERY * 3);
    expect(e.happiness).toBeLessThan(50); // Home 03: nothing reaching the homes, no green
    expect(e.rate).toBeCloseTo(RATE.bakery * happinessFactor(e.happiness));
    const u = createEmpire(1, null, 0);
    played((b) => {
      homes24(b);
      ENTRIES.find((x) => x.id === 'shop')!.build(b); // a shop: no food for anyone
    }, u);
    play(u, BOAT_EVERY * 15);
    const f = happinessFactor(u.happiness);
    expect(u.happiness).toBeLessThan(45);
    for (const p of u.producers()) if (p.staffed) expect(p.rate).toBeCloseTo(RATE[p.kind] * f, 6);
  });
});

describe('pride', () => {
  test('a Monument counts toward pride', () => {
    const plain = countWants(town((b) => b.house(10, 10, { w: 4, d: 2 })).shape, null, new Set());
    const proud = countWants(town((b) => b.house(10, 10, { w: 4, d: 2 }).put('monument', 20, 20)).shape, null, new Set());
    expect(proud.pride).toBe(plain.pride + 1);
  });
});
