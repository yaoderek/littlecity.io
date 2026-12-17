// People and happiness (design 7.3, 7.4): arrival by boat and the multiplier on every producer.

import { describe, expect, test } from 'vitest';
import type { TownBuilder } from '@/scenario/builder';
import { createEmpire } from '../lights-api';
import { happinessFactor } from './empire';
import { play, played } from './testing';
import { ENTRIES } from '@/guide/entries';
import { BOAT_EVERY, FIRST_SETTLERS, HAPPY_TO_ARRIVE, RATE } from './tuning';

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
