// The shipyard's card and a ship's card (shipyard.ts): what they list and offer, as the rules number it. The cards
// themselves are looked at in the browser.

import { describe, expect, test } from 'vitest';
import type { Ship, TownState, Yard } from './api';
import { offersOf, shipFor, shipName, shipOffer, shipPicture, slipFor } from './shipyard';

const OFFERS: Yard['offers'] = [
  { kind: 'skiff', price: 150, minutes: 2, can: true },
  { kind: 'cog', price: 600, minutes: 4, can: true },
  { kind: 'galleon', price: 2500, minutes: 12, can: false },
];
const town = (id: string, stance: TownState['stance'], met = true): TownState => ({ id, met, standing: stance === 'friendly' ? 60 : 30, stance, route: false, visitDue: null });
const ship = (o: Partial<Ship>): Ship => ({ id: 1, kind: 'cog', state: 'idle', progress: 1, route: null, yard: 'yard@1', ...o });

describe("the shipyard's card", () => {
  test('a slip of six: the galleon greyed with why; short of gold marked', () => {
    const rows = offersOf({ slip: 6, offers: OFFERS }, 1500);
    expect(rows.map((r) => [r.kind, r.fits, r.short])).toEqual([
      ['skiff', true, false],
      ['cog', true, false],
      ['galleon', false, true],
    ]);
    expect(rows[2]!.need).toBe(8);
    expect(offersOf({ slip: 8, offers: OFFERS }, 100).every((r) => r.fits && r.short)).toBe(true);
  });
  test('every ship has a name, a line, a picture and the slip she needs', () => {
    for (const k of ['skiff', 'cog', 'galleon'] as const) {
      expect(shipName(k).length).toBeGreaterThan(2);
      expect(shipFor(k).length).toBeGreaterThan(5);
      expect(shipPicture(k)).toMatch(/^<svg class="lc-ship-pic" viewBox="0 0 32 24"/);
    }
    expect([slipFor('skiff'), slipFor('cog'), slipFor('galleon')]).toEqual([0, 6, 8]);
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
  });
});
