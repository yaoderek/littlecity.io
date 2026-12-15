// The shipyard's card and a ship's card (shipyard.ts): what they list and offer, as the rules number it. The cards
// themselves are looked at in the browser.

import { describe, expect, test } from 'vitest';
import type { Ship, TownState, Yard } from './api';
import { SHIP_ROWS } from '@/empire/lights/tuning';
import { offersOf, shipBars, shipFor, shipName, shipOffer, shipPicture, slipFor, slipLine } from './shipyard';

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
    for (const k of ['skiff', 'cog', 'galleon', 'pathfinder', 'frigate'] as const) {
      expect(shipName(k).length).toBeGreaterThan(2);
      expect(shipFor(k).length).toBeGreaterThan(5);
      expect(shipPicture(k)).toMatch(/^<svg class="lc-ship-pic" viewBox="0 0 32 24"/);
    }
    expect([slipFor('skiff'), slipFor('cog'), slipFor('galleon'), slipFor('pathfinder'), slipFor('frigate')]).toEqual([0, 6, 8, 6, 8]);
  });
  test('two rows: Explore (skiff, pathfinder) and Fight (cog, galleon, frigate)', () => {
    expect(SHIP_ROWS).toEqual({ explore: ['skiff', 'pathfinder'], fight: ['cog', 'galleon', 'frigate'] });
  });
  test('the bars: the skiff fastest, the pathfinder next and sees furthest, the frigate the most guns', () => {
    const b = (k: Parameters<typeof shipBars>[0]) => shipBars(k);
    expect(b('skiff').speed).toBe(1);
    expect(b('pathfinder').speed).toBeGreaterThan(b('frigate').speed);
    expect(b('frigate').speed).toBeGreaterThan(b('galleon').speed);
    expect(b('pathfinder').sight).toBe(1);
    expect(b('frigate').guns).toBe(1);
    expect(b('frigate').guns).toBeGreaterThan(b('galleon').guns);
    expect(b('pathfinder').guns).toBeLessThan(b('galleon').guns / 4);
    for (const k of ['skiff', 'cog', 'galleon', 'pathfinder', 'frigate'] as const) for (const v of Object.values(b(k))) expect(v).toBeGreaterThanOrEqual(0);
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
