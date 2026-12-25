// Chapter 4's cards (towns.ts, words.ts, goods.ts): what the trader's card and a town's card say, and what a
// tap on the map or in the world is on. The cards themselves are looked at in the browser.

import { describe, expect, test } from 'vitest';
import type { Deal, Town, TownState } from './api';
import { bannerPicture, goodPicture, STANCE_CLOTH } from './goods';
import { ALONGSIDE, metTownNear, tooFarToTrade } from './towns';
import { dealButton, dealLine, goodName, pipsOf, stanceWord, traderWhen } from './words';

const town = (id: string, x: number, z: number): Town => ({ id, name: id === 'a' ? 'Thornwick' : 'Ashby', x, z, landmass: 1, seed: 7, makes: 'wool', wants: 'fish' });
const state = (id: string, met: boolean, standing = 30): TownState => ({ id, met, standing, stance: standing >= 50 ? 'friendly' : standing >= 25 ? 'neutral' : 'wary', route: false, visitDue: null });

describe("the trader's card", () => {
  test('each deal says what it is and what it costs or pays, as the rules number it', () => {
    const blocks: Deal = { kind: 'sell-blocks', blocks: 15, price: 400, done: false };
    const fish: Deal = { kind: 'buy-load', good: 'fish', producer: null, gold: 120, done: false };
    const loaves: Deal = { kind: 'buy-load', good: 'loaves', producer: 'bakery@123', gold: 90, done: false };
    expect(dealButton(blocks)).toBe('Buy 15 blocks: 400 gold');
    expect(dealButton(fish)).toBe('Sell a load of fish: 120 gold');
    expect(dealButton(loaves)).toBe('Sell a load of bread: 90 gold');
    // Where a load comes from; a hand-caught load is the player's to catch.
    expect(dealLine(fish)).toBe('Catch it yourself');
    expect(dealLine(loaves)).toBe('From your Bakery');
    expect(dealLine(blocks)).toBe('26 gold a block');
  });
  test('every good has a name and a picture', () => {
    for (const g of ['grain', 'flour', 'loaves', 'fish', 'apples', 'wool', 'herbs', 'honey'] as const) {
      expect(goodName(g)).toMatch(/^[a-z]+$/);
      expect(goodPicture(g)).toMatch(/^<svg class="lc-good" viewBox="0 0 24 24"/);
    }
    expect(goodPicture('blocks')).toContain('<path');
  });
});

describe("a town's card", () => {
  test('stance in a word, standing as five pips', () => {
    expect([stanceWord('wary'), stanceWord('neutral'), stanceWord('friendly')]).toEqual(['wary', 'neutral', 'friendly']);
    expect([0, 9, 10, 30, 49, 50, 89, 100].map(pipsOf)).toEqual([0, 0, 1, 2, 2, 3, 4, 5]);
  });
  test('its banner: its own colour at the hoist, the field in the stance\'s cloth', () => {
    const svg = bannerPicture('#2f5d8a', 'friendly');
    expect(svg).toContain('#2f5d8a');
    expect(svg).toContain(STANCE_CLOTH.friendly);
  });
  test('when her trader comes, in words that do not tick', () => {
    expect(traderWhen(null, false)).toBeNull();
    expect(traderWhen(null, true)).toBe('Their trader is at your shore now');
    expect(traderWhen(30, false)).toBe('Their trader is nearly here');
    expect(traderWhen(60, false)).toBe('Their trader comes in about 1 minute');
    expect(traderWhen(150, false)).toBe('Their trader comes in about 3 minutes');
  });
});

describe('what a tap is on', () => {
  const list = [town('a', 100, 100), town('b', 200, 40)];
  // (On the map the view draws and taps the towns' marks: src/render/mapmarks.test.ts.)
  test('in the world: a met town within ten columns of the tap', () => {
    const states = [state('a', true), state('b', true)];
    expect(metTownNear(list, states, 104, 96)).toBe('a');
    expect(metTownNear(list, states, 150, 100)).toBeNull();
    expect(metTownNear(list, [state('a', false)], 100, 100)).toBeNull();
  });
});

describe('her deals at the helm', () => {
  test('wait until the boat is alongside her; in the town no such rule', () => {
    const her = { x: 100, z: 100 };
    expect(tooFarToTrade(true, { x: 100 + ALONGSIDE + 1, z: 100 }, her)).toBe(true);
    expect(tooFarToTrade(true, { x: 100 + ALONGSIDE - 1, z: 100 }, her)).toBe(false);
    expect(tooFarToTrade(false, { x: 400, z: 400 }, her)).toBe(false);
    expect(tooFarToTrade(true, null, her)).toBe(false);
  });
});
