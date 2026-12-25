// The shipyard's card and a ship's card (shipyard.ts): what they list and offer, as the rules number it. The cards
// themselves are looked at in the browser.

import { describe, expect, test } from 'vitest';
import type { Ship, TownState, Yard } from './api';
import { shipFor, shipName, shipOffer, shipPicture, slipLine, yardCardOf } from './shipyard';
import { SHIP_LIST } from '@/empire/lights/tuning';

const town = (id: string, stance: TownState['stance'], met = true): TownState => ({ id, met, standing: stance === 'friendly' ? 60 : 30, stance, route: false, visitDue: null });
const ship = (o: Partial<Ship>): Ship => ({ id: 1, kind: 'cog', state: 'idle', progress: 1, route: null, yard: 'yard@1', ...o });

describe("the shipyard's card", () => {
  test('every ship in the shop has a name, a line and a picture', () => {
    for (const k of SHIP_LIST) {
      expect(shipName(k).length, k).toBeGreaterThan(2);
      expect(shipFor(k).length, k).toBeGreaterThan(2);
      expect(shipPicture(k), k).toMatch(/^<svg class="lc-ship-pic" viewBox="0 0 32 24"/);
    }
  });
  test("the slip's line: what the wrights are at and the seconds left, in words", () => {
    expect(slipLine('pathfinder', 0)).toBe('laying the keel · 45 s');
    expect(slipLine('frigate', 0.5)).toMatch(/ · 30 s$/);
    expect(slipLine('frigate', 0.99)).toBe('stepping the mast · 1 s');
  });
});

describe("a ship's card", () => {
  test('an idle cog: trade with each friendly town not already served', () => {
    const towns = [town('a', 'friendly'), town('b', 'friendly'), town('c', 'neutral'), town('d', 'friendly', false)];
    expect(shipOffer(ship({}), towns, [ship({ id: 2, state: 'route', route: 'b' })])).toEqual({ kind: 'towns', towns: ['a'] });
    expect(shipOffer(ship({}), [town('c', 'neutral')], [])).toEqual({ kind: 'none' });
  });
  test('on her route: whom she trades with (Call her home); a skiff: the helm', () => {
    expect(shipOffer(ship({ state: 'route', route: 'a' }), [], [])).toEqual({ kind: 'trading', town: 'a' });
    expect(shipOffer(ship({ kind: 'skiff' }), [], [])).toEqual({ kind: 'helm' });
    expect(shipOffer(ship({ kind: 'pathfinder' }), [], [])).toEqual({ kind: 'helm' });
    expect(shipOffer(ship({ kind: 'frigate' }), [], [])).toEqual({ kind: 'helm' });
  });
});

describe("the shipyard's card: its rows", () => {
  const offers: Yard['offers'] = [
    { kind: 'cog', unlock: 0, price: 600, blocks: 25, minutes: 0.5, can: true },
    { kind: 'frigate', unlock: 2900, price: 1000, blocks: 85, minutes: 1, can: false },
  ];
  test('what a button asks for: the gold to unlock a kind, the gold and Blocks to build one', () => {
    expect(yardCardOf({ slip: 1, offers, building: null }, 500, [], null, 10).tiles).toEqual([
      { kind: 'cog', unlock: 0, price: 600, blocks: 25, short: 100, shortBlocks: 15 },
      { kind: 'frigate', unlock: 2900, price: 1000, blocks: 85, short: 2400, shortBlocks: 0 },
    ]);
  });
  test('the ship on the slip and her progress; then launched; the launch forgotten once she is gone; a Dock gone', () => {
    const ships = [{ id: 1, kind: 'skiff' as const, state: 'building' as const, progress: 0.4 }];
    expect(yardCardOf({ slip: 1, offers, building: 1 }, 0, ships, null).slip).toEqual({ state: 'building', id: 1, kind: 'skiff', progress: 0.4 });
    const out = [{ id: 1, kind: 'skiff' as const, state: 'idle' as const, progress: 1 }];
    expect(yardCardOf({ slip: 1, offers, building: null }, 0, out, 1).slip).toEqual({ state: 'launched', id: 1, kind: 'skiff' });
    expect(yardCardOf({ slip: 1, offers, building: null }, 0, [], 1).slip).toEqual({ state: 'free' });
    expect(yardCardOf({ slip: 0, offers, building: null }, 0, [], null).slip).toEqual({ state: 'broken' });
  });
});
